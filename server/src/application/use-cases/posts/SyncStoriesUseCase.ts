import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';
import { toPlatformName } from '../../../types/platform.types';

export interface SyncStoriesResult {
  totalStories: number;
  activeStories: number;
  expiredStories: number;
  deletedStories: number;
  updatedPosts: string[];
}

/**
 * Sync stories from platform API with local DB
 * - Fetch all active stories from FB/IG API
 * - Compare with local DB stories
 * - Mark missing stories as expired/deleted
 */
export class SyncStoriesUseCase {
  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  public async execute(userId: string): Promise<SyncStoriesResult> {
    // 1. Get all user's social accounts
    const accounts = await this.accountRepository.findByUserId(userId);

    if (accounts.length === 0) {
      return {
        totalStories: 0,
        activeStories: 0,
        expiredStories: 0,
        deletedStories: 0,
        updatedPosts: [],
      };
    }

    // 2. Get all local stories from DB (published only)
    const allPosts = await this.postRepository.findByUserId({ value: userId });
    const localStories = allPosts.filter(
      (p) => p.originalPayload?.type === 'story' && p.status === 'published'
    );

    this.logger.info('Syncing stories from platform', {
      businessId: userId,
      metadata: {
        totalLocalStories: localStories.length,
        accounts: accounts.length,
      },
    });

    // 3. Fetch active stories from each platform
    const platformStoriesMap = new Map<string, Set<string>>(); // AccountId -> Set<platformStoryId>

    for (const account of accounts) {
      try {
        const platformName = toPlatformName(account.provider);

        // Only sync stories for FB/IG (platforms that support stories)
        if (platformName !== 'facebook' && platformName !== 'instagram') {
          continue;
        }

        const platform = Platform.fromString(platformName);
        const adapter = this.adapterFactory.getAdapter(platform);

        // Check if adapter supports getStories
        if (!adapter.getStories) {
          continue;
        }

        // Fetch stories from platform
        const stories = await adapter.getStories(account.providerId, account.accessToken);

        const storyIds = new Set(stories.map((s) => s.id));
        const accountId = account.id || account.providerId;
        platformStoriesMap.set(accountId, storyIds);

        this.logger.info('Fetched platform stories', {
          businessId: userId,
          platform: platformName,
          metadata: {
            accountId: account.id,
            storiesCount: stories.length,
          },
        });
      } catch (error) {
        this.logger.error(
          'Failed to fetch stories from platform',
          {
            businessId: userId,
            metadata: {
              accountId: account.id,
              error: (error as Error).message,
            },
          },
          error as Error
        );
        // Continue with other accounts
      }
    }

    // 4. Compare local stories with platform stories
    let expiredCount = 0;
    let deletedCount = 0;
    const updatedPosts: string[] = [];

    for (const localStory of localStories) {
      // Get account ID from targetAccounts
      const accountId = localStory.targetAccounts[0]?.value;
      if (!accountId) {
        continue;
      }

      // Get platform story ID
      const platformStoryId = localStory.platformIds?.get(accountId);
      if (!platformStoryId) {
        continue;
      }

      // Check if story still exists on platform
      const platformStories = platformStoriesMap.get(accountId);

      if (!platformStories) {
        // Platform fetch failed, skip this story
        continue;
      }

      const stillExists = platformStories.has(platformStoryId);

      if (!stillExists) {
        // Story doesn't exist on platform anymore
        // Check if it's expired (>24h) or manually deleted
        const createdAt = localStory.createdAt;
        const now = new Date();
        const hoursSinceCreation = createdAt
          ? (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60)
          : 999;

        if (hoursSinceCreation >= 24) {
          // Mark as expired
          await this.postRepository.updateStatus(
            localStory.id,
            'failed' as any // Use 'failed' to indicate expired/deleted
          );
          expiredCount++;
          updatedPosts.push(localStory.id.value);

          this.logger.info('Marked story as expired', {
            businessId: userId,
            metadata: {
              postId: localStory.id.value,
              hoursSinceCreation,
            },
          });
        } else {
          // Manually deleted before 24h
          await this.postRepository.updateStatus(localStory.id, 'failed' as any);
          deletedCount++;
          updatedPosts.push(localStory.id.value);

          this.logger.info('Marked story as deleted', {
            businessId: userId,
            metadata: {
              postId: localStory.id.value,
              hoursSinceCreation,
            },
          });
        }
      }
    }

    const result: SyncStoriesResult = {
      totalStories: localStories.length,
      activeStories: localStories.length - expiredCount - deletedCount,
      expiredStories: expiredCount,
      deletedStories: deletedCount,
      updatedPosts,
    };

    this.logger.info('Stories sync completed', {
      businessId: userId,
      metadata: result as unknown as Record<string, unknown>,
    });

    return result;
  }
}
