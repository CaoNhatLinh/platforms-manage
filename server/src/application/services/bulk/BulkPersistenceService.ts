import { PLATFORM_ID_PREFIXES } from '../../../constants';
import { BulkItemBase, BulkMediaItem } from '../../../domain/entities/BulkContent';
import {
  Post,
  PostId,
  UserId,
  AccountId,
  PostStatus,
  ContentSource,
  ApprovalStatus,
} from '../../../domain/entities/Post';
import { ScheduleGroup } from '../../../domain/entities/ScheduleGroup';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IScheduleGroupRepository } from '../../../domain/ports/IScheduleGroupRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { Media as MediaVO, MediaType } from '../../../domain/value-objects/Media';
import { OriginalPayload } from '../../../domain/value-objects/OriginalPayload';
import { PostContent as PostContentVO } from '../../../domain/value-objects/PostContent';
import { ScheduledTime as ScheduledTimeVO } from '../../../domain/value-objects/ScheduledTime';
import { SocialAccount } from '../../../types';

import { BulkMediaProcessor } from './BulkMediaProcessor';
import { PublishTask } from './BulkPublishExecutor';
import { PlatformSpecificConfig } from './BulkValidationService';
import { BulkContentUtils } from './utils/BulkContentUtils';

/**
 * Interface for media processing operations
 */
interface IMediaProcessor {
  processAndUploadMedia(
    mediaItems: any[],
    userId: string,
    editData?: any,
    onProgress?: (current: number, total: number, message?: string) => Promise<void>
  ): Promise<any[]>;
}

/**
 * BulkPersistenceService
 *
 * Responsibilities:
 * - Persist local posts (drafts, scheduled items) to database
 * - Handle media processing for local posts before saving
 * - Link platform post IDs to local posts after successful publishing
 *
 * Extracted from BulkCreateUseCase (Phase 3.2)
 */
export class BulkPersistenceService {
  constructor(
    private readonly postRepo: IPostRepository,
    private readonly scheduleGroupRepository: IScheduleGroupRepository,
    private readonly mediaProcessor: IMediaProcessor,
    private readonly logger: ILogger
  ) { }

  /**
   * Helper to resolve content from potential object wrapper
   */
  private resolveContent(content?: string | any): string {
    if (!content) {
      return '';
    }
    if (typeof content === 'string') {
      return content;
    }
    return content.text || content.caption || content.message || '';
  }

  /**
   * Get a post by ID for retry operations
   */
  public async getPostById(postId: string): Promise<Post | null> {
    return this.postRepo.findById({ value: postId });
  }

  /**
   * Delete a post by ID (used for saga compensation/rollback)
   */
  public async deletePostById(postId: string): Promise<void> {
    await this.postRepo.delete({ value: postId });
  }

  /**
   * Create a local post in the database
   */
  public async createLocalPost(
    userId: string,
    item: any, // @see BulkItemBase - type guards needed for full safety
    type: 'post' | 'reel' | 'story',
    accountConfigs: Map<SocialAccount, PlatformSpecificConfig>,
    processMediaNow = true,
    onProgress?: (current: number, total: number, message?: string) => Promise<void>,
    options?: {
      groupId?: string;
      contentSource?: 'GROUP' | 'CUSTOM';
      displayTimezone?: string;
    }
  ): Promise<Post> {
    const postId = IdGenerator.generatePostId();

    if (onProgress) {
      await onProgress(0, 100, 'Initializing post creation');
    }

    const allMediaItems: any[] = [];
    const platformOverrides: any[] = [];
    const configEntries = Array.from(accountConfigs.entries());
    const globalContent = this.resolveContent(item.content).trim();
    const globalTitle = (item.title || item.reelTitle || '').trim();
    const globalLink = item.link || '';

    // Normalize globalMedia to array
    const globalMedia = Array.isArray(item.media) ? item.media : item.media ? [item.media] : [];
    const globalMediaCount = globalMedia.length;

    configEntries.forEach(([account, config]) => {
      const accountMedia = config.media || [];
      const indices: number[] = [];

      accountMedia.forEach((m: any) => {
        allMediaItems.push(m);
        indices.push(allMediaItems.length - 1);
      });
      const override: any = { platform: account.provider };
      let hasDifference = false;
      const overrideContent = this.resolveContent(config.content).trim();
      if (overrideContent !== globalContent && overrideContent !== '') {
        override.content = overrideContent;
        hasDifference = true;
      }
      const overrideTitle = (config.title || '').trim();
      if (overrideTitle !== globalTitle && overrideTitle !== '') {
        override.title = overrideTitle;
        hasDifference = true;
      }
      if (config.options && Object.keys(config.options).length > 0) {
        override.options = config.options;
        hasDifference = true;
      }
      if (config.editData) {
        override.editData = config.editData;
        hasDifference = true;
      }
      const mediaWithEditData = accountMedia
        .map((m: any, i: number) =>
          m.editData ? { index: indices[i], editData: m.editData } : null
        )
        .filter(Boolean);
      if (mediaWithEditData.length > 0) {
        override.mediaEditData = mediaWithEditData;
        hasDifference = true;
      }
      const isMediaDefault =
        indices.length === globalMediaCount && indices.every((val, index) => val === index);

      if (!isMediaDefault && indices.length > 0) {
        override.mediaIndices = indices;
        hasDifference = true;
      }

      if (hasDifference) {
        platformOverrides.push(override);
      }
    });

    if (onProgress) {
      await onProgress(10, 100, 'Platform configurations processed');
    }

    // ... Media Processing ...
    let processedMediaList = [...allMediaItems];
    if (processMediaNow && processedMediaList.length > 0) {
      if (onProgress) {
        await onProgress(20, 100, 'Starting media processing');
      }
      try {
        this.logger.info('Starting media processing for local post creation', {
          metadata: { userId, mediaCount: processedMediaList.length, action: 'CREATE_LOCAL_POST' },
        });
        const processed = await this.mediaProcessor.processAndUploadMedia(
          processedMediaList,
          userId,
          undefined,
          onProgress
        );
        if (processed && processed.length > 0) {
          processedMediaList = processed;
          this.logger.info('Media processing completed successfully', {
            metadata: { userId, processedCount: processed.length, action: 'CREATE_LOCAL_POST' },
          });
        }
      } catch (err) {
        this.logger.warn('Media upload failed', {
          userId,
          action: 'CREATE_LOCAL_POST',
          metadata: { error: (err as Error).message },
        });
      }
    }

    if (onProgress) {
      await onProgress(70, 100, 'Media processing completed');
    }

    // 🎬 REELS/STORIES OPTIMIZATION: Handle consolidated media selection
    let primaryMediaList: any[];
    if (item._isConsolidatedReelsStories && item._consolidatedGroup) {
      // For consolidated reels/stories, select media based on consolidated group
      const consolidatedGroup = item._consolidatedGroup;
      const allProcessedMedia = processedMediaList;

      // Map consolidated media items to processed media
      primaryMediaList = consolidatedGroup.mediaItems
        .map((mediaItem: any) => {
          // Find corresponding processed media by URL or index
          const processedIndex = allProcessedMedia.findIndex((pm: any) =>
            pm.originalUrl === mediaItem.mediaUrl ||
            pm.url === mediaItem.mediaUrl ||
            (pm.metadata && pm.metadata.originalFileName === mediaItem.mediaUrl)
          );
          return processedIndex >= 0 ? allProcessedMedia[processedIndex] : null;
        })
        .filter(Boolean);

      this.logger.info('Selected media for consolidated reels/stories group', {
        metadata: {
          itemId: item.clientId,
          totalMediaInGroup: consolidatedGroup.mediaItems.length,
          selectedProcessedMedia: primaryMediaList.length,
          groupId: consolidatedGroup.groupId
        }
      });
    } else {
      // 📝 POSTS: Standard media selection (unchanged)
      const firstAccountIndices =
        platformOverrides.length > 0 && platformOverrides[0].mediaIndices
          ? platformOverrides[0].mediaIndices
          : [];
      primaryMediaList =
        firstAccountIndices.length > 0
          ? firstAccountIndices.map((i: number) => processedMediaList[i]).filter(Boolean)
          : processedMediaList.slice(0, 5);
    }

    const mediaVOs = primaryMediaList
      .filter((m: any) => m.url) // Skip media without URL (not yet uploaded)
      .map((m: any) =>
        MediaVO.create(
          m.url,
          m.type === 'video' || type === 'reel' ? MediaType.VIDEO : MediaType.IMAGE,
          m.mimeType,
          m.thumbnail,
          { isReel: type === 'reel', isStory: type === 'story', editData: m.editData },
          processMediaNow ? undefined : m.url
        )
      );

    let scheduledTime: ScheduledTimeVO | null = null;
    if (configEntries[0][1].scheduledTime) {
      try {
        scheduledTime = ScheduledTimeVO.create(
          new Date(configEntries[0][1].scheduledTime),
          true // SkipValidation - trust the input from bulk create use case
        );
      } catch (err) {
        this.logger.error(
          'Failed to create ScheduledTime - this should not happen with skipValidation',
          {
            metadata: {
              scheduledTime: configEntries[0][1].scheduledTime,
              error: (err as Error).message,
            },
          }
        );
        throw err; // Propagate error instead of silently failing
      }
    }
    // - type: Required by CronScheduler to determine publish flow
    // - platformOptions: Required for TikTok/Instagram specific settings
    // - platformOverrides: Per-platform customizations (content, media, editData)
    const originalPayload: OriginalPayload = {
      type,
      platformOptions: item.platformOptions,
      platformOverrides: platformOverrides.length > 0 ? platformOverrides : undefined,
      clientId: item.clientId,
      media: globalMedia.map((m: any) => ({
        url: m.url || '',
        type: m.type === 'video' || type === 'reel' ? 'video' : 'image',
        thumbnail: m.thumbnail,
      })),
      createdAt: new Date(),
    };

    // Determine initial status based on configs, scheduling, and media processing
    // SaaS Best Practice:
    // - isDraft=true → DRAFT (user's private work)
    // - requireApproval=true + isDraft=false → SCHEDULED with PENDING approval (in approval workflow)
    // - scheduledTime → SCHEDULED (approved/no approval needed)
    // - processMediaNow → PUBLISHING (immediate publish)
    const configsArray = Array.from(accountConfigs.values());
    const isDraft = configsArray.length > 0 && configsArray.some((c) => c.isDraft);
    const requiresApproval = item.requireApproval === true;

    let initialStatus: PostStatus | undefined;
    if (isDraft) {
      initialStatus = PostStatus.DRAFT;
    } else if (requiresApproval) {
      // Submitted for approval but not approved yet → SCHEDULED status with PENDING approval
      // This allows the post to enter the approval workflow
      initialStatus = PostStatus.SCHEDULED;
    } else if (scheduledTime) {
      initialStatus = PostStatus.SCHEDULED;
    } else if (processMediaNow) {
      initialStatus = PostStatus.PUBLISHING;
    }
    // Undefined = let Post.create use default logic

    if (onProgress) {
      await onProgress(80, 100, 'Creating post entity');
    }

    // Extract firstComment from item or platformOverrides
    let firstComment = item.firstComment || undefined;
    let firstCommentSource = 'item';

    // If no firstComment at item level, check platformOverrides
    if (!firstComment && item.platformOverrides && Array.isArray(item.platformOverrides)) {
      for (const override of item.platformOverrides) {
        if (override.firstComment) {
          firstComment = override.firstComment;
          firstCommentSource = `platformOverrides.${override.platform}`;
          break; // Take the first one found
        }
      }
    }

    if (firstComment) {
      this.logger.info('Processing firstComment for bulk post', {
        metadata: {
          itemId: item.clientId,
          firstCommentLength: firstComment.length,
          firstCommentPreview: firstComment.substring(0, 50),
          source: firstCommentSource
        }
      });
    }

    const post = Post.create({
      id: { value: postId } as PostId,
      userId: { value: userId } as UserId,
      content: PostContentVO.create(globalContent, globalLink),
      media: mediaVOs,
      targetAccounts: Array.from(accountConfigs.keys()).map(
        (acc) => ({ value: acc.id! }) as AccountId
      ),
      scheduledTime,
      status: initialStatus,
      platform: (() => {
        if (accountConfigs.size === 0) return 'multiple';
        const platforms = new Set(
          Array.from(accountConfigs.keys()).map((acc) =>
            BulkContentUtils.getPlatformFromAccount(acc)
          )
        );
        return platforms.size === 1 ? Array.from(platforms)[0] : 'multiple';
      })(),
      idempotencyKey: item.clientId
        ? `${item.clientId}_${scheduledTime ? scheduledTime.value.toISOString() : 'now'}`
        : undefined,
      publishAttempts: 0,
      originalPayload,
      firstComment,
      groupId: options?.groupId,
      contentSource:
        options?.contentSource === 'GROUP'
          ? ContentSource.GROUP
          : options?.contentSource === 'CUSTOM'
            ? ContentSource.CUSTOM
            : undefined,
      displayTimezone: options?.displayTimezone,
      approvalStatus: item.requireApproval ? ApprovalStatus.PENDING_APPROVAL : ApprovalStatus.NONE,
    });

    if (onProgress) {
      await onProgress(90, 100, 'Saving post to database');
    }

    await this.postRepo.save(post);

    if (onProgress) {
      await onProgress(100, 100, 'Post creation completed');
    }

    return post;
  }

  /**
   * Link a platform-specific Post ID to a local scheduled post
   * This is used when we schedule natively on a platform, but also want to keep a local DB record linked.
   */
  public async linkPlatformPost(matchingTask: PublishTask, platformId: string): Promise<void> {
    if (!matchingTask.dbPostId) {
      return;
    }

    try {
      const post = await this.postRepo.findById({ value: matchingTask.dbPostId } as PostId);
      if (post) {
        const updatedPlatformIds = post.platformIds || new Map();
        updatedPlatformIds.set(matchingTask.accountId, platformId);

        // ✅ FIX: Stories/Reels published immediately (no scheduledTime) should be marked PUBLISHED right away
        // Stories create multiple tasks per media item, so we can't wait for all targetAccounts
        const isImmediatePublish = !matchingTask.scheduledTime;
        const isStoryOrReel =
          post.originalPayload?.type === 'story' || post.originalPayload?.type === 'reel';
        const shouldMarkPublished = isImmediatePublish && isStoryOrReel;

        const updatedPost = Post.create({
          id: post.id,
          userId: post.userId,
          content: post.content,
          media: post.media,
          targetAccounts: post.targetAccounts,
          scheduledTime: matchingTask.scheduledTime
            ? ScheduledTimeVO.create(matchingTask.scheduledTime)
            : null,
          engagement: post.engagement,
          platform: post.platform,
          platformIds: updatedPlatformIds,
          idempotencyKey: post.idempotencyKey,
          publishAttempts: post.publishAttempts,
          status: shouldMarkPublished
            ? PostStatus.PUBLISHED
            : updatedPlatformIds.size === post.targetAccounts.length
              ? PostStatus.PUBLISHED
              : post.status,
          originalPayload: post.originalPayload, // Preserve payload
          firstComment: post.firstComment, // Preserve firstComment
        });

        await this.postRepo.save(updatedPost);

        this.logger.info('Linked local scheduled post with platform ID', {
          metadata: {
            dbPostId: matchingTask.dbPostId,
            platformId,
            platform: matchingTask.platform,
          },
        });
      }
    } catch (dbError) {
      this.logger.warn('Failed to link platform ID to local post', {
        metadata: {
          dbPostId: matchingTask.dbPostId,
          error: (dbError as Error).message,
        },
      });
    }
  }

  /**
   * Helper to create schedule group on demand if it doesn't exist
   * Handles race conditions via try/catch on create
   */
  public async ensureScheduleGroupCreated(
    item: any,
    platform: string,
    scheduledAccounts: Map<any, PlatformSpecificConfig>,
    userId: string
  ): Promise<void> {
    const platformGroupId = item._platformGroupIds?.[platform];
    if (!platformGroupId) {
      return;
    }

    try {
      // Check existence first to save writes
      const exists = await this.scheduleGroupRepository.findById({ value: platformGroupId });
      if (exists) {
        return;
      }

      const accountIds = Array.from(scheduledAccounts.keys()).map((acc) => acc.id!);

      // Only create if we have accounts
      if (accountIds.length === 0) {
        return;
      }

      // 🎬 REELS/STORIES OPTIMIZATION: Handle consolidated groups
      if (item._isConsolidatedReelsStories && item._consolidatedGroup) {
        await this.createConsolidatedReelsStoriesGroup(item, platform, platformGroupId, userId, accountIds);
        return;
      }

      // 📝 POSTS: Standard group creation (unchanged)
      await this.createStandardGroup(item, platform, platformGroupId, userId, accountIds);
    } catch (error) {
      // Ignore "already exists" error (race condition)
      if ((error as Error).message.includes('already exists')) {
        return;
      }
      // Log other errors but don't fail flow
      this.logger.error('Failed to create ScheduleGroup entity', {
        metadata: {
          groupId: platformGroupId,
          error: (error as Error).message,
        },
      });
    }
  }

  /**
   * Create standard schedule group for posts
   */
  private async createStandardGroup(
    item: any,
    platform: string,
    platformGroupId: string,
    userId: string,
    accountIds: string[]
  ): Promise<void> {
    const content =
      typeof item.content === 'object' && item.content !== null
        ? item.content.text || ''
        : item.content || '';

    // Use already processed media URLs from MediaProcessingStep
    const mediaArray = Array.isArray(item.media) ? item.media : item.media ? [item.media] : [];
    const mediaUrls: string[] = [];

    for (const mediaItem of mediaArray) {
      if (typeof mediaItem === 'string') {
        mediaUrls.push(mediaItem);
      } else if (mediaItem && typeof mediaItem === 'object' && mediaItem.url) {
        // Use processed URL from MediaProcessingStep
        mediaUrls.push(mediaItem.url);
      } else {
        this.logger.warn('Invalid media item in schedule group creation', {
          metadata: { mediaItem, itemId: item.id }
        });
      }
    }

    this.logger.info('Using processed media URLs for standard schedule group', {
      metadata: {
        itemId: item.id,
        mediaCount: mediaUrls.length,
        urls: mediaUrls.map(url => url.substring(0, 80))
      }
    });

    const group = ScheduleGroup.create({
      id: { value: platformGroupId },
      userId,
      platform,
      content,
      title: item.title,
      mediaUrls,
      scheduleTimes: item._validTimes || [item.scheduledTime],
      timezone: item.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      accountIds,
      firstComment: item.firstComment,
      platformOptions: item.platformOptions,
    });

    await this.scheduleGroupRepository.create(group);

    this.logger.info('Created standard ScheduleGroup entity', {
      metadata: {
        groupId: platformGroupId,
        platform,
        accountsCount: accountIds.length,
        mediaUrlsCount: mediaUrls.length,
      },
    });
  }

  /**
   * Create consolidated schedule group for reels/stories
   */
  private async createConsolidatedReelsStoriesGroup(
    item: any,
    platform: string,
    platformGroupId: string,
    userId: string,
    accountIds: string[]
  ): Promise<void> {
    const consolidatedGroup = item._consolidatedGroup;

    // Use the first media item's content as template, or item content
    const content =
      typeof item.content === 'object' && item.content !== null
        ? item.content.text || ''
        : item.content || '';

    // For consolidated groups, we don't set mediaUrls directly
    // Instead, posts will reference individual media from the group
    const mediaUrls: string[] = [];

    // Get all schedule times for this consolidated group
    const allScheduleTimes = consolidatedGroup.scheduleTimes || [item.scheduledTime];

    this.logger.info('Creating consolidated ScheduleGroup for reels/stories', {
      metadata: {
        groupId: platformGroupId,
        platform,
        accountsCount: accountIds.length,
        mediaItemsCount: consolidatedGroup.mediaItems?.length || 0,
        scheduleTimesCount: allScheduleTimes.length
      }
    });

    const group = ScheduleGroup.create({
      id: { value: platformGroupId },
      userId,
      platform,
      content,
      title: item.title,
      mediaUrls, // Empty for consolidated groups
      scheduleTimes: allScheduleTimes,
      timezone: item.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      accountIds,
      firstComment: item.firstComment,
      platformOptions: item.platformOptions,
    });

    await this.scheduleGroupRepository.create(group);

    this.logger.info('Created consolidated ScheduleGroup entity for reels/stories', {
      metadata: {
        groupId: platformGroupId,
        platform,
        accountsCount: accountIds.length,
        mediaItemsCount: consolidatedGroup.mediaItems?.length || 0,
      },
    });
  }

  public getPostRepository(): IPostRepository {
    return this.postRepo;
  }
}
