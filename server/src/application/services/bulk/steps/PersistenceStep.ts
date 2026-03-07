import {
  BulkContentResult,
  BulkItem,
  BulkPost,
  BulkReel,
  BulkStory,
} from '../../../../domain/entities/BulkContent';
import { ILogger } from '../../../../domain/ports/ILogger';
import { SocialAccount } from '../../../../types';
import { BulkPersistenceService } from '../BulkPersistenceService';
import { BulkProgressTracker } from '../BulkProgressTracker';
import { PlatformSpecificConfig } from '../BulkValidationService';
import { IBulkProcessingStep, BulkProcessingContext, CompensationStep } from '../pipeline/types';
import { BulkContentUtils } from '../utils/BulkContentUtils';

export class PersistenceStep implements IBulkProcessingStep {
  readonly name = 'PersistenceStep';

  constructor(
    private readonly persistenceService: BulkPersistenceService,
    private readonly progressTracker: BulkProgressTracker,
    private readonly logger: ILogger
  ) {}

  async execute(context: BulkProcessingContext): Promise<void> {
    const { expandedPosts, expandedReels, expandedStories } = context;

    context.accountPostIds = new Map();

    // 1. Initialize result details with all target accounts as 'pending'
    this.initializeResultDetails(context);

    // 2. Process all item types in parallel
    const persistencePromises = [
      this.processPostItems(context, expandedPosts),
      this.processReelItems(context, expandedReels),
      this.processStoryItems(context, expandedStories),
    ];

    await Promise.all(persistencePromises);

    // Update progress after successful persistence
    if (context.taskId) {
      const totalScheduled = context.result.details.length;
      await this.progressTracker.updateProgressMessage(
        context.taskId,
        `Successfully scheduled ${totalScheduled} posts for publishing`
      );

      // Update progress to reflect persistence completion
      // Since all items are now scheduled (persisted), update progress accordingly
      await this.progressTracker.updatePipelineProgress(
        context.taskId,
        totalScheduled
      );
    }
  }

  private initializeResultDetails(context: BulkProcessingContext): void {
    const allItems = [
      ...context.expandedPosts.map((i) => ({ item: i, type: 'post' })),
      ...context.expandedReels.map((i) => ({ item: i, type: 'reel' })),
      ...context.expandedStories.map((i) => ({ item: i, type: 'story' })),
    ];

    for (const { item } of allItems) {
      const configData = context.accountConfigs.get(item.clientId);
      if (!configData) {
        continue;
      }

      for (const [account] of configData.configs.entries()) {
        const platform = BulkContentUtils.getPlatformFromAccount(account);
        context.result.details.push({
          itemId: item.clientId,
          platform,
          accountId: account.id!,
          accountName: account.name,
          success: false,
          status: 'pending',
          timestamp: new Date(),
        });
      }
    }
  }

  private async processPostItems(context: BulkProcessingContext, items: BulkPost[]): Promise<void> {
    const persistencePromises = items
      .filter((item) => context.accountConfigs.has(item.clientId))
      .map((item) => {
        const configData = context.accountConfigs.get(item.clientId)!;
        return this.persistItemAcrossStrategies(context, item, 'post', configData);
      });

    await Promise.all(persistencePromises);
  }

  private async processReelItems(context: BulkProcessingContext, items: BulkReel[]): Promise<void> {
    const persistencePromises = items
      .filter((item) => context.accountConfigs.has(item.clientId))
      .map((item) => {
        const configData = context.accountConfigs.get(item.clientId)!;
        return this.persistItemAcrossStrategies(context, item, 'reel', configData);
      });

    await Promise.all(persistencePromises);
  }

  private async processStoryItems(
    context: BulkProcessingContext,
    items: BulkStory[]
  ): Promise<void> {
    const persistencePromises = items
      .filter((item) => context.accountConfigs.has(item.clientId))
      .map((item) => {
        const configData = context.accountConfigs.get(item.clientId)!;
        return this.persistItemAcrossStrategies(context, item, 'story', configData);
      });

    await Promise.all(persistencePromises);
  }

  private async persistItemAcrossStrategies(
    context: BulkProcessingContext,
    item: BulkItem,
    type: 'post' | 'reel' | 'story',
    configData: {
      immediate: Map<SocialAccount, PlatformSpecificConfig>;
      draft: Map<SocialAccount, PlatformSpecificConfig>;
      scheduled: Map<SocialAccount, PlatformSpecificConfig>;
    }
  ): Promise<void> {
    const { immediate, draft, scheduled } = configData;

    // IMMEDIATE
    for (const [account, config] of immediate.entries()) {
      await this.handleImmediate(context, item, type, account, config);
    }

    // DRAFT
    if (draft.size > 0) {
      await this.handleDraft(context, item, type, draft);
    }

    // SCHEDULED
    if (scheduled.size > 0) {
      await this.handleScheduled(context, item, type, scheduled);
    }
  }

  private async handleImmediate(
    context: BulkProcessingContext,
    item: BulkItem,
    type: 'post' | 'reel' | 'story',
    account: SocialAccount,
    config: PlatformSpecificConfig
  ): Promise<void> {
    try {
      const progressCallback = this.createProgressCallback(context, item.clientId, account.id!);
      const savedPost = await this.persistenceService.createLocalPost(
        context.userId,
        item,
        type,
        new Map([[account, config]]),
        false,
        progressCallback
      );
      const dbPostId = savedPost.id.value;
      context.itemStates.get(item.clientId)?.createdPostIds.push(dbPostId);
      this.pushCompensation(context.compensationStack, 'DELETE_POST', dbPostId, item.clientId);

      this.registerDbId(context, item.clientId, account.id!, dbPostId);
    } catch (e) {
      this.updateResultStatus(
        context.result,
        item.clientId,
        account.id!,
        false,
        'failed',
        (e as Error).message
      );
    }
  }

  private async handleDraft(
    context: BulkProcessingContext,
    item: BulkItem,
    type: 'post' | 'reel' | 'story',
    draft: Map<SocialAccount, PlatformSpecificConfig>
  ): Promise<void> {
    const itemState = context.itemStates.get(item.clientId)!;
    try {
      const hasLocalFiles = this.checkLocalFiles(item, type);
      // For drafts, we can use a simple progress callback
      const progressCallback = hasLocalFiles
        ? this.createProgressCallback(context, item.clientId, Array.from(draft.keys())[0].id!)
        : undefined;
      const draftPost = await this.persistenceService.createLocalPost(
        context.userId,
        item,
        type,
        draft,
        hasLocalFiles,
        progressCallback
      );
      const id = draftPost.id.value;
      itemState.createdPostIds.push(id);
      this.pushCompensation(context.compensationStack, 'DELETE_POST', id, item.clientId);

      for (const account of draft.keys()) {
        context.result.successCount++;
        this.updateResultStatus(context.result, item.clientId, account.id!, true, 'completed');
      }
    } catch (e) {
      const msg = (e as Error).message;
      for (const account of draft.keys()) {
        context.result.failureCount++;
        this.updateResultStatus(context.result, item.clientId, account.id!, false, 'failed', msg);
      }
      itemState.allAccountsSucceeded = false;
    }
  }

  private async handleScheduled(
    context: BulkProcessingContext,
    item: BulkItem,
    type: 'post' | 'reel' | 'story',
    scheduled: Map<SocialAccount, PlatformSpecificConfig>
  ): Promise<void> {
    const { userId, compensationStack, itemStates, result } = context;
    const itemState = itemStates.get(item.clientId)!;

    const scheduledByPlatform = new Map<string, Map<SocialAccount, PlatformSpecificConfig>>();
    for (const [account, config] of scheduled.entries()) {
      const platform = BulkContentUtils.getPlatformFromAccount(account);
      const map = scheduledByPlatform.get(platform) || new Map();
      map.set(account, config);
      scheduledByPlatform.set(platform, map);
    }

    for (const [platform, platformScheduled] of scheduledByPlatform.entries()) {
      try {
        await this.persistenceService.ensureScheduleGroupCreated(
          item,
          platform,
          platformScheduled,
          userId
        );

        const groupOptions = BulkContentUtils.getGroupOptions(item, platform);
        // For scheduled posts, media is processed immediately
        const progressCallback = this.createProgressCallback(
          context,
          item.clientId,
          Array.from(platformScheduled.keys())[0].id!
        );
        const scheduledPost = await this.persistenceService.createLocalPost(
          userId,
          item,
          type,
          platformScheduled,
          false,
          progressCallback,
          groupOptions
        );

        const id = scheduledPost.id.value;
        itemState.createdPostIds.push(id);
        if (groupOptions?.groupId) {
          itemState.createdGroupId = groupOptions.groupId;
        }
        this.pushCompensation(compensationStack, 'DELETE_POST', id, item.clientId);

        for (const account of platformScheduled.keys()) {
          result.successCount++;
          this.updateResultStatus(result, item.clientId, account.id!, true, 'scheduled');
        }
      } catch (e) {
        const msg = (e as Error).message;
        itemState.allAccountsSucceeded = false;
        for (const account of platformScheduled.keys()) {
          result.failureCount++;
          this.updateResultStatus(result, item.clientId, account.id!, false, 'failed', msg);
        }
      }
    }
  }

  private checkLocalFiles(item: BulkItem, type: string): boolean {
    if (type === 'reel') {
      return !!(item as BulkReel).media?.url_filePath;
    }
    return ((item as BulkPost | BulkStory).media || []).some((m) => !!m.url_filePath);
  }

  private registerDbId(
    context: BulkProcessingContext,
    itemId: string,
    accountId: string,
    dbId: string
  ): void {
    if (!context.accountPostIds) {
      context.accountPostIds = new Map();
    }
    if (!context.accountPostIds.has(itemId)) {
      context.accountPostIds.set(itemId, new Map());
    }
    context.accountPostIds.get(itemId)!.set(accountId, dbId);
  }

  private updateResultStatus(
    result: BulkContentResult,
    itemId: string,
    accountId: string,
    success: boolean,
    status: string,
    error?: string,
    message?: string
  ): void {
    const detail = result.details.find((d) => d.itemId === itemId && d.accountId === accountId);
    if (detail) {
      detail.success = success;
      detail.status = status;
      detail.error = error;
      detail.message = message;
      detail.timestamp = new Date();
    }
  }

  private createProgressCallback(
    context: BulkProcessingContext,
    itemId: string,
    accountId: string
  ): (current: number, total: number, message?: string) => Promise<void> {
    return async (current: number, total: number, message?: string) => {
      // Update result status with progress message
      this.updateResultStatus(
        context.result,
        itemId,
        accountId,
        false, // Not success yet
        `media_preparing:${current}/${total}`,
        undefined,
        message
      );
    };
  }

  private pushCompensation(
    stack: CompensationStep[],
    type: 'DELETE_POST' | 'DELETE_GROUP',
    id: string,
    itemId: string
  ): void {
    stack.push({ type, id, itemId, timestamp: new Date() });
  }
}
