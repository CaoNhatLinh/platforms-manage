import { SocialAccount } from '@domain/ports/IAccountRepository';
import { IAdapterFactoryPort } from '@domain/ports/IAdapterFactoryPort';
import { PostId } from '@domain/entities/Post';
import { ILogger } from '@domain/ports/ILogger';
import { IPostRepository } from '@domain/ports/IPostRepository';

export class FirstCommentService {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly logger: ILogger
  ) { }

  public async postFirstComment(
    postId: PostId,
    account: SocialAccount,
    platformPostId: string,
    comment: string,
    requestId: string
  ): Promise<void> {
    try {
      const post = await this.postRepository.findById(postId);
      if (!post || post.firstCommentPosted) {
        this.logger.info('First comment already posted or post not found, skipping', {
          requestId,
          metadata: {
            postId: postId.value,
            alreadyPosted: post?.firstCommentPosted,
          },
        });
        return;
      }

      const platform = account.platform;
      const adapter = this.adapterFactory.getAdapter(platform);
      if (!adapter.postComment) {
        this.logger.info(
          `Platform ${account.platform.toString()} không hỗ trợ comment API, skip first comment`,
          {
            requestId,
            platform: account.platform.toString(),
          }
        );
        return;
      }
      // Retry logic due to Facebook API eventual consistency (post_id propagation delay)
      let commentResult;
      let attempt = 0;
      let posted = false;
      const MAX_ATTEMPTS = 3;

      while (attempt < MAX_ATTEMPTS && !posted) {
        try {
          if (attempt > 0) {
            this.logger.info(`Retrying first comment on attempt ${attempt + 1}`, { requestId, metadata: { platform: account.platform.toString(), postId: platformPostId } });
            // wait 2 or 3 seconds before hitting the API again
            await new Promise(resolve => setTimeout(resolve, 3000));
          } else if (account.platform.toString() === 'facebook') {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }

          commentResult = await adapter.postComment(platformPostId, comment, account.accessToken);
          posted = true;
        } catch (postError: any) {
          attempt++;
          if (attempt >= MAX_ATTEMPTS) {
            throw postError;
          }
        }
      }

      const commentId = commentResult?.id;

      const updatedPost = post.markFirstCommentPosted(commentId);
      await this.postRepository.save(updatedPost);

      this.logger.info('First comment posted successfully', {
        requestId,
        businessId: account.userId.value,
        platform: account.platform.toString(),
        action: 'postFirstComment',
        metadata: {
          postId: platformPostId,
          commentId: commentId,
          firstCommentPosted: true
        },
      });
    } catch (error) {
      this.logger.warn('Failed to post first comment (non-blocking)', {
        requestId,
        metadata: {
          platform: account.platform.toString(),
          postId: platformPostId,
          error: (error as Error).message,
        },
      });
    }
  }
}