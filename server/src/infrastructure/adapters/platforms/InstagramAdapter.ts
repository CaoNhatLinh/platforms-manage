import { DomainError, ValidationError, ErrorCode, ErrorSeverity, PublishingError } from '@domain/errors/DomainError';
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
  PlatformAccountProfile,
  PlatformMediaItem,
  IPostPublisher,
  IReelPublisher,
  IStoryPublisher,
  IPlatformProfileProvider,
  IInsightProvider,
  IContentValidator,
  IPostManager,
} from '@domain/ports/IPlatformAdapter';
import { DerivedMetricsCalculator } from '@domain/services/DerivedMetricsCalculator';
import { Media } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent } from '@domain/value-objects/PostContent';
import { determineMediaType } from '@utils/mediaUtils';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

import { IG_CONSTANTS } from './instagram/constants';
import { InstagramClient } from './instagram/InstagramClient';
import { InstagramHelpers } from './instagram/InstagramHelpers';
import { InstagramInsightsProvider } from './instagram/InstagramInsightsProvider';
import { InstagramPublisher } from './instagram/InstagramPublisher';
import { IgMediaData } from './instagram/types';

export class InstagramAdapter
  implements
  IPlatformAdapter,
  IPostPublisher,
  IReelPublisher,
  IStoryPublisher,
  IPlatformProfileProvider,
  IInsightProvider,
  IContentValidator,
  IPostManager {
  public readonly platform = Platform.instagram();
  private readonly client: InstagramClient;
  private readonly publisher: InstagramPublisher;
  private readonly insightsProvider: InstagramInsightsProvider;
  private readonly metricsCalculator: DerivedMetricsCalculator;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = IG_CONSTANTS.API_URL
  ) {
    this.client = new InstagramClient(httpClient, logger, baseUrl);
    this.publisher = new InstagramPublisher(this.client);
    this.insightsProvider = new InstagramInsightsProvider(this.client, logger, baseUrl);
    this.metricsCalculator = new DerivedMetricsCalculator();
  }

  public getCapabilities() {
    return {
      hasStories: true,
      hasReels: true,
      hasInsights: true,
      hasScheduling: false, // Instagram Graph API doesn't support scheduling
      hasCarousel: true,
    };
  }

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    return this.publisher.publish(command, requestId, businessId);
  }

  public async publishStory(
    pageIdOrUserId: string,
    mediaUrl: string,
    accessToken: string
  ): Promise<{ id: string }> {
    return this.publisher.publishStory(pageIdOrUserId, mediaUrl, accessToken);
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

  public async updatePost(_command: UpdatePostCommand): Promise<void> {
    throw new DomainError({
      code: ErrorCode.OPERATION_NOT_SUPPORTED,
      severity: ErrorSeverity.WARNING,
      safeMessage: 'Instagram post editing not supported',
      context: { platform: 'instagram', action: 'updatePost', requestId: '', businessId: '' },
      isRecoverable: false,
    });
  }

  public async deletePost(_postId: string, _accessToken: string): Promise<void> {
    throw new DomainError({
      code: ErrorCode.OPERATION_NOT_SUPPORTED,
      severity: ErrorSeverity.WARNING,
      safeMessage: 'Instagram does not support deleting posts via API',
      context: { platform: 'instagram', action: 'deletePost', requestId: '', businessId: '' },
      isRecoverable: false,
    });
  }

  /**
   * Post comment lên media đã publish (First Comment feature)
   * Sử dụng Instagram Graph API: POST /{media-id}/comments
   * Chỉ hoạt động với Instagram Business/Creator accounts
   */
  public async postComment(
    mediaId: string,
    message: string,
    accessToken: string
  ): Promise<{ id: string }> {
    try {
      const url = `${this.baseUrl}/${mediaId}/comments`;
      const response = await this.httpClient(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          access_token: accessToken,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new DomainError({
          code: ErrorCode.PLATFORM_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Instagram comment failed: ${JSON.stringify(errorData)}`,
          context: {
            requestId: '',
            businessId: '',
            platform: 'instagram',
            action: 'post_comment',
            metadata: { postId: mediaId, statusCode: response.status, errorData },
            originalError: JSON.stringify(errorData),
          },
          isRecoverable: false,
        });
      }

      const data = await response.json();
      return { id: data.id };
    } catch (error) {
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `Failed to post Instagram comment: ${error instanceof Error ? error.message : String(error)}`,
        context: {
          requestId: '',
          businessId: '',
          platform: 'instagram',
          action: 'post_comment',
          metadata: { postId: mediaId },
          originalError: error instanceof Error ? error.message : String(error),
        },
        isRecoverable: false,
      });
    }
  }

  public validateContent(content: PostContent, media: Media[]): ValidationResult {
    return InstagramHelpers.validateContent(content, media);
  }

  public canHandle(postId: string): boolean {
    return postId.startsWith(IG_CONSTANTS.PREFIX) || /^\d{15,}$/.test(postId);
  }

  public async getPostDetails(
    postId: string,
    accessToken: string,
    userId: string,
    account: unknown
  ): Promise<PostDetailResult> {
    const realId = postId.replace(IG_CONSTANTS.PREFIX, '');
    const isStory = realId.startsWith(IG_CONSTANTS.STORY_PREFIX);
    const objectId = isStory ? realId.replace(IG_CONSTANTS.STORY_PREFIX, '') : realId;

    try {
      let fields: string;
      if (isStory) {
        fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
      } else {
        fields =
          'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_url,thumbnail_url,media_type}';
      }

      const url = `${this.baseUrl}/${objectId}?fields=${fields}&access_token=${accessToken}`;
      const rawData = await this.client.executeRequest<IgMediaData>(
        url,
        { method: 'GET' },
        { action: 'getPostDetails', businessId: objectId }
      );

      if (!rawData?.id) {
        return { postData: null, found: false };
      }

      if (isStory) {
        rawData.media_product_type = 'STORY';
      }

      const postData = this.mapToDTO(rawData, userId, account as SocialAccountInfo);
      await this.enrichWithInsights(postData, rawData, objectId, accessToken);

      return { postData, found: true };
    } catch (error) {
      return {
        postData: null,
        found: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  public async getPosts(
    providerId: string,
    accessToken: string,
    options?: {
      startDate?: Date;
      endDate?: Date;
      status?: 'published' | 'scheduled';
      cursor?: string;
      limit?: number;
      includeStats?: boolean;
    }
  ): Promise<{ posts: PlatformRawPost[]; nextCursor?: string }> {
    try {
      const targetId = (await this.client.resolveIgUserId(providerId, accessToken)) || providerId;
      // Don't request insights in bulk - causes errors for IMAGE posts
      const fields =
        'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_url,thumbnail_url,media_type}';

      let url: string;
      // If cursor is provided, use it for pagination
      if (options?.cursor) {
        const isFullUrl =
          options.cursor.startsWith('http://') || options.cursor.startsWith('https://');
        if (isFullUrl) {
          url = options.cursor;
        } else {
          // If cursor is just a token, append it to the base URL
          const limit = options?.limit ? String(options.limit) : '100';
          url = `${this.baseUrl}/${targetId}/media?fields=${fields}&limit=${limit}&after=${options.cursor}&access_token=${accessToken}`;
        }
      } else {
        const limit = options?.limit ? String(options.limit) : '100';

        // OPTIMIZATION: Use lighter fields if stats are not requested
        let fieldsToUse = fields;
        if (options?.includeStats === false) {
          fieldsToUse =
            'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,children{media_url,thumbnail_url,media_type}';
        }

        url = `${this.baseUrl}/${targetId}/media?fields=${fieldsToUse}&limit=${limit}&access_token=${accessToken}`;

        if (options?.startDate) {
          url += `&since=${Math.floor(options.startDate.getTime() / 1000)}`;
        }
        if (options?.endDate) {
          url += `&until=${Math.floor(options.endDate.getTime() / 1000)}`;
        }
      }

      const response = await this.client.executeRequest<{
        data: IgMediaData[];
        paging?: { next?: string; cursors?: { after?: string } };
      }>(url, { method: 'GET' }, { action: 'getPosts', businessId: targetId });

      const posts = (response.data || []).map((post) => {
        const mediaItems = InstagramHelpers.buildMediaItems(post) as PlatformMediaItem[];

        return {
          id: `${IG_CONSTANTS.PREFIX}${post.id}`,
          content: post.caption || '',
          createdAt: new Date(post.timestamp),
          platform: this.platform.type,
          permalink: post.permalink,
          media: mediaItems,
          mediaType: determineMediaType(mediaItems),
          type: post.media_product_type?.toLowerCase() || 'feed',
          like_count: post.like_count || 0,
          comments_count: post.comments_count || 0,
        };
      });

      // Extract nextCursor - prefer full 'next' URL over cursor token
      const nextCursor = response.paging?.next || response.paging?.cursors?.after;

      return { posts, nextCursor };
    } catch {
      return { posts: [], nextCursor: undefined };
    }
  }

  public async getStories(providerId: string, accessToken: string): Promise<RawStory[]> {
    try {
      const igUserId = await this.client.resolveIgUserId(providerId, accessToken);
      if (!igUserId) {
        return [];
      }

      const fields = 'id,media_type,media_url,thumbnail_url,timestamp';
      const url = `${this.baseUrl}/${igUserId}/stories?fields=${fields}&access_token=${accessToken}`;

      const response = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'getStories' }
      );

      return (response.data || []).map((story: any) => ({
        id: `ig_story_${story.id}`,
        platform: 'instagram',
        mediaType: story.media_type?.toLowerCase() === 'video' ? 'video' : 'image',
        mediaUrl: story.media_url || '',
        thumbnailUrl: story.thumbnail_url || story.media_url || '',
        publishedAt: story.timestamp ? new Date(story.timestamp) : new Date(),
        status: 'published',
      }));
    } catch {
      return [];
    }
  }

  public async getAccountInfo(
    providerId: string,
    accessToken: string
  ): Promise<PlatformAccountProfile> {
    const targetId = (await this.client.resolveIgUserId(providerId, accessToken)) || providerId;
    const fields =
      'id,username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url';
    const url = `${this.baseUrl}/${targetId}?fields=${fields}&access_token=${accessToken}`;

    try {
      const res = await this.client.executeRequest<any>(
        url,
        { method: 'GET' },
        { action: 'getAccountInfo' }
      );
      return {
        id: res.id,
        name: res.name,
        username: res.username,
        biography: res.biography,
        website: res.website,
        followersCount: res.followers_count,
        followingCount: res.follows_count,
        mediaCount: res.media_count,
        profilePictureUrl: res.profile_picture_url,
      };
    } catch {
      return { id: targetId };
    }
  }

  public async getInsights(
    type: InsightType,
    options: GetInsightsOptions
  ): Promise<InsightData | null> {
    if (type === 'top_content') {
      return this.getTopContent(options);
    }
    if (type === 'content_stats') {
      return this.getContentStats(options);
    }

    return this.insightsProvider.getInsights(type, options);
  }

  public getSupportedInsightTypes(): InsightType[] {
    return this.insightsProvider.getSupportedInsightTypes();
  }

  private async getTopContent(options: GetInsightsOptions): Promise<InsightData | null> {
    const dateRange =
      options.since && options.until
        ? {
          startDate: options.since,
          endDate: options.until,
        }
        : undefined;

    const result = await this.getPosts(options.entityId, options.accessToken, dateRange);
    const posts = result.posts; // Extract posts array from result

    const mapped = await Promise.all(
      posts.map(async (p: PlatformRawPost) => {
        const likes = (p as any).like_count || 0;
        const comments = (p as any).comments_count || 0;
        let views = 0;
        let reach = 0;
        let shares = 0;

        try {
          const mediaId = Platform.stripPrefix(p.id);
          const metrics = 'reach,shares';
          const insightsUrl = `${this.baseUrl}/${mediaId}/insights?metric=${metrics}&access_token=${options.accessToken}`;
          const insightsRes = await this.client
            .executeRequest<{
              data: any[];
            }>(insightsUrl, { method: 'GET' }, { action: 'getTopContent:insights' })
            .catch(() => ({ data: [] }));

          if (insightsRes.data) {
            for (const metric of insightsRes.data) {
              if (metric.name === 'reach') {
                reach = metric.values?.[0]?.value || 0;
                if (views === 0) {
                  views = reach;
                }
              } else if (metric.name === 'shares') {
                shares = metric.values?.[0]?.value || 0;
              }
            }
          }
        } catch (insightsError) {
          this.logger?.warn('Failed to fetch insights for post', {
            businessId: p.id,
            action: 'insights_fetch_failed',
            metadata: {
              errorMessage: (insightsError as Error).message,
            },
          });
          // Continue with default values (0) for insights metrics
        }

        const mediaTypeRaw = (p as any).type || 'post';
        let mediaType = 'image';
        if (mediaTypeRaw === 'reels' || mediaTypeRaw === 'reel') {
          mediaType = 'reel';
        } else if (mediaTypeRaw === 'story') {
          mediaType = 'story';
        } else if (p.media?.[0]?.type === 'video') {
          mediaType = 'video';
        }

        return {
          id: p.id,
          mediaType,
          caption: p.content || '',
          thumbnail: p.media?.[0]?.thumbnailUrl || p.media?.[0]?.url,
          createdTime: p.createdAt?.toISOString() || '',
          metrics: { views, likes, comments, shares },
        };
      })
    );

    const sortBy = options.sortBy || 'views';
    mapped.sort((a: any, b: any) => {
      if (sortBy === 'views') {
        return b.metrics.views - a.metrics.views;
      }
      return b.metrics.likes + b.metrics.comments - (a.metrics.likes + a.metrics.comments);
    });

    return {
      type: 'top_content',
      data: {
        posts: mapped.slice(0, options.limit || 10),
        sortBy,
        period: { since: new Date(), until: new Date() },
      },
    };
  }

  private async getContentStats(options: GetInsightsOptions): Promise<InsightData | null> {
    try {
      const { InsightsAggregationService } =
        await import('@domain/services/InsightsAggregationService');
      const aggregationService = new InsightsAggregationService();

      const since = options.since || new Date(Date.now() - 7 * 24 * 3600 * 1000);
      const until = options.until || new Date();
      const periodDuration = until.getTime() - since.getTime();
      const prevSince = new Date(since.getTime() - periodDuration);
      const prevUntil = since;

      const [currentResult, prevResult] = await Promise.all([
        this.getPosts(options.entityId, options.accessToken, { startDate: since, endDate: until }),
        this.getPosts(options.entityId, options.accessToken, {
          startDate: prevSince,
          endDate: prevUntil,
        }),
      ]);

      const currentPosts = currentResult.posts; // Extract posts array
      const prevPosts = prevResult.posts; // Extract posts array

      const mapToRaw = (items: any[]) =>
        items.map((item) => ({
          id: item.id || '',
          type:
            item.type === 'reels' || item.type === 'reel'
              ? 'reel'
              : item.type === 'story'
                ? 'story'
                : item.media?.[0]?.type === 'video'
                  ? 'video'
                  : 'image',
          views: item.views || 0,
          reactions: item.like_count || 0,
          comments: item.comments_count || 0,
          shares: item.shares || 0,
          created_time: item.createdAt?.toISOString(),
        }));

      const currentAggr = aggregationService.aggregateContentStats(mapToRaw(currentPosts));
      const prevAggr = aggregationService.aggregateContentStats(mapToRaw(prevPosts));

      // ✅ Use DerivedMetricsCalculator instead of inline trend calculation
      const periodLabel = `${since.toLocaleDateString()} - ${until.toLocaleDateString()}`;
      const mapToGroup = (curr: any[], prev: any[]) => {
        const currTotal = curr.reduce((a, b) => a + b.count, 0);
        const prevTotal = prev.reduce((a, b) => a + b.count, 0);
        return {
          items: curr.map((i) => ({ label: i.label, type: i.type, value: i.count })),
          trend: this.metricsCalculator.calculateTrend(currTotal, prevTotal),
          periodLabel,
        };
      };

      return {
        type: 'content_stats',
        data: {
          platform: 'instagram',
          total: currentAggr.total,
          published: mapToGroup(currentAggr.published, prevAggr.published),
          views: mapToGroup(currentAggr.views, prevAggr.views),
          interactions: mapToGroup(currentAggr.interactions, prevAggr.interactions),
        },
      };
    } catch (error) {
      this.logger.error('Failed to get IG content stats', {
        action: 'getContentStats',
        platform: 'instagram',
        requestId: '',
        businessId: '',
        metadata: { error: String(error) },
      });
      return null;
    }
  }

  private mapToDTO(
    igMedia: IgMediaData,
    userId: string,
    account: SocialAccountInfo
  ): PostDetailDTO {
    const media = InstagramHelpers.buildMediaItems(igMedia);
    const isVideo = InstagramHelpers.isVideoMedia(igMedia.media_type, igMedia.media_product_type);

    const mediaItems = media as PlatformMediaItem[];
    return {
      id: `${IG_CONSTANTS.PREFIX}${igMedia.id}`,
      userId,
      content: igMedia.caption || '',
      media: mediaItems.length > 0 ? mediaItems : undefined,
      mediaType: determineMediaType(mediaItems, { isReel: isVideo }),
      permaLink: igMedia.permalink,
      status: IG_CONSTANTS.STATUS.PUBLISHED,
      platform: this.platform.type,
      socialAccountIds: [account.id],
      createdAt: new Date(igMedia.timestamp),
      updatedAt: new Date(igMedia.timestamp),
      account: {
        providerId: account.providerId,
        internalId: account.id,
        name: account.name,
        avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
      },
      engagement: {
        totalReactions: igMedia.like_count || 0,
        totalLikes: igMedia.like_count || 0,
        totalComments: igMedia.comments_count || 0,
        totalShares: 0,
        totalViews: 0,
      },
      isReel: isVideo,
    };
  }

  private async enrichWithInsights(
    post: PostDetailDTO,
    media: IgMediaData,
    mediaId: string,
    token: string
  ): Promise<void> {
    const type = InstagramHelpers.getInsightType(media.media_type, media.media_product_type);

    let metricCandidates: string[] = [];

    if (type === 'REELS' || type === 'VIDEO') {
      metricCandidates = ['plays,reach,total_interactions,saved', 'reach,total_interactions,saved'];
    } else if (type === 'STORY') {
      metricCandidates = ['impressions,reach,replies,exits,taps_forward,taps_back'];
    } else {
      metricCandidates = [
        'views,reach,total_interactions,saved',
        'impressions,reach,total_interactions,saved',
        'reach,total_interactions,saved',
      ];
    }

    let insightsMap = new Map<string, number>();

    for (const metrics of metricCandidates) {
      try {
        const url = `${this.baseUrl}/${mediaId}/insights?metric=${metrics}&access_token=${token}`;
        const res = await this.client.executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: 'enrichInsights', businessId: mediaId }
        );

        if (res.data) {
          insightsMap = new Map(res.data.map((m: any) => [m.name, m.values[0]?.value || 0]));
          break;
        }
      } catch (insightsError) {
        this.logger?.debug('Failed to fetch insights with metric set, trying next set', {
          businessId: mediaId,
          action: 'insights_metric_retry',
          metadata: {
            metrics,
            errorMessage: (insightsError as Error).message,
          },
        });
        // Continue to next metric candidate
      }
    }

    const plays = insightsMap.get('plays') || insightsMap.get('video_views') || 0;
    const views = insightsMap.get('views') || insightsMap.get('impressions') || 0;
    const reach = insightsMap.get('reach') || 0;
    const saved = insightsMap.get('saved') || 0;
    const shares = insightsMap.get('shares') || 0;
    const engagement = insightsMap.get('engagement') || insightsMap.get('total_interactions') || 0;
    const replies = insightsMap.get('replies') || 0;

    let finalViews = views;
    if (type === 'REELS' || type === 'VIDEO') {
      finalViews = plays;
    } else if (type === 'STORY') {
      finalViews = views || reach;
    }

    if (!post.engagement) {
      post.engagement = {
        totalReactions: media.like_count || 0,
        totalLikes: media.like_count || 0,
        totalComments: media.comments_count || 0,
        totalShares: 0,
        totalViews: 0,
      };
    }

    post.engagement.totalViews = finalViews;

    if (type === 'STORY') {
      post.engagement.totalComments = replies;
      post.engagement.totalLikes = engagement;
      post.engagement.totalReactions = engagement;
      post.engagement.totalShares = shares;
    } else {
      if (shares > 0) {
        post.engagement.totalShares = shares;
      }
    }

    post.insights = {
      views: finalViews,
      reach,
      engagement: engagement || (media.like_count || 0) + (post.engagement.totalComments || 0),
      saved,
      impressions: views || plays || reach,
      likes: media.like_count || 0,
      comments: post.engagement.totalComments,
    };
  }
}
