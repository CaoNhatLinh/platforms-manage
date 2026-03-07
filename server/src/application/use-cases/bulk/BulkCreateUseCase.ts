import { ScheduleGroup, GroupStatus } from '../../../domain/entities/ScheduleGroup';
import { IDistributedLock, LockResources } from '../../../domain/ports/IDistributedLock';

import { PlatformExecutionService } from '../../services/PlatformExecutionService';
import {
  BulkValidationService,
  PlatformSpecificConfig,
} from '../../services/bulk/BulkValidationService';
import { BulkMediaProcessor } from '../../services/bulk/BulkMediaProcessor';
import { BulkPublishExecutor, PublishTask } from '../../services/bulk/BulkPublishExecutor';
import { BulkProgressTracker } from '../../services/bulk/BulkProgressTracker';
import { BulkPersistenceService } from '../../services/bulk/BulkPersistenceService';
import { PLATFORM_ID_PREFIXES } from '../../../constants';
import {
  BulkContentRequest,
  BulkContentResult,
  BulkItemResult,
  BulkMediaItem,
} from '../../../domain/entities/BulkContent';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { RetryRequest } from '../../../domain/ports/IBulkContentPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IQueuePort } from '../../../domain/ports/IQueuePort';
import { IScheduleGroupRepository } from '../../../domain/ports/IScheduleGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { ITaskPort, TaskType, ItemType, PublicationTask } from '../../../domain/ports/ITaskPort';
import { BulkPipeline } from '../../services/bulk/pipeline/BulkPipeline';
import { BulkProcessingContext } from '../../services/bulk/pipeline/types';
import { AccountResolutionStep } from '../../services/bulk/steps/AccountResolutionStep';
import { ExpandScheduleStep } from '../../services/bulk/steps/ExpandScheduleStep';
import { MediaProcessingStep } from '../../services/bulk/steps/MediaProcessingStep';
import { PersistenceStep } from '../../services/bulk/steps/PersistenceStep';
import { PublishExecutionStep } from '../../services/bulk/steps/PublishExecutionStep';
import { TaskCreationStep } from '../../services/bulk/steps/TaskCreationStep';
import { ValidationStep } from '../../services/bulk/steps/ValidationStep';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

/**
 * Use case xử lý tạo nội dung bulk (posts, reels, stories) trên nhiều nền tảng.
 *
 * REFACTORED: Now delegates to specialized services:
 * - BulkValidationService: Validates requests and resolves account configs
 * - BulkMediaProcessor: Handles media processing, editing and uploading
 * - BulkPublishExecutor: Executes platform-specific publish tasks
 * - BulkProgressTracker: Tracks progress and updates Task entity
 * - BulkPersistenceService: Handles local persistence (Drafts, Schedule)
 */

// ═══════════════════════════════════════════════════════════════════════
// SAGA CONFIGURATION & METRICS
// ═══════════════════════════════════════════════════════════════════════
const SAGA_CONFIG = {
  LOCK_TTL_MS: 5 * 60 * 1000, // 5 minutes lock TTL
  COMPENSATION_TIMEOUT_MS: 30 * 1000, // 30 seconds timeout for compensation
  LOCK_WAIT_TIMEOUT_MS: 10 * 1000, // 10 seconds to wait for lock
} as const;

/** Track saga compensation metrics for monitoring */
interface SagaMetrics {
  totalCompensations: number;
  successfulCompensations: number;
  failedCompensations: number;
  timeoutCompensations: number;
  averageCompensationTimeMs: number;
}

export class BulkCreateUseCase {
  private readonly taskUpdateChains: Map<string, Promise<any>> = new Map();

  constructor(
    private readonly validationService: BulkValidationService,
    private readonly mediaProcessor: BulkMediaProcessor,
    private readonly publishExecutor: BulkPublishExecutor,
    private readonly progressTracker: BulkProgressTracker,
    private readonly persistenceService: BulkPersistenceService,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly logger: ILogger,
    private readonly cache: ICachePort,
    private readonly platformExecutionService: PlatformExecutionService,
    private readonly scheduleGroupRepository: IScheduleGroupRepository,
    private readonly taskPort?: ITaskPort,
    private readonly queuePort?: IQueuePort,
    private readonly distributedLock?: IDistributedLock
  ) {
    if (this.queuePort) {
      this.registerWorker();
    }

    // RECOVERY: Clean up tasks that were stuck in PROCESSING when server crashed/restarted
    this.recoverGhostTasks().catch((err) => {
      this.logger.error('Ghost task recovery failed', { metadata: { error: err.message } });
    });
  }

  /**
   * Finds tasks stuck in PENDING or PROCESSING and marks them as FAILED.
   * Use case: Server crash or restart during long-running bulk operations.
   */
  private async recoverGhostTasks(): Promise<void> {
    if (!this.taskPort) {
      return;
    }

    try {
      // Wait a few seconds to ensure other services are ready if needed
      // But for now immediate is fine.
      const stuckTasks = await this.taskPort.findStuckTasks();
      if (stuckTasks.length === 0) {
        return;
      }

      this.logger.warn(`Server restart detected. Recovering ${stuckTasks.length} stuck tasks.`, {
        action: 'GHOST_TASK_RECOVERY',
        metadata: { count: stuckTasks.length },
      });

      for (const task of stuckTasks) {
        // If using a persistent queue (Redis), BullMQ would handle retries.
        // But in local background mode or if the queue is empty on restart, these are zombies.
        await this.taskPort.update(task.id, {
          status: 'FAILED' as any,
          error:
            'Process interrupted due to server restart. Please try again or edit the post.',
          updatedAt: new Date(),
        });
      }
    } catch (error) {
      // Silent fail to not block startup
    }
  }

  private registerWorker(): void {
    this.queuePort!.process<{ taskId: string; request: BulkContentRequest }>(
      'BULK_PUBLICATION',
      async (jobData) => {
        await this.runBackgroundTask(jobData.taskId, jobData.request);
      },
      3 // CONCURRENCY: Chỉ cho phép tối đa 3 tác vụ xử lý đồng thời để bảo vệ CPU
    );
  }

  public async enqueueBulk(request: BulkContentRequest, requestId: string): Promise<string> {
    if (!this.taskPort) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: 'Task tracking not available',
        context: {
          requestId,
          businessId: request.userId,
          platform: 'system',
          action: 'enqueue_bulk',
          metadata: { hasTaskPort: !!this.taskPort },
        },
        isRecoverable: false,
      });
    }
    let totalItems = 0;
    request.posts?.forEach((p) => {
      const accountCount = p.accountIds?.length || p.platforms?.length || 0;
      const timeMultiplier =
        p.scheduleTimes && p.scheduleTimes.length > 0 ? p.scheduleTimes.length : 1;
      totalItems += accountCount * timeMultiplier;
    });
    request.reels?.forEach((r) => {
      const accountCount = r.accountIds?.length || r.platforms?.length || 0;
      const timeMultiplier =
        r.scheduleTimes && r.scheduleTimes.length > 0 ? r.scheduleTimes.length : 1;
      totalItems += accountCount * timeMultiplier;
    });
    request.stories?.forEach((s) => {
      const accountCount = s.accountIds?.length || s.platforms?.length || 0;
      const timeMultiplier =
        s.scheduleTimes && s.scheduleTimes.length > 0 ? s.scheduleTimes.length : 1;
      totalItems += accountCount * timeMultiplier;
    });

    // Fallback for safety
    if (totalItems === 0) {
      totalItems =
        (request.posts?.length || 0) +
        (request.reels?.length || 0) +
        (request.stories?.length || 0);
    }

    // Determine primary item type for the task
    let itemType = ItemType.FEED;
    if (request.reels?.length && !request.posts?.length && !request.stories?.length) {
      itemType = ItemType.REEL;
    } else if (request.stories?.length && !request.posts?.length && !request.reels?.length) {
      itemType = ItemType.STORIES;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // LEAN PAYLOAD: Only store essential data for retry/re-edit
    // Full media data is stored in Post entity, not duplicated in Task
    // ═══════════════════════════════════════════════════════════════════════
    const leanPayload = this.createLeanTaskPayload(request);

    const task = await this.taskPort.create(
      request.userId,
      totalItems,
      TaskType.CREATE,
      itemType,
      leanPayload
    );
    if (this.queuePort) {
      try {
        await this.queuePort.add('BULK_PUBLICATION', 'publish', {
          taskId: task.id,
          request,
        });
        return task.id; // Success queueing
      } catch (err) {
        this.logger.warn(
          'Failed to add to Redis queue, falling back to local background execution',
          {
            metadata: { taskId: task.id, error: (err as Error).message },
          }
        );
        // Fallthrough to local execution
      }
    }

    // Fallback for dev/local without Redis or if Redis is down
    this.runBackgroundTask(task.id, request).catch((err) => {
      this.logger.error('Background bulk task failed (local execution)', {
        metadata: { taskId: task.id, error: err.message },
      });
    });

    return task.id;
  }

  // Kept for compatibility if used by other internal logic, though Tracker handles most updates
  private async safeTaskUpdate(taskId: string, data: any) {
    if (!this.taskPort) {
      return;
    }
    const previous = this.taskUpdateChains.get(taskId) || Promise.resolve();
    const next = previous
      .then(() => this.taskPort!.update(taskId, data))
      .catch((err: any) => {
        this.logger.warn('Safe task update failed', { metadata: { taskId, error: err.message } });
      });
    this.taskUpdateChains.set(taskId, next);
    return next;
  }

  public async getHistory(userId: string): Promise<PublicationTask[]> {
    if (!this.taskPort) {
      return [];
    }
    return this.taskPort.listByUser(userId);
  }

  public async deleteTask(taskId: string): Promise<void> {
    if (!this.taskPort) {
      return;
    }
    await this.taskPort.delete(taskId);
  }

  public async clearHistory(userId: string): Promise<void> {
    if (!this.taskPort) {
      return;
    }
    await this.taskPort.clearByUser(userId);
  }

  /**
   * Retry failed platforms for a previously created post.
   * Returns a taskId for real-time tracking.
   */
  public async retryFailed(request: RetryRequest, requestId: string): Promise<string> {
    const { postId, failedAccountIds, type, userId } = request;

    // 🔒 CONCURRENT RETRY PROTECTION: Acquire per-post lock to prevent race conditions
    const lockKey = `retry:${postId}`;
    const lock = await this.distributedLock?.tryAcquire(lockKey, 60000); // 60 second lock
    if (!lock) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'retry_failed',
          metadata: { postId, lockKey },
        },
        `Retry already in progress for post ${postId}. Please wait and try again.`
      );
    }

    try {
      const originalPost = await this.persistenceService.getPostById(postId);
      if (!originalPost) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Post not found: ${postId}`,
          context: {
            requestId,
            businessId: userId,
            platform: 'system',
            action: 'retry_failed',
            metadata: { postId },
          },
          isRecoverable: false,
        });
      }

      // 2. Lấy thông tin các account cần retry
      const userAccounts = await this.accountRepo.findByUserId(userId);
      const retryAccounts = userAccounts.filter((acc) => failedAccountIds.includes(acc.id!));

      if (retryAccounts.length === 0) {
        throw new ValidationError(
          {
            requestId,
            businessId: userId,
            platform: 'system',
            action: 'retry_failed',
            metadata: { postId, failedAccountIds, availableAccounts: userAccounts.map(a => a.id) },
          },
          'No valid accounts found for retry'
        );
      }

      // 3. Construct synthetic BulkRequest for the retry
      const itemType =
        type === 'reel' ? ItemType.REEL : type === 'story' ? ItemType.STORIES : ItemType.FEED;

      const retryRequest: BulkContentRequest = {
        userId,
        posts: [
          {
            clientId: `retry-${postId}-${Date.now()}`,
            title: '',
            content: originalPost.content?.text || '',
            media: originalPost.media.map((m: any) => ({
              url: m.url,
              type: m.type,
              mimeType: m.mimeType,
              editData: m.metadata?.editData, // Preserve editData for retry
            })),
            platforms: [],
            accountIds: retryAccounts.map((acc) => acc.id!),
            // Preserve platform overrides from original payload for re-apply (convert string dates to Date objects)
            platformOverrides: originalPost.originalPayload?.platformOverrides?.map((po: any) => ({
              ...po,
              scheduledTime: po.scheduledTime ? new Date(po.scheduledTime) : undefined,
            })),
            firstComment: originalPost.firstComment,
          },
        ],
      };

      // 4. Tạo Task mới để tracking
      let taskId: string | undefined;

      if (this.taskPort) {
        // Use lean payload for retry task as well
        const leanPayload = this.createLeanTaskPayload(retryRequest);
        const task = await this.taskPort.create(
          userId,
          retryAccounts.length, // Total items = failed accounts count
          TaskType.CREATE, // Retry is treated as a new creation task
          itemType,
          leanPayload // Pass lean payload instead of full request
        );
        taskId = task.id;
      }

      // 5. Chạy processBulk với taskId để tracking
      // Không await - chạy async và trả taskId ngay
      this.processBulk(retryRequest, taskId).catch((err) => {
        this.logger.error('Retry failed', {
          metadata: { postId, error: err.message },
        });
        if (taskId) {
          this.progressTracker.markAsFailed(taskId, err.message);
        }
      });

      return taskId || `sync-retry-${Date.now()}`;
    } finally {
      // 🔒 RELEASE LOCK: Always release the retry lock
      if (lock) {
        await lock.release();
      }
    }
  }

  private async runBackgroundTask(taskId: string, request: BulkContentRequest): Promise<void> {
    let lockHandle = null;

    if (this.distributedLock) {
      lockHandle = await this.distributedLock.acquire(LockResources.bulkSaga(taskId), {
        ttlMs: SAGA_CONFIG.LOCK_TTL_MS,
        waitTimeoutMs: SAGA_CONFIG.LOCK_WAIT_TIMEOUT_MS,
        owner: `bulk-saga-${taskId}`,
      });

      if (!lockHandle) {
        this.logger.warn('Failed to acquire saga lock - task may already be running', {
          action: 'SAGA_LOCK_FAILED',
          metadata: { taskId },
        });
        await this.progressTracker.markAsFailed(taskId, 'Task already in progress');
        return;
      }
    }

    try {
      await this.progressTracker.markAsProcessing(taskId);

      const result = await this.processBulk(request, taskId);

      this.logger.info(`Bulk job completed for ${taskId}`, {
        metadata: {
          successCount: result.successCount,
          failureCount: result.failureCount,
          totalItems: result.details.length
        }
      });

      await this.progressTracker.markAsFinal(
        taskId,
        result.details,
        result.successCount,
        result.failureCount
      );
      setTimeout(() => this.taskUpdateChains.delete(taskId), 60000);
    } catch (error: any) {
      this.logger.error('Bulk job failed', { metadata: { taskId, error: error.message } });
      await this.progressTracker.markAsFailed(taskId, error.message);
      setTimeout(() => this.taskUpdateChains.delete(taskId), 60000);
    } finally {
      if (lockHandle) {
        await lockHandle.release();
      }
    }
  }

  /**
   * PROCESS BULK REQUEST (PIPELINE PATTERN)
   */
  public async processBulk(
    request: BulkContentRequest,
    taskId?: string
  ): Promise<BulkContentResult> {
    const result: BulkContentResult = {
      successCount: 0,
      failureCount: 0,
      details: [],
    };

    const context: BulkProcessingContext = {
      request,
      taskId,
      userId: request.userId,
      result,
      mediaProcessedCount: 0,
      publishCompletedCount: 0,
      expandedPosts: [],
      expandedReels: [],
      expandedStories: [],
      accountConfigs: new Map(),
      itemStates: new Map(),
      compensationStack: [],
      tasks: [],
      accountPostIds: new Map(),
    };

    const pipeline = new BulkPipeline(this.logger, this.progressTracker);
    pipeline.setCompensationDependencies(
      this.persistenceService.getPostRepository(),
      this.scheduleGroupRepository
    );
    pipeline
      .addStep(new ValidationStep(this.validationService))
      .addStep(new ExpandScheduleStep(this.logger))
      .addStep(new AccountResolutionStep(this.validationService, this.logger))
      .addStep(new MediaProcessingStep(this.mediaProcessor, this.progressTracker, this.logger))
      .addStep(new PersistenceStep(this.persistenceService, this.progressTracker, this.logger))
      .addStep(new TaskCreationStep(this.publishExecutor, this.logger))
      .addStep(new PublishExecutionStep(this.publishExecutor, this.progressTracker));

    try {
      await pipeline.execute(context);
    } catch (error) {
      this.logger.error('Bulk pipeline execution failed', {
        metadata: { taskId, error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }

    return context.result;
  }

  /**
   * Create a lean version of BulkContentRequest for Task storage
   *
   * DESIGN: Only store what's needed for re-edit on client side:
   * - clientId: For correlation
   * - accountIds: Initial intent (which accounts were selected)
   * - type indicators: isReel, isStory
   * - platformOverrides: Per-platform customizations (essential for re-edit)
   * - scheduleTimes: For recreating multi-schedule groups
   * - platformOptions: TikTok/Instagram specific settings
   *
   * REMOVED (duplicated in Post entity):
   * - Full content (in Post.content)
   * - Full media[] (in Post.media)
   * - Full title (derived from Post or platformOverrides)
   */
  private createLeanTaskPayload(request: BulkContentRequest): any {
    const leanPosts = request.posts?.map((p) => ({
      clientId: p.clientId,
      accountIds: p.accountIds,
      platforms: p.platforms,
      scheduledTime: p.scheduledTime,
      scheduleTimes: p.scheduleTimes,
      isDraft: p.isDraft,
      platformOptions: p.platformOptions,
      platformOverrides: p.platformOverrides?.map((po) => ({
        platform: po.platform,
        scheduledTime: po.scheduledTime,
        isDraft: po.isDraft,
        editData: po.editData,
        options: po.options,
        firstComment: po.firstComment,
      })),
      firstComment: p.firstComment,
      _mediaCount: p.media?.length || 0,
      _hasVideo: p.media?.some((m) => m.type === 'video'),
    }));

    const leanReels = request.reels?.map((r) => ({
      clientId: r.clientId,
      accountIds: r.accountIds,
      platforms: r.platforms,
      scheduledTime: r.scheduledTime,
      scheduleTimes: r.scheduleTimes,
      isDraft: r.isDraft,
      platformOptions: r.platformOptions,
      platformOverrides: r.platformOverrides?.map((po) => ({
        platform: po.platform,
        scheduledTime: po.scheduledTime,
        editData: po.editData,
        options: po.options,
        firstComment: po.firstComment,
      })),
      firstComment: r.firstComment,
    }));

    const leanStories = request.stories?.map((s) => ({
      clientId: s.clientId,
      accountIds: s.accountIds,
      platforms: s.platforms,
      scheduledTime: s.scheduledTime,
      scheduleTimes: s.scheduleTimes,
      isDraft: s.isDraft,
      platformOptions: s.platformOptions,
      platformOverrides: s.platformOverrides?.map((po) => ({
        platform: po.platform,
        editData: po.editData,
        options: po.options,
      })),
      _mediaCount: s.media?.length || 0,
    }));

    const globalMedia = Array.isArray(request.posts?.[0]?.media)
      ? request.posts?.[0]?.media
      : request.reels?.[0]?.media
        ? [request.reels[0].media]
        : request.stories?.[0]?.media || [];

    return {
      userId: request.userId,
      scheduledTime: request.scheduledTime,
      posts: leanPosts?.length ? leanPosts : undefined,
      reels: leanReels?.length ? leanReels : undefined,
      stories: leanStories?.length ? leanStories : undefined,
      media: globalMedia.map((m: any) => ({
        url: m.url || '',
        type: m.type === 'video' || request.reels?.length ? 'video' : 'image',
        thumbnail: m.thumbnail,
      })),
      _isLean: true,
      _createdAt: new Date().toISOString(),
    };
  }
}
