import { ContentPublishingService } from '@application/services/ContentPublishingService';
import { FirstCommentService } from '@application/services/FirstCommentService';
import { PlaceholderResolverService } from '@application/services/PlaceholderResolverService';
import { MediaUseCase } from '@application/use-cases/media/MediaUseCase';
import { RecalculateGroupStatusUseCase } from '@application/use-cases/schedule-groups/RecalculateGroupStatusUseCase';
import { PostStatus, Post, PostId } from '@domain/entities/Post';
import { SocialAccount } from '@domain/ports/IAccountRepository';
import { IAdapterFactoryPort } from '@domain/ports/IAdapterFactoryPort';
import { IDistributedLock, LockResources } from '@domain/ports/IDistributedLock';
import { ILogger } from '@domain/ports/ILogger';
import { INotificationRepository } from '@domain/ports/INotificationRepository';
import { IPostRepository } from '@domain/ports/IPostRepository';
import { ISocialAccountRepository } from '@domain/ports/ISocialAccountRepository';
import { ISocketPort } from '@domain/ports/ISocketPort';
import { Media, MediaType } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent as PostContentVO } from '@domain/value-objects/PostContent';
import * as cron from 'node-cron';

export class CronScheduler {
  private task: cron.ScheduledTask | null = null;
  private isRunning = false;

  constructor(
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly contentPublishingService: ContentPublishingService,
    private readonly firstCommentService: FirstCommentService, // NEW: for idempotent first comment posting
    private readonly mediaUseCase: MediaUseCase,
    private readonly logger: ILogger,
    private readonly notificationRepo: INotificationRepository,
    private readonly adapterFactory: IAdapterFactoryPort, // For postComment
    private readonly recalculateGroupStatusUseCase: RecalculateGroupStatusUseCase, // NEW: for group status update
    private readonly distributedLock?: IDistributedLock, // NEW: for multi-instance deployment
    private readonly socketPort?: ISocketPort,
    private readonly placeholderResolver?: PlaceholderResolverService
  ) {}

  public start() {
    if (this.isRunning) {
      return;
    }
    this.task = cron.schedule('* * * * *', async () => {
      await this.processScheduledPosts();
      if (new Date().getMinutes() % 10 === 0) {
        await this.cleanupStaleTasks();
      }
    });

    this.isRunning = true;
    this.logger.info('Cron Scheduler started', {
      requestId: 'system',
      businessId: 'system',
      platform: 'scheduler',
      action: 'start',
    });
  }

  public stop() {
    if (this.task) {
      this.task.stop();
      this.task = null;
      this.isRunning = false;
    }
  }

  private async processScheduledPosts() {
    const requestId = `scheduler-${Date.now()}`;
    const BATCH_SIZE = 5;

    // -----------------------------------------------------------------------
    // -----------------------------------------------------------------------
    let lock = null;
    if (this.distributedLock) {
      lock = await this.distributedLock.tryAcquire(LockResources.cronPublish(), 60000); // 60s TTL
      if (!lock) {
        this.logger.debug('Skipping cron run - another instance is processing', { requestId });
        return;
      }
    }

    try {
      const now = new Date();
      const posts = await this.postRepository.findDueScheduledPosts(now);

      if (posts.length === 0) {
        return;
      }

      // Filter out posts that cannot be published (e.g., pending approval)
      const publishablePosts = posts.filter((p) => p.canBePublished());

      if (publishablePosts.length === 0) {
        if (posts.length > 0) {
          this.logger.info(
            `Found ${posts.length} due posts but none are publishable (approval pending)`,
            { requestId }
          );
        }
        return;
      }

      this.logger.info(`Found ${publishablePosts.length} publishable posts (${posts.length} total due)`, {
        requestId,
        businessId: 'system',
        platform: 'scheduler',
        action: 'process',
      });
      for (let i = 0; i < publishablePosts.length; i += BATCH_SIZE) {
        const batch = publishablePosts.slice(i, i + BATCH_SIZE);
        this.logger.info(
          `Processing batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} posts)`,
          { requestId }
        );

        await Promise.allSettled(batch.map((post) => this.processSinglePost(post, requestId)));
      }
    } catch (error) {
      this.logger.error(
        'Error in scheduler',
        {
          requestId,
          businessId: 'system',
          platform: 'scheduler',
          action: 'process',
        },
        error as Error
      );
    } finally {
      if (lock) {
        await lock.release();
      }
    }
  }

  private async processSinglePost(post: Post, requestId: string) {
    try {
      const userAccounts = await this.accountRepository.findByUserId(post.userId.value);
      const targetAccounts = userAccounts.filter((acc) =>
        post.targetAccounts.some((target: any) => target.value === acc.id)
      );

      if (targetAccounts.length === 0) {
        this.logger.warn(`No valid accounts found for scheduled post ${post.id.value}`, {
          requestId,
        });
        await this.postRepository.updateStatus(post.id, PostStatus.FAILED);
        return;
      }
      const MAX_RETRIES = 3;
      const postWithAttempt = await this.postRepository.tryIncrementPublishAttempts(
        post.id,
        MAX_RETRIES
      );
      if (!postWithAttempt) {
        this.logger.warn(
          `Post ${post.id.value} skipped: exceeded max retries or already processing`,
          { requestId }
        );
        return;
      }
      await this.postRepository.updateStatus(post.id, PostStatus.PUBLISHING);
      this.logger.info(
        `Processing media for post ${post.id.value} for platform-specific accounts`,
        {
          requestId,
        }
      );
      const results = await Promise.allSettled(
        targetAccounts.map(async (account) => {
          const type = (post.originalPayload?.type as 'post' | 'reel' | 'story') || 'post';

          // Resolve account-specific content and media (overrides)
          let accountContent = post.getContentForAccount(account);
          const accountMedia = post.getMediaForAccount(account);
          const processedAccountMedia = await this.processMediaForPublish(
            accountMedia,
            post.userId.value
          );

          // Resolve account-specific options from override if any
          const override = post.getOverrideForAccount(account);
          const platformOptions = override?.options || post.originalPayload?.platformOptions;

          // Resolve placeholders at actual publish time (not schedule time)
          if (this.placeholderResolver) {
            accountContent = await this.placeholderResolver.resolvePostContent(
              post.userId.value, accountContent
            );
          }

          const result = await this.contentPublishingService.publish(
            account.provider,
            account.accessToken,
            accountContent,
            processedAccountMedia,
            {
              type,
              providerId: account.providerId,
              scheduledTime: null,
              title: platformOptions?.tiktok?.title,
              privacyLevel: platformOptions?.tiktok?.privacyLevel,
              platformOptions,
              postId: post.id.value,
              publishAttempt: postWithAttempt.publishAttempts,
              requestId,
              businessId: account.id || 'unknown',
            }
          );
          const publishResult = {
            platformPostId: result.id,
            permalink: null,
            publishedAt: new Date(),
          };

          return { account, result: publishResult };
        })
      );
      const successfulResults = results.filter((r) => r.status === 'fulfilled');
      if (post.firstComment && successfulResults.length > 0) {
        // Resolve placeholders in first comment at publish time
        let resolvedFirstComment = post.firstComment;
        if (this.placeholderResolver) {
          resolvedFirstComment = await this.placeholderResolver.resolveText(
            post.userId.value, resolvedFirstComment
          );
        }

        await Promise.allSettled(
          successfulResults.map((r) => {
            const { account, result } = (r as PromiseFulfilledResult<any>).value;
            return this.postFirstComment(
              post.id, // NEW: Pass postId for idempotency check
              account,
              result.platformPostId,
              resolvedFirstComment!,
              requestId
            );
          })
        );
      }
      const allSuccess = results.every((r) => r.status === 'fulfilled');
      const anySuccess = results.some((r) => r.status === 'fulfilled');

      // Determine final status: PUBLISHED (all ok), PARTIAL (some ok), FAILED (none ok)
      let finalStatus: PostStatus;
      if (allSuccess) {
        finalStatus = PostStatus.PUBLISHED;
      } else if (anySuccess) {
        finalStatus = PostStatus.PARTIAL;
      } else {
        finalStatus = PostStatus.FAILED;
      }

      await this.postRepository.updateStatus(post.id, finalStatus);

      // -----------------------------------------------------------------------
      // -----------------------------------------------------------------------
      if (post.groupId) {
        try {
          await this.recalculateGroupStatusUseCase.onPostStatusChange(post, requestId);
        } catch (groupError) {
          this.logger.warn(`Failed to recalculate group status for ${post.groupId}`, {
            requestId,
            metadata: { groupId: post.groupId, error: (groupError as Error).message },
          });
        }
      }

      for (const item of results) {
        let notificationData: any;

        if (item.status === 'fulfilled') {
          const { account, result } = item.value;
          notificationData = {
            userId: post.userId.value,
            type: 'post_published' as const,
            severity: 'success' as const,
            postId: post.id.value,
            platform: account.provider,
            accountName: account.name,
            message: `Successfully published to ${account.name}`,
          };
        } else {
          notificationData = {
            userId: post.userId.value,
            type: 'post_failed' as const,
            severity: 'error' as const,
            postId: post.id.value,
            platform: 'unknown',
            accountName: 'One of your accounts',
            message: `Failed to publish post: ${item.reason?.message || 'Unknown error'}`,
          };
        }
        await this.notificationRepo.create(notificationData as any);
        if (this.socketPort) {
          this.socketPort.emitToUser(post.userId.value, 'scheduled_post_update', {
            ...notificationData,
            createdAt: new Date(),
          });
        }
      }

      if (!allSuccess) {
        this.logger.warn(`Post ${post.id.value} partially failed or failed`, {
          requestId,
          metadata: {
            results: results.map((r) => (r.status === 'fulfilled' ? 'success' : 'failed')),
          },
        });
      }
    } catch (error) {
      this.logger.error(
        `Error processing post ${post.id.value}`,
        {
          requestId,
          businessId: 'system',
          platform: 'scheduler',
          action: 'processSinglePost',
        },
        error as Error
      );
      await this.postRepository.updateStatus(
        post.id,
        post.status === PostStatus.PUBLISHING ? PostStatus.FAILED : post.status
      );
      await this.notificationRepo.create({
        userId: post.userId.value,
        type: 'post_failed' as const,
        severity: 'error' as const,
        postId: post.id.value,
        platform: 'System',
        accountName: 'Scheduler',
        message: `System error publishing post: ${(error as Error).message}`,
      } as any);
    }
  }

  private async processMediaForPublish(mediaList: Media[], userId: string): Promise<Media[]> {
    return Promise.all(
      mediaList.map(async (m) => {
        if (m.hasOriginal() && m.metadata?.editData) {
          try {
            const medialType = m.isVideo() ? 'video' : 'image';
            const processedUrl = await this.mediaUseCase.uploadWithEdit(
              userId,
              m.originalUrl!,
              medialType,
              m.metadata.editData
            );

            return Media.create(processedUrl, m.type, m.mimeType, m.thumbnail, {
              ...m.metadata,
              editData: undefined,
            });
          } catch (err) {
            this.logger.error('Failed to process media during publish, using original', {
              metadata: { url: m.url, error: (err as Error).message },
            });
            return m;
          }
        }
        return m;
      })
    );
  }

  private async cleanupStaleTasks() {
    const requestId = `cleanup-${Date.now()}`;

    try {
      const STUCK_THRESHOLD_MINUTES = 10;
      const stuckThreshold = new Date(Date.now() - STUCK_THRESHOLD_MINUTES * 60 * 1000);
      const now = new Date();

      const allScheduledPosts = await this.postRepository.findDueScheduledPosts(now);
      this.logger.info('Running cleanup for stuck PUBLISHING posts', {
        requestId,
        metadata: {
          stuckThresholdMinutes: STUCK_THRESHOLD_MINUTES,
          checkTime: now.toISOString(),
        },
      });
      const stuckPostsRecovered = await this.recoverStuckPublishingPosts(stuckThreshold, requestId);
      const RETENTION_DAYS = 30;
      const expiredPostsDeleted = await this.postRepository.cleanupExpiredPosts(RETENTION_DAYS);

      if (stuckPostsRecovered > 0 || expiredPostsDeleted > 0) {
        this.logger.info('Cleanup completed', {
          requestId,
          metadata: {
            stuckPostsRecovered,
            expiredPostsDeleted,
          },
        });
      }
    } catch (error) {
      this.logger.error('Cleanup job failed', { requestId }, error as Error);
    }
  }

  private async recoverStuckPublishingPosts(
    stuckThreshold: Date,
    requestId: string
  ): Promise<number> {
    try {
      const recovered = await this.postRepository.recoverStuckPublishingPosts(stuckThreshold);

      if (recovered > 0) {
        this.logger.info('Recovered stuck PUBLISHING posts', {
          requestId,
          metadata: {
            recoveredCount: recovered,
            threshold: stuckThreshold.toISOString(),
          },
        });
      }

      return recovered;
    } catch (error) {
      this.logger.error('Failed to recover stuck PUBLISHING posts', { requestId }, error as Error);
      return 0;
    }
  }

  /**
   * Post first comment sau khi publish th�nh c�ng
   * Ch? areas v?i platforms h? tr? comment API (Facebook, Instagram)
   * ✅ IDEMPOTENT: Check firstCommentPosted trước khi post
   */
  private async postFirstComment(
    postId: PostId,
    account: SocialAccount,
    platformPostId: string,
    comment: string,
    requestId: string
  ): Promise<void> {
    await this.firstCommentService.postFirstComment(
      postId,
      account,
      platformPostId,
      comment,
      requestId
    );
  }
}
