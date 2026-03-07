import {
  BulkContentRequest,
  PlatformOverride,
  MediaEditData,
} from '../../../domain/entities/BulkContent';
import { ValidationError } from '../../../domain/errors/DomainError';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { PlatformCapabilitiesFactory } from '../../../infrastructure/adapters/platforms/PlatformCapabilities';
import { SocialAccount } from '../../../types';
import { BusinessValidationService } from '../../../domain/services/BusinessValidationService';
import { PLATFORM_LIMITS } from '../../../constants/postValidation.constants';

export interface PlatformSpecificConfig {
  media: any[];
  title: string;
  content?: string;
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft: boolean;
  requireApproval?: boolean;
  editData?: MediaEditData;
  firstComment?: string;
  options?: any;
}

export class BulkValidationService {
  constructor(
    private readonly accountRepo: ISocialAccountRepository,
    private readonly logger: ILogger,
    private readonly businessValidator?: BusinessValidationService
  ) { }

  public async validateRequest(request: BulkContentRequest): Promise<void> {
    if (!request.userId) {
      throw new ValidationError(
        { requestId: '', businessId: 'system', platform: 'bulk', action: 'validate_request' },
        'User ID is required'
      );
    }

    const hasContent =
      (request.posts && request.posts.length > 0) ||
      (request.reels && request.reels.length > 0) ||
      (request.stories && request.stories.length > 0);

    if (!hasContent) {
      throw new ValidationError(
        { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
        'At least one of posts, reels, or stories must be provided'
      );
    }
    if (request.posts) {
      for (const post of request.posts) {
        if (!post.clientId) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            'Each post must have a clientId'
          );
        }
        if (!post.platforms && !post.accountIds) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Post ${post.clientId} must specify either platforms or accountIds`
          );
        }
      }
    }
    if (request.reels) {
      for (const reel of request.reels) {
        if (!reel.clientId) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            'Each reel must have a clientId'
          );
        }
        if (!reel.media) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Reel ${reel.clientId} must have media`
          );
        }
        if (!reel.media.url && reel.media.uploadIndex === undefined) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Reel ${reel.clientId} media must have either url or uploadIndex`
          );
        }
        if (!reel.platforms && !reel.accountIds) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Reel ${reel.clientId} must specify either platforms or accountIds`
          );
        }
      }
    }
    if (request.stories) {
      for (const story of request.stories) {
        if (!story.clientId) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            'Each story must have a clientId'
          );
        }
        if (!story.media || story.media.length === 0) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Story ${story.clientId} must have at least one media item`
          );
        }
        if (!story.platforms && !story.accountIds) {
          throw new ValidationError(
            { requestId: '', businessId: request.userId || 'system', platform: 'bulk', action: 'validate_request' },
            `Story ${story.clientId} must specify either platforms or accountIds`
          );
        }
      }
    }

    await this.validatePlatformMediaRequirements(request);
  }

  private async validatePlatformMediaRequirements(request: BulkContentRequest): Promise<void> {
    const allAccountIds = new Set<string>();
    const collectIds = (items: any[] | undefined) => {
      if (!items) return;
      for (const item of items) {
        if (item.accountIds) {
          item.accountIds.forEach((id: string) => allAccountIds.add(id));
        }
      }
    };
    collectIds(request.posts);
    collectIds(request.reels);
    collectIds(request.stories);

    if (allAccountIds.size === 0) return;

    const userAccounts = await this.accountRepo.findByUserId(request.userId);
    const accountProviderMap = new Map<string, string>();
    for (const acc of userAccounts) {
      if (acc.id) accountProviderMap.set(acc.id, acc.provider);
      if (acc.providerId) accountProviderMap.set(acc.providerId, acc.provider);
    }

    // Dynamically retrieve validation rules from the centralized configuration for platforms requiring media
    const getMediaRequirementRule = (platform: string): { required: boolean; message: string } | null => {
      const limits = (PLATFORM_LIMITS as Record<string, any>)[platform];
      if (limits && limits.post && typeof limits.post.mediaRequired === 'boolean') {
        return {
          required: limits.post.mediaRequired,
          message: `${platform.charAt(0).toUpperCase() + platform.slice(1)} requires at least 1 photo or video`
        };
      }
      return null;
    };

    if (request.posts) {
      for (const post of request.posts) {
        const ids = post.accountIds || [];

        const getMediaCountForPlatform = (providerCondition: (provider: string) => boolean): number => {
          const override = post.platformOverrides?.find((ov: any) =>
            ov.media && ov.media.length > 0 && providerCondition(ov.platform)
          );

          if (override && override.media) {
            return override.media.length;
          }

          return post.media?.length || 0;
        };

        const activePlatforms = new Set<string>();
        ids.forEach(id => {
          const provider = accountProviderMap.get(id);
          if (provider) {
            const basePlatform = provider.split('_')[0].toLowerCase();
            activePlatforms.add(basePlatform);
          }
        });
        activePlatforms.forEach(platform => {
          const rule = getMediaRequirementRule(platform);
          if (rule && rule.required) {
            const mediaCount = getMediaCountForPlatform(p => p.toLowerCase().includes(platform));
            if (mediaCount === 0) {
              throw new ValidationError(
                { requestId: '', businessId: request.userId, platform, action: 'validate_media_required' },
                `${rule.message}. Post "${post.clientId}" has no media.`
              );
            }
          }
        });
      }
    }
  }

  public async resolveAccountConfigs(
    userId: string,
    platforms: string[],
    item: any,
    baseConfig: PlatformSpecificConfig
  ): Promise<Map<SocialAccount, PlatformSpecificConfig>> {
    const configs = new Map<SocialAccount, PlatformSpecificConfig>();
    const userAccounts = await this.accountRepo.findByUserId(userId);

    let targetAccounts: SocialAccount[] = [];
    if (item.accountIds && Array.isArray(item.accountIds) && item.accountIds.length > 0) {
      targetAccounts = userAccounts.filter(
        (acc) => item.accountIds.includes(acc.id!) || item.accountIds.includes(acc.providerId)
      );
      this.logger.info(`Resolved ${targetAccounts.length} accounts from accountIds`, {
        metadata: { itemId: item.clientId, accountIds: item.accountIds },
      });
    } else {
      targetAccounts = userAccounts.filter((acc) =>
        platforms.some(
          (p) => acc.provider === p || acc.provider.startsWith(`${p}_`) || acc.id === p
        )
      );
      this.logger.info(`Resolved ${targetAccounts.length} accounts from platforms`, {
        metadata: { itemId: item.clientId, platforms },
      });
    }

    if (targetAccounts.length === 0) {
      this.logger.warn('No target accounts found for bulk item', {
        userId,
        metadata: {
          itemClientId: item.clientId,
          providedAccountIds: item.accountIds,
          providedPlatforms: platforms,
          userAccountCount: userAccounts.length,
        },
      });
    }

    for (const account of targetAccounts) {
      const config: PlatformSpecificConfig = { ...baseConfig };
      const override = this.findPlatformOverride(item, account);

      if (override) {
        this.logger.info(`Applying override for account ${account.name} (${account.provider})`, {
          metadata: { itemId: item.clientId, overridePlatform: override.platform },
        });

        if (override.media) {
          config.media = override.media;
        }
        if (override.title !== undefined) {
          config.title = override.title;
        }
        if (override.content !== undefined) {
          config.content = override.content;
        }
        if (override.scheduledTime !== undefined) {
          config.scheduledTime = override.scheduledTime;
        }
        if ((override as any).scheduleTimes !== undefined) {
          config.scheduleTimes = (override as any).scheduleTimes;
        }
        if (override.isDraft !== undefined) {
          config.isDraft = override.isDraft;
        }
        if (override.firstComment !== undefined) {
          config.firstComment = override.firstComment;
        }
        if (override.editData) {
          if (!override.media && config.media && config.media.length > 0) {
            config.media = config.media.map((m) => ({ ...m, editData: override.editData }));
            config.editData = undefined;
          } else {
            config.editData = override.editData;
          }
        }
        if (override.options) {
          config.options = override.options;
        }
      } else {
        this.logger.info(
          `No override found for account ${account.name} (${account.provider}), using generic config`,
          {
            metadata: { itemId: item.clientId },
          }
        );
      }

      configs.set(account, config);
    }

    return configs;
  }

  private findPlatformOverride(item: any, account: SocialAccount): PlatformOverride | undefined {
    if (!item.platformOverrides || !Array.isArray(item.platformOverrides)) {
      return undefined;
    }

    const provider = account.provider.toLowerCase();
    const accountId = account.id?.toLowerCase();
    const providerId = account.providerId?.toLowerCase();

    const idMatch = item.platformOverrides.find(
      (o: any) => o.accountId && o.accountId.toLowerCase() === accountId
    );
    if (idMatch) return idMatch;

    const providerIdMatch = item.platformOverrides.find(
      (o: any) => o.providerId && o.providerId.toLowerCase() === providerId
    );
    if (providerIdMatch) return providerIdMatch;

    const exactProviderMatch = item.platformOverrides.find(
      (o: PlatformOverride) => o.platform.toLowerCase() === provider
    );
    if (exactProviderMatch) return exactProviderMatch;

    const familyMatch = item.platformOverrides.find((o: PlatformOverride) => {
      const target = o.platform.toLowerCase();

      if (provider.includes(target) && target.length >= 4) {
        return true;
      }

      if (target === 'google' && provider.includes('youtube')) return true;

      return false;
    });

    return familyMatch;
  }

  public categorizeAccounts(accountConfigs: Map<SocialAccount, PlatformSpecificConfig>): {
    immediate: Map<SocialAccount, PlatformSpecificConfig>;
    draft: Map<SocialAccount, PlatformSpecificConfig>;
    scheduled: Map<SocialAccount, PlatformSpecificConfig>;
  } {
    const immediate = new Map<SocialAccount, PlatformSpecificConfig>();
    const draft = new Map<SocialAccount, PlatformSpecificConfig>();
    const scheduled = new Map<SocialAccount, PlatformSpecificConfig>();

    for (const [account, config] of accountConfigs.entries()) {
      if (config.isDraft) {
        draft.set(account, config);
      } else if (config.requireApproval) {
        scheduled.set(account, config);
      } else if (
        config.scheduledTime ||
        (config.scheduleTimes && config.scheduleTimes.length > 0)
      ) {
        let sTime = config.scheduledTime ? new Date(config.scheduledTime) : null;

        if (!sTime && config.scheduleTimes && config.scheduleTimes.length > 0) {
          sTime = new Date(config.scheduleTimes[0]);
        }

        const MIN_SCHEDULE_BUFFER_MS = 10 * 60 * 1000;
        const isTooSoon = sTime && sTime.getTime() - Date.now() < MIN_SCHEDULE_BUFFER_MS;

        if (isTooSoon) {
          this.logger.info(
            `Schedule time ${sTime?.toISOString()} is too soon, switching to immediate publish`,
            {
              metadata: { accountId: account.id, provider: account.provider },
            }
          );
          config.scheduledTime = undefined;
          immediate.set(account, config);
        } else {
          config.scheduledTime = sTime || undefined;
          scheduled.set(account, config);
        }
      } else {
        immediate.set(account, config);
      }
    }

    return { immediate, draft, scheduled };
  }

  public categorizeScheduledAccounts(
    scheduledAccounts: Map<SocialAccount, PlatformSpecificConfig>
  ): {
    native: Map<SocialAccount, PlatformSpecificConfig>;
    cron: Map<SocialAccount, PlatformSpecificConfig>;
  } {
    const native = new Map<SocialAccount, PlatformSpecificConfig>();
    const cron = new Map<SocialAccount, PlatformSpecificConfig>();

    for (const [account, config] of scheduledAccounts.entries()) {
      if (PlatformCapabilitiesFactory.supportsNativeScheduling(account.provider)) {
        native.set(account, config);
      } else {
        cron.set(account, config);
      }
    }

    return { native, cron };
  }

  public async validateBusinessRules(request: BulkContentRequest): Promise<void> {
    if (!this.businessValidator) {
      this.logger.warn('BusinessValidationService not available, skipping business validation', {});
      return;
    }

    try {
      const userAccounts = await this.accountRepo.findByUserId(request.userId);
      const accountPlatformMap = new Map<string, string>();
      for (const acc of userAccounts) {
        const platformName = PlatformCapabilitiesFactory.getPlatformName(acc.provider);
        if (acc.id) accountPlatformMap.set(acc.id, platformName);
        if (acc.providerId) accountPlatformMap.set(acc.providerId, platformName);
      }

      const validationItems = this.convertBulkRequestToValidationItems(request, accountPlatformMap);

      const result = await this.businessValidator.validateBulkOperation(
        request.userId,
        validationItems
      );

      if (result.warnings.length > 0) {
        this.logger.warn('Business validation warnings', {
          metadata: {
            requestId: request.userId,
            warnings: result.warnings,
            recommendations: result.recommendations
          }
        });
      }

      if (!result.isValid) {
        const errorMessages = result.errors.map(e => e.message).join('; ');
        throw new ValidationError(
          {
            requestId: request.userId,
            businessId: request.userId,
            platform: 'bulk',
            action: 'business_validation',
            metadata: {
              errorCount: result.errors.length,
              warningCount: result.warnings.length,
              errors: result.errors.map(e => ({ code: e.code, message: e.message }))
            }
          },
          `Business validation failed: ${errorMessages}`
        );
      }

    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error('Business validation error', {
        requestId: request.userId,
        businessId: request.userId,
        platform: 'bulk',
        action: 'business_validation'
      }, error instanceof Error ? error : undefined);
      throw new ValidationError(
        {
          requestId: request.userId,
          businessId: request.userId,
          platform: 'bulk',
          action: 'business_validation',
          metadata: { originalError: errorMessage }
        },
        `Business validation failed: ${errorMessage}`
      );
    }
  }

  private convertBulkRequestToValidationItems(
    request: BulkContentRequest,
    accountPlatformMap?: Map<string, string>
  ): Array<{
    id: string;
    platforms: string[];
    accountIds: string[];
    scheduledTime?: Date;
    content: {
      text?: string;
      mediaCount?: number;
      videoDuration?: number;
      formats?: string[];
    };
  }> {
    const items: Array<{
      id: string;
      platforms: string[];
      accountIds: string[];
      scheduledTime?: Date;
      content: {
        text?: string;
        mediaCount?: number;
        videoDuration?: number;
        formats?: string[];
      };
    }> = [];

    const resolvePlatforms = (explicitPlatforms: string[] | undefined, accountIds: string[] | undefined): string[] => {
      const platforms = [...(explicitPlatforms || [])];
      if (accountPlatformMap && accountIds) {
        for (const id of accountIds) {
          const platform = accountPlatformMap.get(id);
          if (platform && !platforms.includes(platform)) {
            platforms.push(platform);
          }
        }
      }
      return platforms;
    };

    if (request.posts) {
      for (const post of request.posts) {
        items.push({
          id: post.clientId,
          platforms: resolvePlatforms(post.platforms, post.accountIds),
          accountIds: post.accountIds || [],
          scheduledTime: post.scheduledTime,
          content: {
            text: post.content,
            mediaCount: post.media?.length || 0,
            formats: post.media?.map(m => m.type || 'unknown') || [],
          }
        });
      }
    }

    if (request.reels) {
      for (const reel of request.reels) {
        const text = typeof reel.content === 'string' ? reel.content : reel.content?.text;
        items.push({
          id: reel.clientId,
          platforms: resolvePlatforms(reel.platforms, reel.accountIds),
          accountIds: reel.accountIds || [],
          scheduledTime: reel.scheduledTime,
          content: {
            text,
            mediaCount: reel.media ? 1 : 0,
            formats: reel.media?.type ? [reel.media.type] : [],
          }
        });
      }
    }

    if (request.stories) {
      for (const story of request.stories) {
        items.push({
          id: story.clientId,
          platforms: resolvePlatforms(story.platforms, story.accountIds),
          accountIds: story.accountIds || [],
          scheduledTime: story.scheduledTime,
          content: {
            text: undefined,
            mediaCount: story.media?.length || 0,
            formats: story.media?.map(m => m.type || 'unknown') || [],
          }
        });
      }
    }

    return items;
  }
}
