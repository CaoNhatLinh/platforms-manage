import { BulkPost, BulkReel, BulkStory, BulkItem } from '../../../../domain/entities/BulkContent';
import { ILogger } from '../../../../domain/ports/ILogger';
import { BulkValidationService, PlatformSpecificConfig } from '../BulkValidationService';
import { IBulkProcessingStep, BulkProcessingContext, ItemExecutionState } from '../pipeline/types';
import { IdGenerator } from '../../../../domain/services/IdGenerator';
import { BulkContentUtils } from '../utils/BulkContentUtils';

export class AccountResolutionStep implements IBulkProcessingStep {
  readonly name = 'AccountResolutionStep';

  constructor(
    private readonly validationService: BulkValidationService,
    private readonly logger: ILogger
  ) { }

  async execute(context: BulkProcessingContext): Promise<void> {
    context.accountConfigs = new Map();
    context.itemStates = new Map();

    const allItems = [
      ...context.expandedPosts.map((i) => ({ item: i as BulkItem, type: 'post' as const })),
      ...context.expandedReels.map((i) => ({ item: i as BulkItem, type: 'reel' as const })),
      ...context.expandedStories.map((i) => ({ item: i as BulkItem, type: 'story' as const })),
    ];

    const resolutionPromises = allItems.map(async ({ item, type }) => {
      this.initializeItemState(context, item);

      const baseConfig = this.createBaseConfig(item, type, context.request.scheduledTime);

      const configs = await this.validationService.resolveAccountConfigs(
        context.userId,
        item.platforms,
        item,
        baseConfig
      );

      const resolutionLog = Array.from(configs.entries()).map(([acc, cfg]) => ({
        account: `${acc.name} (${acc.provider})`,
        contentSummary: cfg.content?.substring(0, 30) || 'no content',
        hasOverride: this.checkHasOverride(item, acc),
        mediaCount: cfg.media?.length || 0,
      }));

      this.logger.info(`[AccountResolutionStep] Resolved configs for item ${item.clientId}`, {
        metadata: { itemId: item.clientId, resolution: resolutionLog },
      });

      const { immediate, draft, scheduled } = this.validationService.categorizeAccounts(configs);

      const hasAnyPlatformEditData = Array.from(configs.values()).some(
        (config) => config.editData || (config.media && config.media.some((m) => m.editData))
      );

      const hasMedia = this.checkMediaPresence(item, type);

      const configData = {
        configs,
        immediate,
        draft,
        scheduled,
        hasMedia,
        hasAnyPlatformEditData,
      };

      if (scheduled.size > 0) {
        (item as any)._platformGroupIds = {};
        const platforms = new Set<string>();

        for (const account of scheduled.keys()) {
          const platform = BulkContentUtils.getPlatformFromAccount(account);
          platforms.add(platform);
        }

        for (const platform of platforms) {
          (item as any)._platformGroupIds[platform] = IdGenerator.generateGroupId();
        }
      }

      return { itemId: item.clientId, configData };
    });

    const results = await Promise.all(resolutionPromises);

    for (const { itemId, configData } of results) {
      context.accountConfigs.set(itemId, configData);
    }
  }

  private checkHasOverride(item: any, account: any): boolean {
    if (!item.platformOverrides) return false;
    return !!(this.validationService as any).findPlatformOverride(item, account);
  }

  private initializeItemState(context: BulkProcessingContext, item: BulkItem): void {
    const itemState: ItemExecutionState = {
      itemId: item.clientId,
      createdPostIds: [],
      hasStartedPublishing: false,
      allAccountsSucceeded: true,
    };
    context.itemStates.set(item.clientId, itemState);
  }

  private createBaseConfig(
    item: BulkItem,
    type: 'post' | 'reel' | 'story',
    globalScheduledTime?: Date
  ): PlatformSpecificConfig {
    let content = '';
    const itemContent = (item as any).content;

    if (type !== 'story' && itemContent) {
      if (typeof itemContent === 'object' && itemContent !== null) {
        content = itemContent.text || '';
      } else if (typeof itemContent === 'string') {
        content = itemContent;
      }
    }

    if (type === 'reel') {
      const reel = item as BulkReel;
      return {
        media: reel.media ? [reel.media] : [],
        title: reel.title || '',
        content,
        scheduledTime: reel.scheduledTime || globalScheduledTime,
        isDraft: reel.isDraft || false,
        options: reel.platformOptions,
        firstComment: reel.firstComment,
      };
    }

    const postOrStory = item as BulkPost | BulkStory;
    return {
      media: (postOrStory as any).media || [],
      title: (postOrStory as BulkPost).title || '',
      content,
      scheduledTime: postOrStory.scheduledTime || globalScheduledTime,
      isDraft: postOrStory.isDraft || false,
      requireApproval: (type === 'post' ? (item as BulkPost).requireApproval : undefined) || false,
      options: postOrStory.platformOptions,
      firstComment: (postOrStory as BulkPost).firstComment,
    };
  }

  private checkMediaPresence(item: BulkItem, type: 'post' | 'reel' | 'story'): boolean {
    if (type === 'reel') {
      const reel = item as BulkReel;
      return !!reel.media?.url || reel.media?.uploadIndex !== undefined;
    }
    const media = (item as BulkPost | BulkStory).media;
    return !!media && media.length > 0;
  }
}
