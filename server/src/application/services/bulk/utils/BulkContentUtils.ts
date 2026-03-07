import {
  BulkItem,
  BulkContentRequest,
  PlatformOverride,
  BulkPost,
  BulkReel,
  BulkStory,
} from '@domain/entities/BulkContent';
import { SocialAccount } from '../../../../types';
import { IdGenerator } from '../../../../domain/services/IdGenerator';
import { PLATFORM_ID_PREFIXES, SUPPORTED_PLATFORMS, getPlatformIdFromProvider, PLATFORM_CONFIG } from '../../../../constants';

/**
 * Utility functions for Bulk Content Processing
 * Extracted from BulkCreateUseCase to promote reuse and testability.
 */
export class BulkContentUtils {
  // Global cache to prevent duplicate group ID generation across multiple expandScheduleTimes calls
  private static readonly groupIdCache = new Map<string, string>();
  /**
   * Expands items with multiple schedule times into multiple individual items.
   * For posts: Standard expansion (1 post per account × time)
   * For reels/stories: Consolidated group expansion (optimized groups per platform + times)
   *
   * @param items Original list of bulk items
   * @returns Expanded list of items
   */
  public static expandScheduleTimes<T extends BulkItem>(items: T[]): T[] {
    if (!items || items.length === 0) {
      return [];
    }

    const result: T[] = [];

    for (const item of items) {
      // Check if this is a reels/stories item (has media array with multiple items)
      const isReelsOrStories = this.isReelsOrStoriesItem(item);

      if (isReelsOrStories) {
        // 🎬 REELS/STORIES: Use consolidated group expansion
        const consolidatedItems = this.expandReelsStoriesWithConsolidatedGroups(item as any);
        result.push(...consolidatedItems);
      } else {
        // 📝 POSTS: Use standard expansion (unchanged)
        const expandedItems = this.expandPostsStandard(item as any);
        result.push(...expandedItems);
      }
    }

    return result;
  }

  /**
   * Check if item is reels or stories (has multiple media)
   */
  private static isReelsOrStoriesItem(item: BulkItem): boolean {
    return Array.isArray((item as any).media) && (item as any).media.length > 1;
  }

  /**
   * Standard expansion for posts (unchanged logic)
   */
  private static expandPostsStandard<T extends BulkItem>(item: T): T[] {
    const result: T[] = [];

    // ═══════════════════════════════════════════════════════════════════════
    // SCHEDULE GROUP: Generate platform-specific groupIds
    // Design: 1 platform = 1 group. Multiple platforms = Multiple groups.
    // Shared across ALL schedule times for this item.
    // ═══════════════════════════════════════════════════════════════════════
    const platformGroupIds: Record<string, string> = {};

    // 1. Detect unique platforms in this item
    const detectedPlatforms = new Set<string>();

    // Check .platforms array
    if (item.platforms) {
      item.platforms.forEach((p) => detectedPlatforms.add(p.split('_')[0]));
    }

    // Check .accountIds array
    if (item.accountIds) {
      item.accountIds.forEach((id) => {
        // Heuristic to detect platform from ID prefix or known pattern
        for (const { prefix, platformName } of PLATFORM_ID_PREFIXES) {
          if (id.startsWith(prefix)) {
            detectedPlatforms.add(platformName);
            break;
          }
        }
        // Fallback heuristic if constants fail or ID not found
        if (!detectedPlatforms.size) {
          // General fallback: if ID starts with first 2 chars of platform name
          SUPPORTED_PLATFORMS.forEach(platform => {
            if (id.startsWith(platform.substring(0, 2))) {
              detectedPlatforms.add(platform);
            }
          });
        }
      });
    }

    // 2. Generate one groupId per detected platform (with caching to prevent duplicates)
    detectedPlatforms.forEach((p) => {
      const cacheKey = `${item.clientId}_${p}`;
      if (!this.groupIdCache.has(cacheKey)) {
        this.groupIdCache.set(cacheKey, IdGenerator.generateGroupId());
      }
      platformGroupIds[p] = this.groupIdCache.get(cacheKey)!;
    });

    // Fallback: Generate for common platforms to be safe if detection failed
    // This ensures we have IDs ready for the PersistenceStep even if we missed detection here
    SUPPORTED_PLATFORMS.forEach((p) => {
      if (!platformGroupIds[p]) {
        const cacheKey = `${item.clientId}_${p}_fallback`;
        if (!this.groupIdCache.has(cacheKey)) {
          this.groupIdCache.set(cacheKey, IdGenerator.generateGroupId());
        }
        platformGroupIds[p] = this.groupIdCache.get(cacheKey)!;
      }
    });

    // Check if item has global scheduleTimes
    if (item.scheduleTimes && item.scheduleTimes.length > 0) {
      // Expand based on global times
      item.scheduleTimes.forEach((time: Date, index: number) => {
        const newItem = { ...item };
        // Clone objects to avoid reference issues
        if (newItem.platformOverrides) {
          newItem.platformOverrides = JSON.parse(JSON.stringify(newItem.platformOverrides));
        }
        if (newItem.platformOptions) {
          newItem.platformOptions = JSON.parse(JSON.stringify(newItem.platformOptions));
        }

        // Assign specific time
        newItem.scheduledTime = new Date(time);
        newItem.scheduleTimes = undefined; // Clear array

        // Unique ID for expanded item
        newItem.clientId = `${item.clientId}_${index + 1}`;

        // ASSIGN SHARED GROUP IDs to expanded item
        (newItem as any)._platformGroupIds = platformGroupIds;
        (newItem as any)._originalClientId = item.clientId;
        (newItem as any)._validTimes = item.scheduleTimes?.map((t: any) => new Date(t));

        result.push(newItem);
      });
    } else {
      // Check if any platform override has scheduleTimes
      const hasPlatformExpansions = item.platformOverrides?.some(
        (po: PlatformOverride) => po.scheduleTimes && po.scheduleTimes.length > 0
      );

      if (hasPlatformExpansions) {
        // Expand based on platform-specific schedule times
        // For each platform override that has scheduleTimes, create separate items
        const expandedItems: T[] = [];
        const itm = item as any;

        itm.platformOverrides?.forEach((po: any, poIndex: number) => {
          if (po.scheduleTimes && po.scheduleTimes.length > 0) {
            // This platform override has multiple schedule times
            po.scheduleTimes.forEach((time: Date, timeIndex: number) => {
              const newItem = { ...item } as any;
              // Clone objects to avoid reference issues
              if (newItem.platformOverrides) {
                newItem.platformOverrides = JSON.parse(JSON.stringify(newItem.platformOverrides));
              }
              if (newItem.platformOptions) {
                newItem.platformOptions = JSON.parse(JSON.stringify(newItem.platformOptions));
              }

              // Filter platformOverrides to only include the current one
              newItem.platformOverrides = newItem.platformOverrides?.filter(
                (_: any, idx: number) => idx === poIndex
              );

              // Set the specific schedule time for this platform
              if (newItem.platformOverrides?.[0]) {
                newItem.platformOverrides[0].scheduleTimes = [time];
              }

              // Set global scheduledTime for compatibility
              newItem.scheduledTime = new Date(time);

              // Unique ID for expanded item
              newItem.clientId = `${item.clientId}_po${poIndex}_t${timeIndex + 1}`;

              // ASSIGN SHARED GROUP IDs
              newItem._platformGroupIds = platformGroupIds;
              newItem._originalClientId = item.clientId;

              expandedItems.push(newItem);
            });
          }
        });

        // If no platform overrides were expanded, add the original item
        if (expandedItems.length === 0) {
          (item as any)._platformGroupIds = platformGroupIds; // Assign for single item too
          result.push(item);
        } else {
          result.push(...expandedItems);
        }
      } else {
        (item as any)._platformGroupIds = platformGroupIds; // Assign for single item too
        result.push(item);
      }
    }

    return result;
  }

  /**
   * Consolidated expansion for reels/stories (optimized groups)
   */
  private static expandReelsStoriesWithConsolidatedGroups<T extends BulkItem>(item: T): T[] {
    const result: T[] = [];

    // 🎬 REELS/STORIES OPTIMIZATION: Consolidate groups by platform + scheduleTimes combination
    const consolidatedGroups = new Map<string, any>();

    // Process platform overrides to build consolidated groups
    if (item.platformOverrides) {
      for (const override of item.platformOverrides as any) {  // Type assertion for extended properties
        if (!override.scheduleTimes || override.scheduleTimes.length === 0) continue;
        if (!override.selectedMedia || override.selectedMedia.length === 0) continue;

        // Create group key: platform + sorted times + sorted accounts
        const timesKey = override.scheduleTimes.map((t: any) =>
          new Date(t).toISOString()
        ).sort().join('_');

        const accountsKey = override.accounts ? override.accounts.sort().join('_') : '';
        const groupKey = `${override.platform}_${timesKey}_${accountsKey}`;

        if (!consolidatedGroups.has(groupKey)) {
          // Create new consolidated group (with caching)
          const cacheKey = `consolidated_${groupKey}`;
          let groupId: string;
          if (!this.groupIdCache.has(cacheKey)) {
            groupId = IdGenerator.generateGroupId();
            this.groupIdCache.set(cacheKey, groupId);
          } else {
            groupId = this.groupIdCache.get(cacheKey)!;
          }

          consolidatedGroups.set(groupKey, {
            platform: override.platform,
            scheduleTimes: override.scheduleTimes.map((t: any) => new Date(t)),
            accountIds: override.accounts || [],
            groupId: groupId,
            mediaItems: [],
            platformOverrides: [override] // Keep original override for reference
          });
        }

        // Add selected media to consolidated group
        const group = consolidatedGroups.get(groupKey);
        for (const media of override.selectedMedia) {
          group.mediaItems.push({
            mediaUrl: media,
            content: (item as any).content,  // Type assertion for content
            title: (item as any).title  // Type assertion for title
          });
        }
      }
    }

    // Create expanded items for each consolidated group
    for (const [groupKey, group] of consolidatedGroups) {
      // For each schedule time, create an expanded item
      group.scheduleTimes.forEach((time: Date, timeIndex: number) => {
        const newItem = { ...item } as any;

        // Clone objects to avoid reference issues
        if (newItem.platformOverrides) {
          newItem.platformOverrides = JSON.parse(JSON.stringify(newItem.platformOverrides));
        }
        if (newItem.platformOptions) {
          newItem.platformOptions = JSON.parse(JSON.stringify(newItem.platformOptions));
        }

        // Set specific schedule time
        newItem.scheduledTime = new Date(time);
        newItem.scheduleTimes = undefined; // Clear array

        // Set consolidated group info
        newItem._platformGroupIds = { [group.platform]: group.groupId };
        newItem._consolidatedGroup = group;
        newItem._isConsolidatedReelsStories = true;

        // Filter platformOverrides to only include the current platform
        newItem.platformOverrides = newItem.platformOverrides?.filter(
          (po: any) => po.platform === group.platform
        );

        // Unique ID for expanded item
        newItem.clientId = `${item.clientId}_${group.platform}_t${timeIndex + 1}`;

        result.push(newItem);
      });
    }

    // If no consolidated groups were created, return original item
    if (result.length === 0) {
      result.push(item);
    }

    return result;
  }

  /**
   * Extract platform prefix from account entity
   */
  public static getPlatformFromAccount(account: SocialAccount): string {
    const provider = account.provider?.toLowerCase() || '';

    // Attempt dynamic mapping via configuration
    const mappedPlatform = getPlatformIdFromProvider(provider);
    if (mappedPlatform && PLATFORM_CONFIG[mappedPlatform] && PLATFORM_CONFIG[mappedPlatform].provider === provider) {
      return mappedPlatform;
    }

    // Dynamic fallback checking all supported platforms
    const matchedPlatform = SUPPORTED_PLATFORMS.find(p => provider.startsWith(p));
    if (matchedPlatform) {
      return matchedPlatform;
    }

    return provider.split('_')[0] || 'unknown';
  }

  /**
   * Create options for Schedule Group creation
   */
  public static getGroupOptions(item: BulkItem, platform: string): any {
    // Safe access to hidden internal props if they exist (passed from validation service or UI)
    const platformGroupIds = (item as any)._platformGroupIds;

    if (platformGroupIds?.[platform]) {
      return {
        groupId: platformGroupIds[platform],
      };
    }

    // If item has a global unique ID that connects these expanded items, use it
    // For now return undefined unless we have explicit grouping logic
    return undefined;
  }

  /**
   * Create a lean payload for Task entity storage to avoid huge database records
   */
  public static createLeanTaskPayload(request: BulkContentRequest): any {
    return {
      userId: request.userId,
      scheduledTime: request.scheduledTime,
      postsCount: request.posts?.length || 0,
      reelsCount: request.reels?.length || 0,
      storiesCount: request.stories?.length || 0,
      // Store minimal info for restoration if needed
      // But full restoration usually needs original request or persisted posts
      clientIdList: [
        ...(request.posts?.map((p: BulkPost) => p.clientId) || []),
        ...(request.reels?.map((r: BulkReel) => r.clientId) || []),
        ...(request.stories?.map((s: BulkStory) => s.clientId) || []),
      ],
    };
  }
}
