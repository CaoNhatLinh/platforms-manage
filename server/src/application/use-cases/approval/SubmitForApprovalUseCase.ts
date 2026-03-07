

import { Post, ApprovalStatus } from '../../../domain/entities/Post';
import { ApprovalComment, ApprovalAction } from '../../../domain/entities/ApprovalComment';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IApprovalCommentRepository } from '../../../domain/ports/IApprovalCommentRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export interface SubmitForApprovalRequest {
  readonly userId: string;
  readonly postId: string;
  readonly userName: string;
  readonly message?: string; // Optional note when submitting
  readonly submitGroupPosts?: boolean; // Submit all posts in same group
}

export interface SubmitForApprovalResponse {
  readonly success: boolean;
  readonly postId: string;
  readonly approvalStatus: ApprovalStatus;
  readonly groupPostsSubmitted?: number;
}

export class SubmitForApprovalUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly commentRepository: IApprovalCommentRepository,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort
  ) {}

  async execute(
    request: SubmitForApprovalRequest,
    requestId: string
  ): Promise<SubmitForApprovalResponse> {
    this.logger.info('Submitting post for approval', {
      requestId,
      businessId: request.userId,
      action: 'submit_for_approval',
      metadata: { postId: request.postId },
    });

    // 1. Find post
    const post = await this.postRepository.findById({ value: request.postId });
    if (!post) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'submit_for_approval' },
        `Post ${request.postId} not found`
      );
    }

    // 2. Validate ownership
    if (post.userId.value !== request.userId) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'submit_for_approval' },
        'Access denied: you do not own this post'
      );
    }

    // 3. Domain transition (throws if invalid state)
    const updatedPost = post.submitForApproval();

    // 4. Save post
    await this.postRepository.save(updatedPost);

    // 5. Create action comment
    const actionComment = ApprovalComment.createAction({
      id: { value: IdGenerator.generateCommentId() },
      postId: request.postId,
      userId: request.userId,
      userName: request.userName,
      action: ApprovalAction.SUBMITTED,
    });
    await this.commentRepository.save(actionComment);

    // 6. If user provided a message, add it as a text comment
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

    // 7. Handle group submission (submit all posts in the same group)
    let groupPostsSubmitted = 0;
    if (request.submitGroupPosts && post.groupId) {
      const groupPosts = await this.postRepository.findByGroupId(post.groupId);
      const submittableGroupPosts = groupPosts.filter(
        (gp) =>
          gp.id.value !== post.id.value &&
          gp.userId.value === request.userId &&
          (!gp.approvalStatus ||
            gp.approvalStatus === ApprovalStatus.NONE ||
            gp.approvalStatus === ApprovalStatus.REJECTED ||
            gp.approvalStatus === ApprovalStatus.REVISION_REQUESTED)
      );

      const groupActionComments: ApprovalComment[] = [];

      for (const gp of submittableGroupPosts) {
        try {
          const updatedGp = gp.submitForApproval();
          await this.postRepository.save(updatedGp);
          groupPostsSubmitted++;

          groupActionComments.push(
            ApprovalComment.createAction({
              id: { value: IdGenerator.generateCommentId() },
              postId: gp.id.value,
              userId: request.userId,
              userName: request.userName,
              action: ApprovalAction.SUBMITTED,
              text: `${request.userName} submitted this post for approval (group submission)`,
            })
          );
        } catch (err) {
          this.logger.warn('Failed to submit group post for approval', {
            requestId,
            businessId: request.userId,
            action: 'submit_group_post',
            metadata: { postId: gp.id.value, error: (err as Error).message },
          });
        }
      }

      if (groupActionComments.length > 0) {
        await this.commentRepository.batchSave(groupActionComments);
      }
    }

    this.logger.info('Post submitted for approval successfully', {
      requestId,
      businessId: request.userId,
      action: 'submit_for_approval_complete',
      metadata: {
        postId: request.postId,
        groupPostsSubmitted,
      },
    });

    // Emit real-time notification — broadcast so reviewers (all users) get notified
    if (this.socketPort) {
      this.socketPort.broadcast('approval:submitted', {
        postId: request.postId,
        approvalStatus: ApprovalStatus.PENDING_APPROVAL,
        userId: request.userId,
        userName: request.userName,
        groupPostsSubmitted,
        timestamp: new Date().toISOString(),
      });
    }

    return {
      success: true,
      postId: request.postId,
      approvalStatus: ApprovalStatus.PENDING_APPROVAL,
      groupPostsSubmitted: groupPostsSubmitted > 0 ? groupPostsSubmitted : undefined,
    };
  }
}
