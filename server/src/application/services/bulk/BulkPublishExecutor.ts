import {
  BulkItemResult,
  BulkItem,
  BulkPost,
  BulkReel,
  BulkStory,
  BulkMediaItem,
} from '../../../domain/entities/BulkContent';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { Media as MediaVO, MediaType } from '../../../domain/value-objects/Media';
import { Platform } from '../../../domain/value-objects/Platform';
import { PostContent as PostContentVO } from '../../../domain/value-objects/PostContent';
import { SocialAccount as DomainSocialAccount } from '../../../domain/ports/IAccountRepository';
import { SocialAccount } from '../../../types';
import { toPlatformName } from '../../../types/platform.types';
import { ContentPublishingService } from '../ContentPublishingService';
import { FirstCommentService } from '../FirstCommentService';
import { PlaceholderResolverService } from '../PlaceholderResolverService';
import { PlatformExecutionService } from '../PlatformExecutionService';
import { PublicationErrorHandler } from '../PublicationErrorHandler';
import { PlatformSpecificConfig } from './BulkValidationService';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';
import { BulkMediaProcessor } from './BulkMediaProcessor';

export interface PublishTask {
  id: string; // ItemId
  dbPostId?: string; // Links to local DB Post
  platform: string;
  accountId: string;
  accountName?: string;
  type?: 'post' | 'reel' | 'story';
  accessToken?: string;
  scheduledTime?: Date | null;
  firstComment?: string;
  execute: (onStatusUpdate?: (status: string) => Promise<void>) => Promise<{ id?: string }>;
}

export interface PublishTaskResult {
  itemId: string;
  accountId: string;
  platformId?: string;
  success: boolean;
  error?: string;
}

/**
 * BulkPublishExecutor
 *
 * Responsibilities:
 * - Create publish tasks for posts, reels, and stories
 * - Execute platform-specific publishing logic
 * - Handle media processing during task execution
 * - Support progress callbacks (milestones)
 * - Coordinate with PlatformExecutionService for retry and token refresh
 * - Centralized error handling via PublicationErrorHandler
 *
 * Extracted from BulkCreateUseCase (Phase 3.2)
 */
export class BulkPublishExecutor {
  private rateLimitCircuitBreaker = {
    failures: 0,
    lastFailureTime: 0,
    isOpen: false,
    consecutiveSuccesses: 0,
  };

  private adaptiveConcurrency = {
    currentLimit: 3,
    minLimit: 1,
    maxLimit: 5,
    adjustmentCooldown: 30000, // 30 seconds
    lastAdjustment: 0,
  };

  constructor(
    private readonly contentPublishingService: ContentPublishingService,
    private readonly platformExecutionService: PlatformExecutionService,
    private readonly mediaProcessor: BulkMediaProcessor,
    private readonly logger: ILogger,
    private readonly adapterFactory?: IAdapterFactoryPort,
    private readonly errorHandler?: PublicationErrorHandler,
    private readonly firstCommentService?: FirstCommentService,
    private readonly placeholderResolver?: PlaceholderResolverService
  ) {}

  public createPostTask(
    post: BulkPost,
    account: SocialAccount,
    config: PlatformSpecificConfig,
    userId: string,
    dbPostId?: string
  ): PublishTask {
    const firstComment = config.firstComment;

    return {
      id: post.clientId,
      dbPostId,
      platform: toPlatformName(account.provider),
      accountId: account.id!,
      accountName: account.name,
      scheduledTime: config.scheduledTime,
      firstComment,
      type: 'post',
      execute: async (onStatusUpdate) => {
        if (onStatusUpdate) {
          await onStatusUpdate('media_uploading:0');
        }

        const hasLocalFiles =
          config.media && config.media.some((m: BulkMediaItem) => m.url?.startsWith('file://'));
        const hasEditData =
          config.editData || (config.media && config.media.some((m: BulkMediaItem) => m.editData));
        const needsProcessing = hasLocalFiles || hasEditData;

        let processedMedia = config.media || [];
        if (needsProcessing && config.media) {
          processedMedia = await this.mediaProcessor.processAndUploadMedia(
            config.media,
            userId,
            config.editData,
            async (curr, tot) => {
              if (onStatusUpdate) {
                await onStatusUpdate(`media_uploading:${ curr }/${tot}`);
              }
            }
          );
        }
if (onStatusUpdate) {
  await onStatusUpdate('platform_publishing');
}

// Resolve placeholders at publish time (not at schedule time)
let resolvedContent = config.content || config.title || '';
let resolvedFirstComment = firstComment;
if (this.placeholderResolver) {
  resolvedContent = await this.placeholderResolver.resolveTextWithContext(
    userId, resolvedContent, { accountName: account.name, accountId: account.id }
  );
  if (resolvedFirstComment) {
    resolvedFirstComment = await this.placeholderResolver.resolveTextWithContext(
      userId, resolvedFirstComment, { accountName: account.name, accountId: account.id }
    ) || undefined;
  }
}

return this.platformExecutionService.execute(
  account.id!,
  'publish_post',
  async (accessToken) => {
    const result = await this.contentPublishingService.publish(
      account.provider,
      accessToken,
      PostContentVO.create(resolvedContent, post.link),
      processedMedia.map((m: BulkMediaItem) =>
        MediaVO.create(
          m.url!,
          m.type === 'video' ? MediaType.VIDEO : MediaType.IMAGE,
          m.mimeType || '',
          // BulkMediaItem has thumbnail property
          (m as any).thumbnail || ''
        )
      ),
      {
        type: 'post',
        providerId: account.providerId,
        title: config.title,
        scheduledTime: config.scheduledTime,
        platformOptions:
          (config as any).options?.[account.provider] || (config as any).options,
        postId: dbPostId || post.clientId, // Use dbPostId if available, otherwise clientId
        publishAttempt: 1,
        requestId: 'bulk_publish',
        businessId: account.id || 'unknown',
      }
    );
    await this.handlePostPublishActions(result.id, resolvedFirstComment, account, accessToken, dbPostId);
    return result;
  }
);
      },
    };
  }

  public createReelTask(
  reel: BulkReel,
  account: SocialAccount,
  config: PlatformSpecificConfig,
  userId: string,
  dbPostId ?: string
): PublishTask {
  const firstComment = config.firstComment;

  return {
    id: reel.clientId,
    dbPostId,
    platform: toPlatformName(account.provider),
    accountId: account.id!,
    accountName: account.name,
    scheduledTime: config.scheduledTime,
    firstComment,
    type: 'reel',
    execute: async (onStatusUpdate) => {
      if (onStatusUpdate) {
        await onStatusUpdate('media_uploading:0');
      }

      const videoMedia = config.media?.[0] || reel.media;
      const isLocalFile = videoMedia.url?.startsWith('file://');
      const hasEditData = config.editData || videoMedia.editData;
      const needsProcessing = isLocalFile || hasEditData;

      let processedMedia = [videoMedia];
      if (needsProcessing) {
        processedMedia = await this.mediaProcessor.processAndUploadMedia(
          [videoMedia],
          userId,
          config.editData,
          async (curr, tot) => {
            if (onStatusUpdate) {
              await onStatusUpdate(`media_uploading:${curr}/${tot}`);
            }
          }
        );
      }
      const videoUrl = processedMedia[0]?.url || reel.media.url!;
      if (onStatusUpdate) {
        await onStatusUpdate('platform_publishing');
      }

      // Resolve placeholders at publish time
      let resolvedTitle = config.title || '';
      let resolvedReelFirstComment = firstComment;
      if (this.placeholderResolver) {
        resolvedTitle = await this.placeholderResolver.resolveTextWithContext(
          userId, resolvedTitle, { accountName: account.name, accountId: account.id }
        );
        if (resolvedReelFirstComment) {
          resolvedReelFirstComment = await this.placeholderResolver.resolveTextWithContext(
            userId, resolvedReelFirstComment, { accountName: account.name, accountId: account.id }
          ) || undefined;
        }
      }

      return this.platformExecutionService.execute(
        account.id!,
        'publish_reel',
        async (accessToken) => {
          const result = await this.contentPublishingService.publish(
            account.provider,
            accessToken,
            PostContentVO.create(resolvedTitle, ''),
            [MediaVO.create(videoUrl, MediaType.VIDEO, 'video/mp4')],
            {
              type: 'reel',
              providerId: account.providerId,
              title: resolvedTitle,
              scheduledTime: config.scheduledTime,
              platformOptions:
                (config as any).options?.[account.provider] || (config as any).options,
              postId: dbPostId || reel.clientId,
              publishAttempt: 1,
              requestId: 'bulk_publish',
              businessId: account.id || 'unknown',
            }
          );
          await this.handlePostPublishActions(result.id, resolvedReelFirstComment, account, accessToken, dbPostId);
          return result;
        }
      );
    },
  };
}

  /**
   * Create a publish task for a story (ephemeral content)
   */
  public createStoryTask(
  story: BulkStory,
  media: BulkMediaItem,
  account: SocialAccount,
  config: PlatformSpecificConfig,
  userId: string,
  dbPostId ?: string
): PublishTask {
  return {
    id: story.clientId,
    dbPostId,
    platform: toPlatformName(account.provider),
    accountId: account.id!,
    accountName: account.name,
    scheduledTime: config.scheduledTime,
    type: 'story',
    execute: async (onStatusUpdate) => {
      if (onStatusUpdate) {
        await onStatusUpdate('media_uploading:0');
      }

      // ✅ FIX: Chỉ xử lý khi media là file local hoặc có editData
      const isLocalFile = media.url?.startsWith('file://');
      const hasEditData = config.editData || media.editData;
      const needsProcessing = isLocalFile || hasEditData;

      let processedMedia = [media];
      if (needsProcessing) {
        processedMedia = await this.mediaProcessor.processAndUploadMedia(
          [media],
          userId,
          config.editData,
          async (curr, tot) => {
            if (onStatusUpdate) {
              await onStatusUpdate(`media_uploading:${curr}/${tot}`);
            }
          }
        );
      }
      const mediaUrl = processedMedia[0]?.url || media.url!;
      if (onStatusUpdate) {
        await onStatusUpdate('platform_publishing');
      }

      return this.platformExecutionService.execute(
        account.id!,
        'publish_story',
        async (accessToken) => {
          return await this.contentPublishingService.publish(
            account.provider,
            accessToken,
            PostContentVO.create('', ''),
            [
              MediaVO.create(
                mediaUrl,
                media.type === 'video' ? MediaType.VIDEO : MediaType.IMAGE
              ),
            ],
            {
              type: 'story',
              providerId: account.providerId,
              scheduledTime: config.scheduledTime,
              platformOptions:
                (config as any).options?.[account.provider] || (config as any).options,
              postId: dbPostId || story.clientId,
              publishAttempt: 1,
              requestId: 'bulk_publish',
              businessId: account.id || 'unknown',
            }
          );
        }
      );
    },
  };
}

  private async handlePostPublishActions(
  postId: string | undefined,
  firstComment: string | undefined,
  account: SocialAccount,
  accessToken: string,
  dbPostId ?: string
) {
  if (firstComment && postId) {
    try {
      // ✅ IDEMPOTENT: Use FirstCommentService if available and dbPostId exists
      if (this.firstCommentService && dbPostId) {
        const postIdObj = { value: dbPostId };
        const domainAccount: DomainSocialAccount = {
          id: { value: account.id || '' },
          userId: { value: account.userId },
          platform: Platform.fromProvider(account.provider),
          platformAccountId: account.providerId,
          displayName: account.name,
          accessToken: accessToken,
          isActive: true,
        };
        await this.firstCommentService.postFirstComment(
          postIdObj,
          domainAccount,
          postId,
          firstComment,
          'bulk-publish'
        );
      } else if (this.adapterFactory) {
        // Fallback: Direct post (for bulk items without db tracking)
        const platform = Platform.fromProvider(account.provider);
        const adapter = this.adapterFactory.getAdapter(platform);

        if (adapter.postComment) {
          await adapter.postComment(postId, firstComment, accessToken);
          this.logger.info('First comment posted successfully (bulk)', {
            platform: account.provider,
            metadata: { postId },
          });
        }
      }
    } catch (commentError) {
      this.logger.warn('Failed to post first comment (non-blocking)', {
        metadata: {
          platform: account.provider,
          postId,
          error: (commentError as Error).message,
        },
      });
    }
  }
}

  public async executeBatch(
  taskDefs: {
    item: BulkItem;
    account: SocialAccount;
    config: PlatformSpecificConfig;
    type: 'post' | 'reel' | 'story';
    dbPostId: string;
  }[],
  onTaskComplete: (result: PublishTaskResult) => Promise<void>,
  onStatusChange ?: (itemId: string, accountId: string, status: string) => Promise<void>,
  requestId ?: string
): Promise < void> {
  const tasks: PublishTask[] = taskDefs.map((def) => {
    if (def.type === 'reel') {
      return this.createReelTask(def.item as BulkReel, def.account, def.config, '', def.dbPostId);
    }
    if (def.type === 'story') {
      const story = def.item as BulkStory;
      const media =
        def.config.media && def.config.media.length > 0 ? def.config.media[0] : story.media?.[0];
      if (!media) {
        throw new ValidationError(
          {
            requestId: requestId || '',
            businessId: def.dbPostId,
            platform: 'bulk',
            action: 'execute_batch',
            metadata: { itemType: 'story', hasConfigMedia: !!def.config.media?.length, hasStoryMedia: !!story.media?.length },
          },
          'Story media not found for task creation'
        );
      }
      return this.createStoryTask(story, media, def.account, def.config, '', def.dbPostId);
    }
    return this.createPostTask(def.item as BulkPost, def.account, def.config, '', def.dbPostId);
  });

  await this.executeTasks(tasks, onTaskComplete, onStatusChange);
}

  public async executeTasks(
  tasks: PublishTask[],
  onItemComplete ?: (result: PublishTaskResult) => Promise<void>,
  onStatusChange ?: (itemId: string, accountId: string, status: string) => Promise<void>
): Promise < void> {
  // Group tasks by account to prevent race conditions with same account across platforms
  const tasksByAccount = new Map<string, PublishTask[]>();
  for(const task of tasks) {
    if (!tasksByAccount.has(task.accountId)) {
      tasksByAccount.set(task.accountId, []);
    }
    tasksByAccount.get(task.accountId)!.push(task);
  }

    // Get adaptive concurrency limit with circuit breaker protection
    const maxConcurrency = this.getAdaptiveConcurrencyLimit();
  this.logger?.info(`Starting bulk publish with adaptive concurrency limit: ${maxConcurrency}`, {
    action: 'bulk_publish_start',
    metadata: {
      totalAccounts: tasksByAccount.size,
      maxConcurrency,
      circuitBreakerOpen: this.rateLimitCircuitBreaker.isOpen,
    },
  });

  const accountPromises: Promise<void> [] =[];

  for(const [accountId, accountTasks] of tasksByAccount) {
    // Check circuit breaker before starting new account
    if (this.rateLimitCircuitBreaker.isOpen) {
      this.logger?.warn(`Circuit breaker open, waiting before processing account ${accountId}`, {
        businessId: accountId,
        action: 'circuit_breaker_wait',
      });
      await this.waitForCircuitBreaker();
    }

    const accountPromise = this.executeAccountTasks(accountId, accountTasks, onItemComplete, onStatusChange);
    accountPromises.push(accountPromise);

    // If we've reached max concurrency, wait for one to complete before adding more
    if (accountPromises.length >= maxConcurrency) {
      try {
        await Promise.race(accountPromises);
        this.adjustConcurrencyOnSuccess();
      } catch (error) {
        this.adjustConcurrencyOnFailure(error as Error);
      }

      // Filter out completed promises to keep only pending ones
      const pendingPromises = accountPromises.filter(p => {
        return !(p as any).isFulfilled && !(p as any).isRejected;
      });
      accountPromises.splice(0, accountPromises.length, ...pendingPromises);
    }
  }

    // Wait for all remaining account executions to complete
    const results = await Promise.allSettled(accountPromises);

  // Log final statistics
  const fulfilled = results.filter(r => r.status === 'fulfilled').length;
  const rejected = results.filter(r => r.status === 'rejected').length;

  this.logger?.info(`Bulk publish completed`, {
    action: 'bulk_publish_completed',
    metadata: {
      totalAccounts: tasksByAccount.size,
      successful: fulfilled,
      failed: rejected,
      finalConcurrency: this.adaptiveConcurrency.currentLimit,
    },
  });
}

  /**
   * Execute all tasks for a single account (platforms run sequentially for safety)
   */
  private async executeAccountTasks(
  accountId: string,
  accountTasks: PublishTask[],
  onItemComplete ?: (result: PublishTaskResult) => Promise<void>,
  onStatusChange ?: (itemId: string, accountId: string, status: string) => Promise<void>
): Promise < void> {
  this.logger?.info(`Processing ${accountTasks.length} tasks for account ${accountId}`, {
    businessId: accountId,
    action: 'bulk_publish_account_start',
    metadata: { taskCount: accountTasks.length },
  });

  // Group account tasks by platform for sequential platform execution
  const tasksByPlatform = new Map<string, PublishTask[]>();
  for(const task of accountTasks) {
    if (!tasksByPlatform.has(task.platform)) {
      tasksByPlatform.set(task.platform, []);
    }
    tasksByPlatform.get(task.platform)!.push(task);
  }

    // Execute platforms sequentially for this account
    for(const [platform, platformTasks] of tasksByPlatform) {
    this.logger?.debug(`Executing ${platformTasks.length} ${platform} tasks for account ${accountId}`, {
      businessId: accountId,
      platform,
      action: 'bulk_publish_platform_start',
      metadata: { taskCount: platformTasks.length },
    });

    for (const task of platformTasks) {
      let success = false;
      let errorMsg: string | undefined;
      let platformId: string | undefined;

      try {
        const result = await task.execute(async (status) => {
          if (onStatusChange) {
            await onStatusChange(task.id, task.accountId, status);
          }
        });
        success = true;
        platformId = result.id;
      } catch (error) {
        success = false;
        errorMsg = (error as Error).message;

        if (this.errorHandler) {
          try {
            const recovery = await this.errorHandler.handlePublicationError(error as Error, {
              userId: '',
              accountId: task.accountId,
              platform: task.platform,
              postId: task.dbPostId,
              contentType: task.type || 'post',
            });
            errorMsg = recovery.message;
          } catch (recoveryError) {
            this.logger?.warn('Error handler failed during publication error recovery', {
              businessId: task.accountId,
              platform: task.platform,
              action: 'publication_error_recovery_failed',
              metadata: {
                taskId: task.id,
                errorMessage: (recoveryError as Error).message,
              },
            });
          }
        }
      }

      if (onItemComplete) {
        await onItemComplete({
          itemId: task.id,
          accountId: task.accountId,
          platformId,
          success,
          error: errorMsg,
        });
      }
    }
  }

    this.logger?.info(`Completed all tasks for account ${accountId}`, {
    businessId: accountId,
    action: 'bulk_publish_account_completed',
  });
}

  /**
   * Get adaptive concurrency limit based on recent performance
   */
  private getAdaptiveConcurrencyLimit(): number {
  const now = Date.now();

  // Reset circuit breaker after timeout
  if (this.rateLimitCircuitBreaker.isOpen &&
    now - this.rateLimitCircuitBreaker.lastFailureTime > 60000) { // 1 minute
    this.rateLimitCircuitBreaker.isOpen = false;
    this.rateLimitCircuitBreaker.failures = 0;
    this.logger?.info('Circuit breaker reset after timeout', {
      action: 'circuit_breaker_reset',
    });
  }

  return this.rateLimitCircuitBreaker.isOpen ? 1 : this.adaptiveConcurrency.currentLimit;
}

  /**
   * Wait for circuit breaker to close
   */
  private async waitForCircuitBreaker(): Promise < void> {
  const waitTime = Math.min(30000, Math.pow(2, this.rateLimitCircuitBreaker.failures) * 1000);
  this.logger?.info(`Waiting ${waitTime}ms for circuit breaker`, {
    action: 'circuit_breaker_wait',
    metadata: { waitTime, failures: this.rateLimitCircuitBreaker.failures },
  });
  await new Promise(resolve => setTimeout(resolve, waitTime));
}

  /**
   * Adjust concurrency when account execution succeeds
   */
  private adjustConcurrencyOnSuccess(): void {
  const now = Date.now();

  if(now - this.adaptiveConcurrency.lastAdjustment > this.adaptiveConcurrency.adjustmentCooldown) {
  this.rateLimitCircuitBreaker.consecutiveSuccesses++;

  // Increase concurrency if we've had consistent success
  if (this.rateLimitCircuitBreaker.consecutiveSuccesses >= 5 &&
    this.adaptiveConcurrency.currentLimit < this.adaptiveConcurrency.maxLimit) {
    this.adaptiveConcurrency.currentLimit++;
    this.adaptiveConcurrency.lastAdjustment = now;
    this.rateLimitCircuitBreaker.consecutiveSuccesses = 0;

    this.logger?.info(`Increased concurrency limit to ${this.adaptiveConcurrency.currentLimit}`, {
      action: 'concurrency_increased',
      metadata: { newLimit: this.adaptiveConcurrency.currentLimit },
    });
  }
}
  }

  /**
   * Adjust concurrency when account execution fails
   */
  private adjustConcurrencyOnFailure(error: Error): void {
  const now = Date.now();
  const errorMessage = error.message.toLowerCase();

  // Check if this is a rate limiting error
  const isRateLimit = errorMessage.includes('rate limit') ||
    errorMessage.includes('too many requests') ||
    errorMessage.includes('429') ||
    errorMessage.includes('throttled');

  if(isRateLimit) {
    this.rateLimitCircuitBreaker.failures++;
    this.rateLimitCircuitBreaker.lastFailureTime = now;
    this.rateLimitCircuitBreaker.consecutiveSuccesses = 0;

    // Open circuit breaker after 3 consecutive rate limit failures
    if (this.rateLimitCircuitBreaker.failures >= 3 && !this.rateLimitCircuitBreaker.isOpen) {
      this.rateLimitCircuitBreaker.isOpen = true;
      this.logger?.warn('Circuit breaker opened due to rate limiting', {
        action: 'circuit_breaker_opened',
        metadata: { failures: this.rateLimitCircuitBreaker.failures },
      });
    }

    // Decrease concurrency on rate limit
    if (this.adaptiveConcurrency.currentLimit > this.adaptiveConcurrency.minLimit) {
      this.adaptiveConcurrency.currentLimit--;
      this.adaptiveConcurrency.lastAdjustment = now;

      this.logger?.warn(`Decreased concurrency limit to ${this.adaptiveConcurrency.currentLimit} due to rate limiting`, {
        action: 'concurrency_decreased',
        metadata: {
          newLimit: this.adaptiveConcurrency.currentLimit,
          error: errorMessage.substring(0, 100),
        },
      });
    }
  }
}
}
