/**
 * ReviewPostUseCase
 *
 * Handles all reviewer actions: approve, reject, request revision.
 * Creates action comments and optionally applies to all group posts.
 *
 * Integrations:
 * - Schedule Group: optionally approve/reject entire group
 * - Bulk: supports bulk approval via postIds array
 * - Publishing gate: approved posts can be published, rejected cannot
 *
 * Race condition protection:
 * - Each post.approve()/reject()/requestRevision() validates current state
 * - If state changed between read and write, domain will throw
 */

import { Post, ApprovalStatus } from '../../../domain/entities/Post';
import { ApprovalComment, ApprovalAction } from '../../../domain/entities/ApprovalComment';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IApprovalCommentRepository } from '../../../domain/ports/IApprovalCommentRepository';
import { IDeadlineRepository } from '../../../domain/ports/IApprovalEnhancedRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ValidationError } from '../../../domain/errors';
import { ApprovalLifecycleUseCase } from './ApprovalLifecycleUseCase';

export type ReviewAction = 'approve' | 'reject' | 'request_revision';

export interface ReviewPostRequest {
  readonly reviewerId: string;
  readonly reviewerName: string;
  readonly postIds: string[]; // Supports bulk review
  readonly action: ReviewAction;
  readonly message?: string; // Reason for rejection / revision notes
  readonly applyToGroup?: boolean; // Apply to all posts in same group
}

export interface ReviewPostResult {
  readonly postId: string;
  readonly success: boolean;
  readonly approvalStatus?: ApprovalStatus;
  readonly postOwnerId?: string;
  readonly error?: string;
}

export interface ReviewPostResponse {
  readonly success: boolean;
  readonly results: ReviewPostResult[];
  readonly successCount: number;
  readonly totalCount: number;
}

export class ReviewPostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly commentRepository: IApprovalCommentRepository,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort,
    private readonly deadlineRepository?: IDeadlineRepository,
    private readonly lifecycleUseCase?: ApprovalLifecycleUseCase
  ) { }

  async execute(
    request: ReviewPostRequest,
    requestId: string
  ): Promise<ReviewPostResponse> {
    this.logger.info('Reviewing posts', {
      requestId,
      businessId: request.reviewerId,
      action: 'review_post',
      metadata: {
        postIds: request.postIds,
        reviewAction: request.action,
        count: request.postIds.length,
      },
    });

    // Validate request
    if (!request.postIds || request.postIds.length === 0) {
      throw new ValidationError(
        { requestId, businessId: request.reviewerId, platform: 'approval', action: 'review_post' },
        'postIds must be a non-empty array'
      );
    }

    if (!['approve', 'reject', 'request_revision'].includes(request.action)) {
      throw new ValidationError(
        { requestId, businessId: request.reviewerId, platform: 'approval', action: 'review_post' },
        `Invalid review action: ${request.action}`
      );
    }

    // Reject/revision must have a message
    if ((request.action === 'reject' || request.action === 'request_revision') && !request.message) {
      throw new ValidationError(
        { requestId, businessId: request.reviewerId, platform: 'approval', action: 'review_post' },
        `A message is required when ${request.action === 'reject' ? 'rejecting' : 'requesting revision'}`
      );
    }

    const results: ReviewPostResult[] = [];
    const allPostIds = new Set(request.postIds);

    // If applyToGroup, expand postIds to include all group posts
    if (request.applyToGroup) {
      for (const postId of request.postIds) {
        const post = await this.postRepository.findById({ value: postId });
        if (post?.groupId) {
          const groupPosts = await this.postRepository.findByGroupId(post.groupId);
          groupPosts.forEach((gp) => allPostIds.add(gp.id.value));
        }
      }
    }

    // Process each post
    for (const postId of allPostIds) {
      try {
        const result = await this.reviewSinglePost(
          postId,
          request.reviewerId,
          request.reviewerName,
          request.action,
          request.message,
          requestId
        );
        results.push(result);

        // If approved, trigger lifecycle hooks
        if (result.success && request.action === 'approve' && this.lifecycleUseCase) {
          try {
            await this.lifecycleUseCase.handleAfterApproved(postId, requestId);
          } catch (lifecycleError) {
            this.logger.error('Failed to handle lifecycle after approval', {
              requestId,
              metadata: { postId, error: (lifecycleError as Error).message }
            });
          }
        }
      } catch (err) {
        results.push({
          postId,
          success: false,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    const successCount = results.filter((r) => r.success).length;

    this.logger.info('Post review completed', {
      requestId,
      businessId: request.reviewerId,
      action: 'review_post_complete',
      metadata: { successCount, totalCount: results.length },
    });

    // Emit real-time notifications for reviewed posts — use already-known owner IDs
    if (this.socketPort) {
      for (const result of results.filter((r) => r.success && r.postOwnerId)) {
        this.socketPort.emitToUser(result.postOwnerId!, 'approval:reviewed', {
          postId: result.postId,
          action: request.action,
          approvalStatus: result.approvalStatus,
          reviewerName: request.reviewerName,
          message: request.message,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return {
      success: successCount > 0,
      results,
      successCount,
      totalCount: results.length,
    };
  }

  private async reviewSinglePost(
    postId: string,
    reviewerId: string,
    reviewerName: string,
    action: ReviewAction,
    message: string | undefined,
    requestId: string
  ): Promise<ReviewPostResult> {
    const post = await this.postRepository.findById({ value: postId });
    if (!post) {
      return { postId, success: false, error: 'Post not found' };
    }

    if (post.userId.value === reviewerId && action === 'approve') {
      return { postId, success: false, error: 'Cannot approve your own post' };
    }

    let updatedPost: Post;
    let approvalAction: ApprovalAction;

    try {
      switch (action) {
        case 'approve':
          updatedPost = post.approve(reviewerId);
          approvalAction = ApprovalAction.APPROVED;
          break;
        case 'reject':
          updatedPost = post.reject(reviewerId);
          approvalAction = ApprovalAction.REJECTED;
          break;
        case 'request_revision':
          updatedPost = post.requestRevision(reviewerId);
          approvalAction = ApprovalAction.REVISION_REQUESTED;
          break;
        default:
          return { postId, success: false, error: `Unknown action: ${action}` };
      }
    } catch (domainError) {
      return {
        postId,
        success: false,
        error: domainError instanceof Error ? domainError.message : 'Domain validation failed',
      };
    }

    await this.postRepository.save(updatedPost);

    if (action === 'approve' || action === 'reject') {
      if (this.deadlineRepository) {
        try {
          await this.deadlineRepository.deleteByPostId(postId);
        } catch (err) {
          // Non-critical: log but don't fail the review
          this.logger.warn(`Failed to cleanup deadline for post ${postId}`, {
            requestId,
            metadata: { error: (err as Error).message },
          });
        }
      }
    }

    const actionComment = ApprovalComment.createAction({
      id: { value: IdGenerator.generateCommentId() },
      postId,
      userId: reviewerId,
      userName: reviewerName,
      action: approvalAction,
    });
    await this.commentRepository.save(actionComment);

    if (message && message.trim().length > 0) {
      const textComment = ApprovalComment.create({
        id: { value: IdGenerator.generateCommentId() },
        postId,
        userId: reviewerId,
        userName: reviewerName,
        text: message,
      });
      await this.commentRepository.save(textComment);
    }

    this.logger.info(`Post ${action}d`, {
      requestId,
      businessId: reviewerId,
      action: `post_${action}`,
      metadata: { postId },
    });

    return {
      postId,
      success: true,
      approvalStatus: updatedPost.approvalStatus,
      postOwnerId: post.userId.value,
    };
  }
}
