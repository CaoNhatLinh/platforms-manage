import { Post, PostId, PostStatus } from '../../../domain/entities/Post';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';

export class UpdatePostStatusUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  public async execute(
    userId: string,
    postId: string,
    newStatus: string,
    requestId: string
  ): Promise<any> {
    const post = await this.postRepository.findById({ value: postId } as PostId);

    if (!post || post.userId.value !== userId) {
      throw new ValidationError(
        { requestId, businessId: userId, platform: 'posts', action: 'update_status' },
        'Post not found or access denied'
      );
    }

    const currentStatus = post.status;
    const normalizedNewStatus = newStatus.toUpperCase() as PostStatus;

    if (normalizedNewStatus === currentStatus) {
      return { id: post.id.value, status: post.status };
    }

    let updatedPost: Post;

    switch (normalizedNewStatus) {
      case PostStatus.PAUSED:
        if (currentStatus !== PostStatus.SCHEDULED) {
          throw new DomainError({
            code: ErrorCode.VALIDATION_FAILED,
            severity: ErrorSeverity.MEDIUM,
            safeMessage: `Cannot pause post with status ${currentStatus}`,
            context: { requestId, businessId: postId, platform: 'posts', action: 'update_status', metadata: { currentStatus, newStatus: normalizedNewStatus } },
            isRecoverable: false
          });
        }
        updatedPost = post.markAsPaused();
        break;

      case PostStatus.SCHEDULED:
        if (currentStatus !== PostStatus.PAUSED) {
          throw new DomainError({
            code: ErrorCode.VALIDATION_FAILED,
            severity: ErrorSeverity.MEDIUM,
            safeMessage: `Cannot resume post with status ${currentStatus}`,
            context: { requestId, businessId: postId, platform: 'posts', action: 'update_status', metadata: { currentStatus, newStatus: normalizedNewStatus } },
            isRecoverable: false
          });
        }
        updatedPost = post.unpause();
        break;

      case PostStatus.DRAFT:
        if (currentStatus === PostStatus.PUBLISHED) {
          throw new DomainError({
            code: ErrorCode.VALIDATION_FAILED,
            severity: ErrorSeverity.MEDIUM,
            safeMessage: 'Cannot move published post to draft',
            context: { requestId, businessId: postId, platform: 'posts', action: 'update_status', metadata: { currentStatus, newStatus: normalizedNewStatus } },
            isRecoverable: false
          });
        }
        updatedPost = post.moveToDraft();
        break;

      default:
        throw new DomainError({
          code: ErrorCode.VALIDATION_FAILED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Invalid status transition to ${normalizedNewStatus}`,
          context: { requestId, businessId: postId, platform: 'posts', action: 'update_status', metadata: { currentStatus, newStatus: normalizedNewStatus } },
          isRecoverable: false
        });
    }

    await this.postRepository.save(updatedPost);

    this.logger.info('Post status updated', {
      requestId,
      businessId: userId,
      action: 'UpdatePostStatus',
      metadata: { postId, oldStatus: currentStatus, newStatus: normalizedNewStatus },
    });

    return {
      id: updatedPost.id.value,
      status: updatedPost.status,
      scheduledTime: updatedPost.scheduledTime?.value,
    };
  }
}
