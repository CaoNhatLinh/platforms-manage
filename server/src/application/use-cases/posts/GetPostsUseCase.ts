import { PLATFORM_ID_PREFIXES } from '../../../constants';
import { AccountId, Post, PostId, UserId } from '../../../domain/entities/Post';
import { DomainError } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { SocialAccount } from '../../../types';
import { PlatformRawPost as RawPost, PostDetailDTO } from '../../../domain/ports/IPlatformAdapter';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { MediaType } from '../../../domain/value-objects/Media';
import { Platform } from '../../../domain/value-objects/Platform';
import { PlatformCapabilitiesFactory } from '../../../infrastructure/adapters/platforms/PlatformCapabilities';
import { PostDTO, PostDetailDTO as PostDetailDTOType } from '../../../types/dtos/post.dto';
import { toPlatformName } from '../../../types/platform.types';
import { IAccountsUseCase } from '../accounts/AccountsUseCase';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

export interface GetPostsOptions {
  accountId?: string;
  accountIds?: string[]; // Multiple accounts filter
  platform?: string; // Platform filter (facebook, instagram, tiktok)
  status?: string;
  type?: 'post' | 'reel' | 'story'; // Content type filter
  startDate?: Date;
  endDate?: Date;
  page: number;
  limit: number;
  cursor?: string; // For cursor-based pagination
  includeStats?: boolean; // Include engagement stats (likes, comments, shares, views)
  search?: string; // Search by content
  approvalStatus?: string; // Filter by approval status
}

export interface PaginatedResult {
  data: PostDTO[];
  meta: { total: number; page: number; limit: number; totalPages: number; nextCursor?: string };
}

export class GetPostsUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly accountsUseCase: IAccountsUseCase,
    private readonly logger: ILogger
  ) { }

  public async execute(userId: string, options: GetPostsOptions): Promise<PaginatedResult> {
    const {
      accountId,
      accountIds,
      platform,
      status,
      type,
      startDate,
      endDate,
      page,
      limit,
      cursor,
      includeStats = true,
      search,
      approvalStatus,
    } = options;
    const skip = (page - 1) * limit;
    const filterAccountIds = accountIds?.length ? accountIds : accountId ? [accountId] : undefined;
    let localPosts: Post[] = [];
    const shouldFetchLocal =
      !cursor && (!status || ['scheduled', 'draft', 'failed'].includes(status));
    if (shouldFetchLocal) {
      try {
        localPosts = await this.postRepository.findPosts({
          userId: { value: userId } as UserId,
          status,
          startDate,
          endDate,
        });
        if (status) {
          localPosts = localPosts.filter((p) => p.status === status);
        }

        if (filterAccountIds) {
          localPosts = localPosts.filter((p) =>
            p.targetAccounts.some((acc) => filterAccountIds.includes(acc.value))
          );
        }

        if (type) {
          localPosts = localPosts.filter((p) => {
            const postType = (p.originalPayload as any)?.type || 'post';
            return postType === type;
          });
        }

        if (platform) {
          localPosts = localPosts.filter((p) =>
            p.targetAccounts.some((acc) => {
              // Check if account ID matches the platform prefix
              const platformPrefix = PLATFORM_ID_PREFIXES.find(
                (pref) => pref.platformName === platform
              )?.prefix;
              return platformPrefix && acc.value.startsWith(platformPrefix);
            })
          );
        }
      } catch (error) {
        this.logger.error('Failed to fetch local posts', {
          userId,
          metadata: { error: (error as Error).message },
        });
      }
    }

    let platformPosts: PostDTO[] = [];
    let nextCursor: string | undefined;
    const isApprovalFilterActive = approvalStatus && approvalStatus !== 'all';
    const shouldFetchPlatform =
      !isApprovalFilterActive && (!status || status === 'published' || status === 'scheduled');

    const userAccounts = await this.accountRepository.findByUserId(userId);

    const targetAccounts = accountId
      ? userAccounts.filter((acc) => acc.id === accountId)
      : userAccounts;

    if (shouldFetchPlatform) {
      try {
        const platformPromises = targetAccounts.map(async (acc) => {
          const accId = acc.id;
          if (!accId) {
            return [];
          }

          try {
            const platformName = toPlatformName(acc.provider);
            const platform = Platform.fromString(platformName);

            if (!this.adapterFactory.isSupported(platform)) {
              return [];
            }
            const adapter = this.adapterFactory.getAdapter(platform);

            let rawPosts: RawPost[] = [];
            try {
              const fetchLimit = limit;
              const result = await adapter.getPosts(acc.providerId, acc.accessToken, {
                startDate,
                endDate,
                status: status as any,
                limit: fetchLimit,
                cursor,
                includeStats,
              });
              rawPosts = result.posts;
              if (result.nextCursor) {
                nextCursor = result.nextCursor;
              }
            } catch (err) {
              const isTokenError =
                (err instanceof DomainError && err.code === 'TOKEN_EXPIRED') ||
                (err instanceof Error &&
                  (err.message.includes('token') || (err as any).code === 'TOKEN_EXPIRED'));

              if (isTokenError) {
                try {
                  await this.accountsUseCase.refreshToken(accId);
                  const refreshedAccount = await this.accountRepository.findById(accId);
                  if (refreshedAccount && refreshedAccount.accessToken) {
                    const fetchLimit = limit;
                    const result = await adapter.getPosts(
                      acc.providerId,
                      refreshedAccount.accessToken,
                      {
                        startDate,
                        endDate,
                        status: status as any,
                        limit: fetchLimit,
                        cursor,
                        includeStats,
                      }
                    );
                    rawPosts = result.posts;
                    if (result.nextCursor) {
                      nextCursor = result.nextCursor;
                    }
                  }
                } catch {
                  return [];
                }
              } else {
                throw err;
              }
            }
            return rawPosts.map((p) => {
              return this.mapRawPostToDTO(p, accId, acc, includeStats);
            });
          } catch (err) {
            this.logger.warn('Failed to fetch platform posts', {
              userId,
              platform: acc.provider,
              metadata: { error: (err as Error).message },
            });
            return [];
          }
        });

        const results = await Promise.all(platformPromises);
        platformPosts = results.flat();
        if (status) {
          platformPosts = platformPosts.filter((p) => p.status === status);
        }

        if (startDate || endDate) {
          platformPosts = platformPosts.filter((p) => {
            const comparisonDate =
              p.status === 'scheduled' && p.scheduledTime
                ? new Date(p.scheduledTime)
                : new Date(p.publishedAt || p.createdAt);

            if (startDate && comparisonDate < startDate) {
              return false;
            }
            if (endDate && comparisonDate > endDate) {
              return false;
            }
            return true;
          });
        }
      } catch (error) {
        this.logger.error('Failed to process platform posts', {
          userId,
          metadata: { error: (error as Error).message },
        });
      }
    }
    const localPlatformIds = new Set<string>();
    const localScheduleMap = new Set<string>();

    localPosts.forEach((p) => {
      if (p.platformIds) {
        if (p.platformIds instanceof Map) {
          p.platformIds.forEach((id) => localPlatformIds.add(String(id)));
        } else if (typeof p.platformIds === 'object') {
          Object.values(p.platformIds).forEach((id) => localPlatformIds.add(String(id)));
        }
      }

      if (p.scheduledTime && p.targetAccounts) {
        p.targetAccounts.forEach((acc) => {
          localScheduleMap.add(`${acc.value}_${p.scheduledTime!.value.toISOString()}`);
        });
      }
    });

    // IMPORTANT: When using cursor-based pagination, skip deduplication to preserve API pagination
    if (!cursor) {
      platformPosts = platformPosts.filter((p) => {
        const platformIdStr = String(p.id);
        // 1. ID Check
        for (const storedId of localPlatformIds) {
          if (platformIdStr.includes(storedId)) {
            return false; // Skip (Duplicate)
          }
        }

        // 2. Time Check (Fuzzy Fallback for legacy/missing IDs)
        // Strict ISO string check failed for user, likely due to second/millisecond differences
        if (p.scheduledTime && p.account?.id) {
          const pTime = new Date(p.scheduledTime).getTime();

          // Iterate local posts to find fuzzy match (within 2 minutes)
          // This covers slight offsets and ISO string precision issues
          const isDuplicate = localPosts.some((local) => {
            // Check Account Match
            const hasAccount = local.targetAccounts.some((ta) => ta.value === p.account!.id);
            if (!hasAccount) {
              return false;
            }

            // Check Time Match
            if (!local.scheduledTime) {
              return false;
            }
            const localTime = local.scheduledTime.value.getTime();

            // Diff < 120,000 ms (2 mins)
            return Math.abs(pTime - localTime) < 120000;
          });

          if (isDuplicate) {
            return false;
          }
        }

        return true; // Keep
      });
    }

    // 4. Merge & Sort
    // When using cursor, skip local posts merge to preserve pagination
    // FIXED: Pass userAccounts to mapToDTO to populate account info
    const localPostDTOs = cursor
      ? []
      : localPosts.map((p) => this.mapToDTO(p, true, includeStats, userAccounts));
    let allPosts = [...localPostDTOs, ...platformPosts];

    // 5. Search filter
    if (search?.trim()) {
      const searchLower = search.toLowerCase();
      allPosts = allPosts.filter((p) => (p.content || '').toLowerCase().includes(searchLower));
    }

    // 6. Approval status filter
    if (approvalStatus && approvalStatus !== 'all') {
      allPosts = allPosts.filter(
        (p) => p.approvalStatus?.toUpperCase() === approvalStatus.toUpperCase()
      );
    }

    allPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // 4. Pagination
    // When using cursor, return all platform posts (already paginated by API)
    // Otherwise, slice the merged array
    const total = cursor ? platformPosts.length : allPosts.length;
    const paginatedData = cursor ? allPosts : allPosts.slice(skip, skip + limit);

    return {
      data: paginatedData,
      meta: {
        total,
        page,
        limit,
        totalPages: cursor ? 1 : Math.ceil(total / limit), // Cursor-based doesn't use totalPages
        nextCursor, // Return cursor for frontend to use in next request
      },
    };
  }

  /**
   * Get post by ID (Unified: Local or Platform)
   */
  public async getPostById(userId: string, postId: string): Promise<PostDTO | null> {
    // 1. Try Local DB
    const post = await this.postRepository.findById({ value: postId } as PostId);
    if (post && post.userId.value === userId) {
      const dto = this.mapToDTO(post, false);

      // Lấy thông tin account từ targetAccountIds cho local posts
      if (post.targetAccounts && post.targetAccounts.length > 0) {
        const firstAccountId = post.targetAccounts[0].value;
        try {
          const account = await this.accountRepository.findById(firstAccountId);
          if (account) {
            (dto as any).account = {
              providerId: account.providerId,
              internalId: account.id!,
              name: account.name,
              avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
              avatarUrl: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
              platform: account.provider,
            };
          }
        } catch {
          // Silent fail - account info is optional
        }
      }

      return dto;
    }

    // 2. Try Platform Fetch
    try {
      const accounts = await this.accountRepository.findByUserId(userId);

      for (const account of accounts) {
        const platformName = toPlatformName(account.provider);
        const platform = Platform.fromString(platformName);

        if (!this.adapterFactory.isSupported(platform)) {
          continue;
        }
        const adapter = this.adapterFactory.getAdapter(platform);

        // Check if adapter can handle this ID format
        if (adapter.canHandle(postId)) {
          // Optimization: If ID is PageID_PostID (Facebook format only), check if this account matches the PageID part
          // This logic ONLY applies to Facebook posts with format: fb_pageId_postId (where both are numeric)
          // Do NOT apply to:
          // - Instagram IDs (ig_mediaId or ig_story_mediaId)
          // - Facebook Story IDs (fb_story_storyId)
          if (postId.startsWith('fb_') && !postId.includes('story_')) {
            const parts = postId.replace(/^fb_/, '').split('_');
            // Only proceed if we have pageId_postId format (both numeric)
            if (parts.length === 2 && /^\d+$/.test(parts[0]) && /^\d+$/.test(parts[1])) {
              const pageIdFromPost = parts[0];
              if (account.providerId !== pageIdFromPost) {
                // This ID belongs to another page, skip this account to avoid permission errors
                continue;
              }
            }
          }

          try {
            const result = await adapter.getPostDetails(
              postId,
              account.accessToken,
              userId,
              account
            );

            if (result.found && result.postData) {
              return this.mapDetailToDTO(result.postData);
            }
          } catch (e) {
            // Ignore auth errors or not found on this specific account
            continue;
          }
        }
      }
    } catch (e) {
      // Silent fail
    }

    return null;
  }

  private mapRawPostToDTO(
    raw: RawPost,
    accountId: string,
    account?: SocialAccount,
    includeStats = true
  ): PostDTO {
    const media = (raw.media || []).map((m) => ({
      url: m.url,
      type: m.type,
      thumbnailUrl: m.thumbnailUrl || m.url,
    }));

    const mediaType = this.inferMediaType(media, raw);

    // Only include engagement stats if includeStats is true
    const engagement = includeStats
      ? {
        likes: (raw.like_count as number) || (raw.likes as number) || 0,
        comments: (raw.comments_count as number) || (raw.comments as number) || 0,
        shares: (raw.shares_count as number) || (raw.shares as number) || 0,
        views: (raw.view_count as number) || (raw.views as number) || 0,
        reach: (raw as any).reach || 0,
        engagement: (raw as any).engagement || 0,
        clicks: (raw as any).clicks || 0,
      }
      : undefined;

    return {
      id: raw.id,
      content: raw.message || raw.caption || raw.content || '',
      media,
      permalink: raw.permalink,
      sharedLink: (raw as any).sharedLink || (raw as any).link,
      embedLink: (raw as any).embedLink,
      mediaType,
      account: account
        ? {
          providerId: account.providerId,
          internalId: account.id!,
          name: account.name,
          platform: account.provider,
          avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
          avatarUrl: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
        }
        : undefined,
      author: account
        ? {
          id: account.providerId,
          name: account.name,
          picture: getStableAvatarUrl(account.provider, account.providerId, account.avatar)
        }
        : undefined,
      engagement,
      // If post has scheduledTime or isPublished === false, mark as scheduled
      status: raw.scheduledTime || raw.isPublished === false ? 'scheduled' : 'published',
      scheduledTime: raw.scheduledTime,
      publishedAt: raw.created_time ? new Date(raw.created_time) : undefined,
      createdAt: raw.createdAt || (raw.created_time ? new Date(raw.created_time) : new Date()),
      updatedAt: raw.createdAt || (raw.created_time ? new Date(raw.created_time) : new Date()),
      userId: account?.userId || '',
      platform: (account?.provider
        ? PlatformCapabilitiesFactory.getPlatformName(account.provider)
        : 'facebook') as 'facebook' | 'instagram' | 'google',
      type: 'post', // Raw posts from listing are regular posts (not stories/reels)
    };
  }

  private mapDetailToDTO(detail: PostDetailDTO): PostDTO {
    return {
      id: detail.id,
      content: detail.content,
      media:
        detail.media?.map((m) => ({
          url: m.url,
          type: m.type,
          thumbnailUrl: m.thumbnailUrl,
        })) || [],
      permalink: detail.permaLink,
      sharedLink: detail.sharedLink,
      embedLink: detail.embedLink,
      mediaType: detail.mediaType as any,
      account: {
        providerId: detail.account.providerId,
        internalId: detail.account.internalId || 'unknown',
        name: detail.account.name,
        avatar: detail.account.avatar,
        avatarUrl: detail.account.avatar,
        platform: detail.platform,
      },
      author: detail.author
        ? {
          id: detail.author.id,
          name: detail.author.name,
          picture: detail.author.id === detail.account.providerId
            ? detail.account.avatar
            : undefined // Or fetch actual author picture if possible
        }
        : {
          id: detail.account.providerId,
          name: detail.account.name,
          picture: detail.account.avatar
        },
      engagement: {
        likes: detail.engagement.totalLikes,
        comments: detail.engagement.totalComments,
        shares: detail.engagement.totalShares,
        views: detail.engagement.totalViews || 0,
      },
      status: detail.status as any,
      createdAt: detail.createdAt,
      updatedAt: detail.updatedAt || detail.createdAt,
      userId: detail.userId,
      platform: detail.platform as any,
      type: detail.type, // Include type field (story/reel/post)
      comments: detail.comments?.map((c) => ({
        id: c.id,
        message: c.message,
        from: {
          id: c.author?.id || 'unknown',
          name: c.author?.name || 'Unknown',
          picture: c.author?.picture,
        },
        created_time: c.createdAt.toISOString(),
      })),
    };
  }

  private inferMediaType(
    media: any[],
    post: any
  ): 'image' | 'video' | 'carousel' | 'text' | 'link' {
    if (post.mediaType) {
      return post.mediaType;
    }
    if (media.length > 1) {
      return 'carousel';
    }
    if (media.length === 1) {
      return media[0].type === 'video' ? 'video' : 'image';
    }
    if (post.link) {
      return 'link';
    }
    return 'text';
  }

  private mapToDTO(
    post: Post,
    lean = true,
    includeStats = true,
    userAccounts: SocialAccount[] = []
  ): PostDTO {
    const media = post.media.map((m, index) => ({
      url: m.url,
      type: (m.type === MediaType.VIDEO ? 'video' : 'image') as 'image' | 'video',
      thumbnailUrl: m.thumbnail || m.url,
      originalUrl: m.originalUrl, // For drafts: original blob/file URL before upload
      editData: m.metadata?.editData, // Crop/edit data per media
      isReel: m.metadata?.isReel,
      isStory: m.metadata?.isStory,
      index, // Preserve order for multi-platform selection
    }));

    const mediaType = this.inferMediaType(media, post);

    // Normalize PostStatus enum to string literal
    let status: 'published' | 'scheduled' | 'draft' | 'failed' | 'partial' = 'draft';
    if (post.status === 'published') {
      status = 'published';
    } else if (post.status === 'scheduled') {
      status = 'scheduled';
    } else if (post.status === 'failed') {
      status = 'failed';
    } else if (post.status === 'partial') {
      status = 'partial';
    }

    // Resolve Accounts from targetAccounts
    const accountDetails = post.targetAccounts
      .map((target) => {
        const acc = userAccounts.find((a) => a.id === target.value);
        if (acc) {
          return {
            providerId: acc.providerId,
            internalId: acc.id!, // BACKUP: Internal Doc ID
            name: acc.name,
            avatar: getStableAvatarUrl(acc.provider, acc.providerId, acc.avatar),
            avatarUrl: getStableAvatarUrl(acc.provider, acc.providerId, acc.avatar),
            platform: acc.provider,
          };
        }
        return null;
      })
      .filter((a) => a !== null);

    // LEAN & FLAT STRATEGY:
    // Combine Post entity fields with lean OriginalPayload data
    if (!lean && post.originalPayload) {
      const {
        platformOverrides,
        clientId,
        platformOptions,
        type: payloadType,
      } = post.originalPayload;

      // Determine if it's a reel or story from payload or media flags
      const actualType =
        payloadType ||
        (media.some((m) => (m as any).isReel)
          ? 'reel'
          : media.some((m) => (m as any).isStory)
            ? 'story'
            : 'post');

      // Calculate story expiry (24 hours from creation)
      const isStory = actualType === 'story';
      const expiresAt =
        isStory && post.createdAt
          ? new Date(post.createdAt.getTime() + 24 * 60 * 60 * 1000)
          : undefined;
      const isExpired = expiresAt ? new Date() > expiresAt : undefined;

      const flatDto: any = {
        id: post.id.value,
        userId: post.userId.value,
        media,
        status,
        type: actualType,
        accounts: accountDetails, // Added accounts
        platformOverrides,
        platformOptions,
        clientId,
        createdAt: post.createdAt,
        isReel: actualType === 'reel',
        isStory: actualType === 'story',
        isExpired, // For stories: true if expired (24h passed)
        expiresAt, // For stories: createdAt + 24h
        groupId: post.groupId, // Include groupId for multi-schedule
        account: accountDetails.length > 0 ? accountDetails[0] : undefined,
        author: accountDetails.length > 0 ? {
          id: accountDetails[0].providerId,
          name: accountDetails[0].name,
          picture: accountDetails[0].avatar
        } : undefined,
        scheduledTime: post.scheduledTime?.value,
        lastUpdatedBy: post.lastUpdatedBy,
        approvalStatus: post.approvalStatus || 'none',
      };

      // Content from Post entity (not payload - removed redundant fields)
      const finalContent = String(post.content.text || '').trim();
      const finalTitle = ''; // Title is in platformOverrides or media metadata

      if (finalContent || actualType === 'reel') {
        flatDto.content = finalContent;
      }
      if (finalTitle || actualType === 'reel') {
        flatDto.title = finalTitle;
      }

      // Add first comment information
      const hasFirstComment = Boolean(post.firstComment && post.firstComment.trim());
      flatDto.hasFirstComment = hasFirstComment;
      if (hasFirstComment) {
        flatDto.firstComment = {
          text: post.firstComment,
          posted: post.firstCommentPosted || false,
          commentId: post.firstCommentId,
          media: [] // Placeholder for future media support
        };
      }

      return flatDto;
    }

    const actualType =
      (post.originalPayload as any)?.type ||
      (media.some((m) => (m as any).isReel)
        ? 'reel'
        : media.some((m) => (m as any).isStory)
          ? 'story'
          : 'post');

    // Calculate story expiry (24 hours from creation)
    const isStory = actualType === 'story';
    const expiresAt =
      isStory && post.createdAt
        ? new Date(post.createdAt.getTime() + 24 * 60 * 60 * 1000)
        : undefined;
    const isExpired = expiresAt ? new Date() > expiresAt : undefined;

    // Standard mapping for List/Calendar views (Preserve compatibility)
    const result = {
      id: post.id.value,
      userId: post.userId.value,
      content: post.content.text,
      platform: (post.platform as any) || 'multiple',
      media,
      mediaType,
      scheduledTime: post.scheduledTime?.value,
      status,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      type: actualType,
      isReel: actualType === 'reel',
      isStory: actualType === 'story',
      isExpired, // For stories: true if expired (24h passed)
      expiresAt, // For stories: createdAt + 24h
      groupId: post.groupId, // Include groupId for multi-schedule
      accounts: accountDetails, // Added accounts
      account: accountDetails.length > 0 ? accountDetails[0] : undefined,
      author: accountDetails.length > 0 ? {
        id: accountDetails[0].providerId,
        name: accountDetails[0].name,
        picture: accountDetails[0].avatar
      } : undefined,
      lastUpdatedBy: post.lastUpdatedBy,
      approvalStatus: post.approvalStatus || 'none',
    } as any;

    // Add first comment information for list view too
    const hasFirstComment = Boolean(post.firstComment && post.firstComment.trim());
    result.hasFirstComment = hasFirstComment;
    if (hasFirstComment) {
      result.firstComment = {
        text: post.firstComment,
        posted: post.firstCommentPosted || false,
        commentId: post.firstCommentId,
        media: [] // Placeholder for future media support
      };
    }

    return result;
  }
}
