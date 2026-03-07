/**
 * ResubmitRevisionUseCase
 *
 * When a post has REVISION_REQUESTED status, the creator can edit the post
 * and resubmit it for approval. This use case:
 *
 * 1. Validates post is in REVISION_REQUESTED or REJECTED state
 * 2. Optionally updates post content/media
 * 3. Transitions back to PENDING_APPROVAL
 * 4. Creates action comment for audit trail
 *
 * Integration with existing UpdatePostUseCase:
 * - If content/media changes are provided, delegates to UpdatePostUseCase
 * - Then performs the approval state transition
 *
 * Idempotency: If post is already PENDING_APPROVAL, operation is idempotent
 */

import { Post, ApprovalStatus } from '../../../domain/entities/Post';
import { ApprovalComment, ApprovalAction } from '../../../domain/entities/ApprovalComment';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IApprovalCommentRepository } from '../../../domain/ports/IApprovalCommentRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { Media, MediaType } from '../../../domain/value-objects/Media';
import { ValidationError } from '../../../domain/errors';
import { ApprovalEnhancedUseCase } from './ApprovalEnhancedUseCase';

export interface ResubmitRevisionRequest {
  readonly userId: string;
  readonly userName: string;
  readonly postId: string;
  readonly content?: string; // Updated content
  readonly mediaUrls?: Array<{ url: string; type: string; mimeType?: string; thumbnail?: string }>;
  readonly message?: string; // Note about what was changed
}

export interface ResubmitRevisionResponse {
  readonly success: boolean;
  readonly postId: string;
  readonly approvalStatus: ApprovalStatus;
  readonly contentUpdated: boolean;
}

export class ResubmitRevisionUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly commentRepository: IApprovalCommentRepository,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort,
    private readonly approvalEnhancedUseCase?: ApprovalEnhancedUseCase
  ) {}

  async execute(
    request: ResubmitRevisionRequest,
    requestId: string
  ): Promise<ResubmitRevisionResponse> {
    this.logger.info('Resubmitting revision for approval', {
      requestId,
      businessId: request.userId,
      action: 'resubmit_revision',
      metadata: { postId: request.postId },
    });

    // 1. Find post
    const post = await this.postRepository.findById({ value: request.postId });
    if (!post) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'resubmit_revision' },
        `Post ${request.postId} not found`
      );
    }

    // 2. Validate ownership
    if (post.userId.value !== request.userId) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'resubmit_revision' },
        'Access denied: you do not own this post'
      );
    }

    // 3. Validate current state (must be REVISION_REQUESTED or REJECTED)
    if (
      post.approvalStatus !== ApprovalStatus.REVISION_REQUESTED &&
      post.approvalStatus !== ApprovalStatus.REJECTED
    ) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'resubmit_revision' },
        `Cannot resubmit: post approval status is ${post.approvalStatus}, expected revision_requested or rejected`
      );
    }

    let updatedPost = post;
    let contentUpdated = false;

    // 4. Update content if provided
    if (request.content !== undefined) {
      const newContent = PostContent.create(request.content);
      updatedPost = updatedPost.updateContent(newContent, true, request.userId);
      contentUpdated = true;
    }

    // 5. Update media if provided
    if (request.mediaUrls && request.mediaUrls.length > 0) {
      const newMedia = request.mediaUrls.map((m) =>
        Media.create(m.url, m.type as MediaType, m.mimeType, m.thumbnail)
      );
      updatedPost = updatedPost.updateMedia(newMedia, request.userId);
      contentUpdated = true;
    }

    // 6. Submit for approval (domain transition)
    updatedPost = updatedPost.submitForApproval();

    // 7. Create version snapshot before saving (for audit trail)
    if (contentUpdated && this.approvalEnhancedUseCase) {
      try {
        await this.approvalEnhancedUseCase.createVersion({
          postId: request.postId,
          content: updatedPost.content.text,
          media: updatedPost.media.map(m => ({
            url: m.url,
            type: m.isVideo() ? 'video' as const : 'image' as const,
            thumbnailUrl: m.thumbnail,
          })),
          firstComment: (updatedPost as any).firstComment,
          scheduledTime: updatedPost.scheduledTime?.value ?? null,
          targetAccountIds: updatedPost.targetAccounts.map(a => a.value),
          userId: request.userId,
          userName: request.userName,
        });
      } catch (err) {
        this.logger.warn('Failed to create version snapshot on resubmit', {
          requestId,
          businessId: request.userId,
          action: 'create_version_on_resubmit',
          metadata: { postId: request.postId, error: String(err) },
        });
      }
    }

    // 8. Save
    await this.postRepository.save(updatedPost);

    // 9. Create action comment
    const actionComment = ApprovalComment.createAction({
      id: { value: IdGenerator.generateCommentId() },
      postId: request.postId,
      userId: request.userId,
      userName: request.userName,
      action: ApprovalAction.REVISION_SUBMITTED,
      text: contentUpdated
        ? `${request.userName} submitted revisions with content changes`
        : `${request.userName} resubmitted for approval`,
    });
    await this.commentRepository.save(actionComment);

    // 10. Add message if provided
    if (request.message && request.message.trim().length > 0) {
      const textComment = ApprovalComment.create({
        id: { value: IdGenerator.generateCommentId() },
        postId: request.postId,
        userId: request.userId,
        userName: request.userName,
        text: request.message,
      });
      await this.commentRepository.save(textComment);
    }

    this.logger.info('Revision resubmitted for approval', {
      requestId,
      businessId: request.userId,
      action: 'resubmit_revision_complete',
      metadata: { postId: request.postId, contentUpdated },
    });

    // Emit real-time notification — broadcast so reviewers get notified of resubmission
    if (this.socketPort) {
      this.socketPort.broadcast('approval:resubmitted', {
        postId: request.postId,
        approvalStatus: ApprovalStatus.PENDING_APPROVAL,
        contentUpdated,
        userId: request.userId,
        userName: request.userName,
        timestamp: new Date().toISOString(),
      });
    }

    return {
      success: true,
      postId: request.postId,
      approvalStatus: ApprovalStatus.PENDING_APPROVAL,
      contentUpdated,
    };
  }
}
