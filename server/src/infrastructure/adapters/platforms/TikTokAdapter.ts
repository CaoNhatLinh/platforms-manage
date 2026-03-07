import { DomainError, ErrorCode, ErrorSeverity, PublishingError } from '@domain/errors/DomainError';
import { InsightType, GetInsightsOptions, InsightData } from '@domain/ports/IInsightProviderPort';
import { ILogger } from '@domain/ports/ILogger';
import {
  IPlatformAdapter,
  PostDetailResult,
  PostDetailDTO,
  PlatformRawPost,
  RawStory,
  PublishCommand,
  PublishResult,
  ValidationResult,
  UpdatePostCommand,
  SocialAccountInfo,
  AccountInfo,
  EngagementMetrics,
  PlatformAccountProfile,
  IReelPublisher,
  IPlatformProfileProvider,
  IInsightProvider,
  IContentValidator,
  IPostManager,
  IPostPublisher,
} from '@domain/ports/IPlatformAdapter';
import { Media } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent } from '@domain/value-objects/PostContent';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

import { TIKTOK_CONSTANTS } from './tiktok/constants';
import { TikTokClient } from './tiktok/TikTokClient';
import { TikTokPublisher } from './tiktok/TikTokPublisher';
import { TikTokVideo, isValidTikTokVideo } from './tiktok/types';

export class TikTokAdapter
  implements IPlatformAdapter, IPostPublisher, IReelPublisher, IInsightProvider, IContentValidator {
  public readonly platform = Platform.tiktok();
  private readonly client: TikTokClient;
  private readonly publisher: TikTokPublisher;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = TIKTOK_CONSTANTS.API_URL
  ) {
    this.client = new TikTokClient(httpClient, logger, baseUrl);
    this.publisher = new TikTokPublisher(this.client);
  }

  public getCapabilities() {
    return {
      hasStories: false, // TikTok doesn't support stories
      hasReels: true,
      hasInsights: true,
      hasScheduling: false,
      hasCarousel: true, // TikTok photo mode (2+ images)
    };
  }

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    this.validateContentForPublish(command);
    return this.publisher.publish(command, requestId, businessId);
  }

  public validateContent(content: PostContent, media: Media[]): ValidationResult {
    if (media.length === 0) {
      return { isValid: false, canSkip: false, reason: 'Requires media (1 video or 2+ photos)' };
    }

    const hasVideo = media.some((m) => m.isVideo());
    const hasImage = media.some((m) => m.isImage());

    if (hasVideo && hasImage) {
      return { isValid: false, canSkip: false, reason: 'Cannot mix video and photos' };
    }
    if (hasVideo && media.length > 1) {
      return { isValid: false, canSkip: false, reason: 'Only 1 video allowed' };
    }
    if (hasImage && media.length < 2) {
      return { isValid: false, canSkip: false, reason: 'Photo mode requires 2+ images' };
    }

    return { isValid: true, canSkip: false, reason: null };
  }

  public async publishStory(
    _pageId: string,
    _mediaUrl: string,
    _accessToken: string
  ): Promise<{ id: string }> {
    throw new DomainError({
      code: ErrorCode.OPERATION_NOT_SUPPORTED,
      severity: ErrorSeverity.WARNING,
      safeMessage: 'TikTok does not support stories via API',
      context: { platform: 'tiktok', action: 'publishStory', requestId: '', businessId: '' },
      isRecoverable: false,
    });
  }

  public async publishReel(
    pageId: string,
    videoUrl: string,
    caption: string,
    accessToken: string,
    options?: { scheduledPublishTime?: number; title?: string; privacyLevel?: string }
  ): Promise<{ id: string }> {
    return this.publisher.publishReel(pageId, videoUrl, caption, accessToken, options);
  }

  public canHandle(postId: string): boolean {
    return postId.startsWith(TIKTOK_CONSTANTS.PREFIX);
  }

  public async getPostDetails(
    postId: string,
    accessToken: string,
    userId: string,
    account: unknown
  ): Promise<PostDetailResult> {
    const cleanId = this.stripPrefix(postId);
    try {
      const fields =
        'id,title,video_description,duration,cover_image_url,share_url,create_time,like_count,view_count,comment_count,share_count,embed_link';
      const url = `${TIKTOK_CONSTANTS.API_URL}/video/query/?fields=${fields}`;

      const response = await this.client.executeRequest<{ videos: TikTokVideo[] }>(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ filters: { video_ids: [cleanId] } }),
        },
        { action: 'getPostDetails', businessId: cleanId }
      );

      const video = response.videos?.[0];
      if (!video || !isValidTikTokVideo(video)) {
        return { postData: null, found: false };
      }

      const postData = this.mapToDTO(video, cleanId, userId, account as SocialAccountInfo);
      return { postData, found: true };
    } catch (error) {
      return { postData: null, found: false, error: (error as Error).message };
    }
  }

  public async getPosts(
    providerId: string,
    accessToken: string,
    options?: { startDate?: Date; endDate?: Date; includeStats?: boolean }
  ): Promise<{ posts: PlatformRawPost[]; nextCursor?: string }> {
    try {
      let fields =
        'id,title,video_description,duration,cover_image_url,share_url,create_time,like_count,view_count,comment_count,share_count';
      if (options?.includeStats === false) {
        fields = 'id,title,video_description,duration,cover_image_url,share_url,create_time';
      }
      const url = `${TIKTOK_CONSTANTS.API_URL}/video/list/?fields=${fields}`;

      let allVideos: TikTokVideo[] = [];
      let cursor: number | undefined = undefined;
      let hasMore = true;
      let pageCount = 0;
      const MAX_PAGES = 5; // Fetch up to ~100 videos

      while (hasMore && pageCount < MAX_PAGES) {
        const body: any = { max_count: 20 };
        if (cursor !== undefined) {
          body.cursor = cursor;
        }

        const response = await this.client.executeRequest<{
          videos: TikTokVideo[];
          cursor?: number;
          has_more?: boolean;
        }>(
          url,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
            body: JSON.stringify(body),
          },
          { action: 'getPosts', businessId: providerId }
        );

        const videos = response.videos || [];
        if (videos.length === 0) {
          hasMore = false;
        } else {
          allVideos = [...allVideos, ...videos];
          cursor = response.cursor;
          hasMore = response.has_more ?? false;
          if (options?.startDate) {
            const lastVideo = videos[videos.length - 1];
            if (
              lastVideo.create_time &&
              lastVideo.create_time * 1000 < options.startDate.getTime()
            ) {
              hasMore = false;
            }
          }
        }
        pageCount++;
      }

      let posts = allVideos
        .filter((v) => isValidTikTokVideo(v))
        .map((v) => ({
          id: `${TIKTOK_CONSTANTS.PREFIX}${v.id}`,
          content: v.video_description || v.title || '',
          createdAt: v.create_time ? new Date(v.create_time * 1000) : new Date(),
          platform: this.platform.type,
          media: v.cover_image_url
            ? [{ type: 'video', url: v.share_url || '', thumbnailUrl: v.cover_image_url }]
            : undefined,
          like_count: v.like_count || 0,
          comments_count: v.comment_count || 0,
          shares_count: v.share_count || 0,
          view_count: v.view_count || 0,
        }));

      if (options?.startDate) {
        posts = posts.filter((p) => p.createdAt >= options.startDate!);
      }
      if (options?.endDate) {
        posts = posts.filter((p) => p.createdAt <= options.endDate!);
      }
      const uniquePosts = Array.from(new Map(posts.map((item) => [item.id, item])).values());

      return { posts: uniquePosts as PlatformRawPost[], nextCursor: undefined };
    } catch (error) {
      throw error;
    }
  }

  public async getAccountInfo(
    providerId: string,
    accessToken: string
  ): Promise<PlatformAccountProfile> {
    const url = `${TIKTOK_CONSTANTS.API_URL}/user/info/?fields=avatar_url,display_name,username,follower_count`;
    const response = await this.client.executeRequest<any>(
      url,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      { action: 'getAccountInfo', businessId: providerId }
    );

    return {
      id: response.user?.open_id || providerId,
      name: response.user?.display_name,
      username: response.user?.username,
      followersCount: response.user?.follower_count || 0,
      profilePictureUrl: response.user?.avatar_url,
    };
  }

  // UpdatePost and deletePost removed - ISP compliance
  // TikTok API does not support these operations

  public async getInsights(
    _type: InsightType,
    _options: GetInsightsOptions
  ): Promise<InsightData | null> {
    return null;
  }

  public getSupportedInsightTypes(): InsightType[] {
    return ['overview', 'post_insights'];
  }

  private stripPrefix(id: string): string {
    return id.replace(TIKTOK_CONSTANTS.PREFIX, '');
  }

  private validateContentForPublish(command: PublishCommand) {
    const validation = this.validateContent(command.content, command.media);
    if (!validation.isValid) {
      throw new PublishingError(
        { platform: 'tiktok', action: 'publish', requestId: '', businessId: '' },
        validation.reason || 'Invalid content'
      );
    }
  }

  private mapToDTO(
    video: TikTokVideo,
    videoId: string,
    userId: string,
    account: SocialAccountInfo
  ): PostDetailDTO {
    const media = video.cover_image_url
      ? [
        {
          type: 'video' as const,
          url: video.share_url || '',
          thumbnailUrl: video.cover_image_url,
        },
      ]
      : [];

    const likeCount = video.like_count || 0;
    const commentCount = video.comment_count || 0;
    const shareCount = video.share_count || 0;

    return {
      id: `${TIKTOK_CONSTANTS.PREFIX}${videoId}`,
      userId,
      content: video.video_description || video.title || '',
      media: media.length > 0 ? media : undefined,
      mediaType: 'video',
      permaLink: video.share_url,
      status: TIKTOK_CONSTANTS.STATUS.PUBLISHED,
      embedLink: video.embed_link || `https://www.tiktok.com/embed/v2/${videoId}`,
      platform: this.platform.type,
      socialAccountIds: [account.id],
      createdAt: video.create_time ? new Date(video.create_time * 1000) : new Date(),
      account: {
        providerId: account.providerId,
        internalId: account.id,
        name: account.name,
        avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
      },
      engagement: {
        totalReactions: likeCount,
        totalLikes: likeCount,
        totalComments: commentCount,
        totalShares: shareCount,
        totalViews: video.view_count || 0,
      },
      insights: {
        views: video.view_count || 0,
        interactions: likeCount + commentCount + shareCount,
      },
    };
  }
}
