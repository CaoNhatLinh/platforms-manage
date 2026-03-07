import {
  DomainError,
  TokenError,
  RateLimitError,
  PublishingError,
} from '@domain/errors/DomainError';
import { ILogger } from '@domain/ports/ILogger';
import {
  IPlatformAdapter,
  PublishCommand,
  PublishResult,
  PostDetailResult,
  ValidationResult,
  GetInsightsOptions,
  InsightData,
  UpdatePostCommand,
  AccountInfo,
  SocialAccountInfo,
  InsightType,
  EngagementMetrics,
  PlatformRawPost,
  RawStory,
  IPostPublisher,
  IReelPublisher,
  IStoryPublisher,
  IPlatformProfileProvider,
  IInsightProvider,
  IContentValidator,
  IPostManager,
  PostDetailDTO,
  CommentDTO,
  PlatformAccountProfile,
} from '@domain/ports/IPlatformAdapter';
import { DerivedMetricsCalculator } from '@domain/services/DerivedMetricsCalculator';
import { Media } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent } from '@domain/value-objects/PostContent';
import { ScheduledTime } from '@domain/value-objects/ScheduledTime';
import {
  buildMediaFromFacebookPost,
  determineMediaType,
  buildMediaFromStory,
  MediaItem,
} from '@utils/mediaUtils';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

import { META_GRAPH_API } from '@constants';
import { FB_CONSTANTS } from './facebook/constants';
import { FacebookClient } from './facebook/FacebookClient';
import { FacebookHelpers } from './facebook/FacebookHelpers';
import { FacebookInsightsProvider } from './facebook/FacebookInsightsProvider';
import { FacebookPublisher } from './facebook/FacebookPublisher';
import { FacebookRawPost, FacebookAPIResponse } from './facebook/types';

const INSIGHT_CAPABILITIES = {
  FACEBOOK_POST: [
    'post_impressions_unique',
    'post_engaged_users',
    'post_clicks',
    'post_media_view',
  ],
  FACEBOOK_STORY: ['impressions', 'reach', 'replies', 'exits', 'taps_forward', 'taps_back'],
} as const;

export class FacebookAdapter
  implements
  IPlatformAdapter,
  IPostPublisher,
  IReelPublisher,
  IStoryPublisher,
  IPlatformProfileProvider,
  IInsightProvider,
  IContentValidator,
  IPostManager {
  public readonly platform = Platform.facebook();
  private readonly client: FacebookClient;
  private readonly publisher: FacebookPublisher;
  private readonly insightsProvider: FacebookInsightsProvider;
  private readonly metricsCalculator: DerivedMetricsCalculator;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    public readonly baseUrl = META_GRAPH_API.BASE_URL
  ) {
    this.client = new FacebookClient(httpClient, logger, baseUrl);
    this.publisher = new FacebookPublisher(this.client);
    this.insightsProvider = new FacebookInsightsProvider(this.client, logger, baseUrl);
    this.metricsCalculator = new DerivedMetricsCalculator();
  }

  public getCapabilities() {
    return {
      hasStories: true,
      hasReels: true,
      hasInsights: true,
      hasScheduling: true,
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

  public async updatePost(command: UpdatePostCommand): Promise<void> {
    return this.client.updatePost({
      platformPostId: command.platformPostId,
      accessToken: command.accessToken,
      message: command.message,
      isHidden: command.isHidden,
      scheduledTime: command.scheduledTime,
    });
  }

  public async deletePost(postId: string, accessToken: string): Promise<void> {
    return this.client.deletePost(postId, accessToken);
  }

  /**
   * Post comment lên post đã publish (First Comment feature)
   * Sử dụng Facebook Graph API: POST /{post-id}/comments
   */
  public async postComment(
    postId: string,
    message: string,
    accessToken: string
  ): Promise<{ id: string }> {
    try {
      const url = `${this.baseUrl}/${postId}/comments`;
      const response = await this.client.executeRequest<{ id: string }>(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, access_token: accessToken }),
        },
        { action: 'postComment' }
      );
      return { id: response.id };
    } catch (error) {
      throw this.normalizeError(error, 'postComment');
    }
  }

  public validateContent(content: PostContent, media: Media[]): ValidationResult {
    if (content.length() > FB_CONSTANTS.MAX_CONTENT_LENGTH) {
      return { isValid: false, canSkip: false, reason: 'Content exceeds limit' };
    }
    if (content.isEmpty() && media.length === 0 && !content.hasLink()) {
      return { isValid: false, canSkip: false, reason: 'Requires content, media, or link' };
    }
    if (this.hasMixedMedia(media)) {
      return { isValid: false, canSkip: false, reason: 'Mixed video/image not supported' };
    }
    return { isValid: true, canSkip: false, reason: null };
  }

  public canHandle(postId: string): boolean {
    return (
      postId.startsWith(FB_CONSTANTS.PREFIX) || /^\d+$/.test(postId) || /^\d+_\d+$/.test(postId)
    );
  }

  public async getPostDetails(
    postId: string,
    accessToken: string,
    userId: string,
    account: unknown
  ): Promise<PostDetailResult> {
    try {
      const realId = postId.replace(FB_CONSTANTS.PREFIX, '');
      const isStory = realId.startsWith(FB_CONSTANTS.STORY_PREFIX);
      const objectId = isStory ? realId.replace(FB_CONSTANTS.STORY_PREFIX, '') : realId;

      let fields: string;
      if (isStory) {
        fields = 'post_id,status,creation_time,media_type,media_id,url';
      } else {
        fields = this.buildDetailedPostFields();
      }

      const url = `${this.baseUrl}/${objectId}?fields=${fields}&access_token=${accessToken}`;
      const rawData = await this.client.executeRequest<FacebookRawPost>(
        url,
        { method: 'GET' },
        { action: 'getPostDetails' }
      );

      this.logger.info(`[DEBUG] Raw Post Details (ID: ${objectId})`, {
        metadata: {
          reactions: rawData.reactions,
          likes: rawData.likes,
          comments: rawData.comments,
          shares: rawData.shares,
        },
      });

      if (!rawData || (!rawData.id && !rawData.post_id)) {
        return { postData: null, found: false };
      }

      if (isStory && rawData.media_id && !rawData.source) {
        try {
          const mediaFields = rawData.media_type === 'video' ? 'id,source,picture' : 'id,images';
          const mediaUrl = `${this.baseUrl}/${rawData.media_id}?fields=${mediaFields}&access_token=${accessToken}`;
          const mediaData = await this.client.executeRequest<any>(
            mediaUrl,
            { method: 'GET' },
            { action: 'getPostDetails:media' }
          );

          if (mediaData) {
            if (rawData.media_type === 'video') {
              rawData.source = mediaData.source;
              rawData.picture = mediaData.picture;
            } else {
              const imageSource = mediaData.images?.[0]?.source;
              if (imageSource) {
                rawData.source = imageSource;
              }
            }
          }
        } catch (mediaError) {
          this.logger.warn('Failed to fetch Story media details', {
            action: 'getPostDetails',
            platform: 'facebook',
            metadata: { mediaId: rawData.media_id, error: String(mediaError) },
          });
        }
      }

      const postData = await this.mapToDTO(
        rawData,
        userId,
        account as SocialAccountInfo,
        isStory,
        realId
      );
      await this.enrichWithInsights(postData, rawData, objectId, accessToken);

      return { postData, found: true };
    } catch (error) {
      const msg = String(error instanceof Error ? error.message : error);
      if (msg.includes('(#10)')) {
        try {
          const realId = postId.replace(FB_CONSTANTS.PREFIX, '');
          const secureFields =
            'id,message,story,created_time,permalink_url,status_type,is_published,attachments{media,type,url,subattachments,target},shares,likes.summary(true),comments.summary(true)';
          const url = `${this.baseUrl}/${realId}?fields=${secureFields}&access_token=${accessToken}`;
          const rawData = await this.client.executeRequest<FacebookRawPost>(
            url,
            { method: 'GET' },
            { action: 'getPostDetails:fallback' }
          );

          if (rawData?.id) {
            const postData = await this.mapToDTO(rawData, userId, account as SocialAccountInfo);
            return { postData, found: true };
          }
        } catch (fallbackError) { }
      }

      const domainError = this.normalizeError(error, 'getPostDetails');
      return { postData: null, found: false, error: domainError.message };
    }
  }

  public async getPosts(
    providerId: string,
    accessToken: string,
    options?: {
      startDate?: Date;
      endDate?: Date;
      status?: 'published' | 'scheduled';
      limit?: number;
      cursor?: string;
      includeStats?: boolean;
    }
  ): Promise<{ posts: PlatformRawPost[]; nextCursor?: string }> {
    try {
      // Include insights for views - with controlled limit for performance
      // Split fields to allow optimization
      let publishedFields =
        'id,message,story,created_time,is_published,permalink_url,status_type,attachments{media,type,url,subattachments,target},scheduled_publish_time';

      // Only add heavy insight fields if requested (default to true if undefined for backward compatibility,
      // But strict optimization requires passing false)
      if (options?.includeStats !== false) {
        publishedFields +=
          ',shares,reactions.summary(true).limit(0),comments.summary(true).limit(0),insights.metric(post_media_view)';
      }

      const scheduledFields =
        'id,message,story,created_time,is_published,permalink_url,status_type,attachments{media,type,url,subattachments,target},shares,scheduled_publish_time';

      const buildUrl = (edge: string, fieldsToUse: string, applyDateFilters: boolean) => {
        // Use limit from options, or default to 15 for cursor-based pagination
        const defaultLimit = applyDateFilters && options?.startDate ? '100' : '15';
        const limit = options?.limit ? String(options.limit) : defaultLimit;
        const params = new URLSearchParams({
          fields: fieldsToUse,
          limit,
          access_token: accessToken,
        });
        if (applyDateFilters) {
          if (options?.startDate && !isNaN(options.startDate.getTime())) {
            params.append('since', String(Math.floor(options.startDate.getTime() / 1000)));
          }
          if (options?.endDate && !isNaN(options.endDate.getTime())) {
            params.append('until', String(Math.floor(options.endDate.getTime() / 1000)));
          }
        }
        return `${this.baseUrl}/${providerId}/${edge}?${params.toString()}`;
      };

      const promises: Promise<{
        data: FacebookRawPost[];
        paging?: { next?: string; cursors?: { after?: string } };
      }>[] = [];

      // If cursor is provided, use it for pagination
      // Cursor should be the full 'next' URL from paging response
      if (options?.cursor) {
        // Check if cursor is a full URL or just a token
        const isFullUrl =
          options.cursor.startsWith('http://') || options.cursor.startsWith('https://');
        if (isFullUrl) {
          promises.push(
            this.client.executeRequest(
              options.cursor,
              { method: 'GET' },
              { action: 'getPosts:cursor' }
            )
          );
        } else {
          // If cursor is just a token, append it to the base URL
          const edge = options?.status === 'scheduled' ? 'scheduled_posts' : 'posts';
          const fieldsToUse = options?.status === 'scheduled' ? scheduledFields : publishedFields;
          const limit = options?.limit ? String(options.limit) : '15';
          const url = `${this.baseUrl}/${providerId}/${edge}?fields=${fieldsToUse}&limit=${limit}&after=${options.cursor}&access_token=${accessToken}`;
          promises.push(
            this.client.executeRequest(url, { method: 'GET' }, { action: 'getPosts:cursor' })
          );
        }
      } else if (options?.status) {
        const edge = options.status === 'scheduled' ? 'scheduled_posts' : 'posts';
        const fieldsToUse = options.status === 'scheduled' ? scheduledFields : publishedFields;
        promises.push(
          this.client.executeRequest(
            buildUrl(edge, fieldsToUse, true),
            { method: 'GET' },
            { action: 'getPosts' }
          )
        );
      } else {
        promises.push(
          this.client.executeRequest(
            buildUrl('posts', publishedFields, true),
            { method: 'GET' },
            { action: 'getPosts:published' }
          )
        );
        promises.push(
          this.client.executeRequest(
            buildUrl('scheduled_posts', scheduledFields, true),
            { method: 'GET' },
            { action: 'getPosts:scheduled' }
          )
        );
      }

      const responses = await Promise.all(promises);
      const postsData = responses.flatMap((r) => r.data || []);

      // Extract nextCursor from first response
      // Prefer full 'next' URL over cursor token for easier pagination
      const nextCursor = responses[0]?.paging?.next || responses[0]?.paging?.cursors?.after;

      const posts = postsData.map((post, index) => {
        if (index === 0) {
          this.logger.info(`[DEBUG] Raw Post Data (ID: ${post.id})`, {
            metadata: {
              reactions: post.reactions,
              likes: post.likes,
              comments: post.comments,
              shares: post.shares,
            },
          });
        }
        const { media, sharedLink } = buildMediaFromFacebookPost(post as any);
        const mediaType = determineMediaType(media, { hasSharedLink: !!sharedLink });

        const reactionsCount =
          post.reactions?.summary?.total_count || post.likes?.summary?.total_count || 0;
        const commentsCount = post.comments?.summary?.total_count || 0;
        const sharesCount = post.shares?.count || 0;
        const scheduledTime = post.scheduled_publish_time
          ? new Date(post.scheduled_publish_time * 1000)
          : undefined;
        const createdTime = post.created_time
          ? new Date(post.created_time)
          : post.creation_time
            ? new Date(post.creation_time * 1000)
            : new Date();

        // Extract views from insights
        let views = 0;
        if (post.insights?.data) {
          const mediaView = post.insights.data.find((m: any) => m.name === 'post_media_view');
          views = mediaView?.values?.[0]?.value || 0;
        }

        return {
          id: `${FB_CONSTANTS.PREFIX}${post.id || post.post_id || ''}`,
          content: post.message || post.story || '',
          createdAt: createdTime,
          platform: this.platform.type,
          permalink: post.permalink_url,
          media: media.map((m) => ({ type: m.type, url: m.url, thumbnailUrl: m.thumbnailUrl })),
          mediaType,
          like_count: reactionsCount,
          likes: reactionsCount,
          comments_count: commentsCount,
          comments: commentsCount,
          shares_count: sharesCount,
          shares: sharesCount,
          view_count: views,
          views,
          scheduledTime,
          isPublished: post.is_published !== false,
        };
      });

      return { posts, nextCursor };
    } catch (error) {
      throw this.normalizeError(error, 'getPosts');
    }
  }

  public async getStories(providerId: string, accessToken: string): Promise<RawStory[]> {
    try {
      const fields =
        'id,post_id,media_id,created_time,creation_time,status,media_type,media_url,source,full_picture,picture,image,permalink_url';
      const url = `${this.baseUrl}/${providerId}/stories?fields=${fields}&limit=25&access_token=${accessToken}`;
      const response = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'getStories' }
      );

      const stories = response.data || [];

      // --- V1 Logic Port: Fetch media details for stories missing source ---
      const storiesMissingSource = stories.filter(
        (s: any) => s.media_id && !s.source && !s.image?.src && !s.full_picture
      );

      if (storiesMissingSource.length > 0) {
        try {
          const photoIds = storiesMissingSource
            .filter((s: any) => s.media_type !== 'video')
            .map((s: any) => s.media_id);
          const videoIds = storiesMissingSource
            .filter((s: any) => s.media_type === 'video')
            .map((s: any) => s.media_id);

          const mediaMap: Record<string, any> = {};

          if (photoIds.length > 0) {
            // Fetch photos details
            const photosUrl = `${this.baseUrl}/?ids=${photoIds.join(',')}&fields=id,images&access_token=${accessToken}`;
            const photoResponse = await this.client.executeRequest<Record<string, any>>(
              photosUrl,
              { method: 'GET' },
              { action: 'getStories:fetchPhotos' }
            );
            Object.entries(photoResponse).forEach(([id, data]) => {
              mediaMap[id] = { images: data.images };
            });
          }

          if (videoIds.length > 0) {
            // Fetch video details
            const videosUrl = `${this.baseUrl}/?ids=${videoIds.join(',')}&fields=id,source,picture&access_token=${accessToken}`;
            const videoResponse = await this.client.executeRequest<Record<string, any>>(
              videosUrl,
              { method: 'GET' },
              { action: 'getStories:fetchVideos' }
            );
            Object.entries(videoResponse).forEach(([id, data]) => {
              mediaMap[id] = { source: data.source, picture: data.picture };
            });
          }

          // Enrich stories
          for (const story of stories) {
            if (story.media_id && mediaMap[story.media_id]) {
              const mediaData = mediaMap[story.media_id];
              if (story.media_type === 'video') {
                story.source = mediaData.source || story.source;
                story.picture = mediaData.picture || story.picture;
              } else {
                const imageSource = mediaData.images?.[0]?.source;
                if (imageSource) {
                  story.source = imageSource;
                  // Set full_picture as fallback for mapping below
                  story.full_picture = imageSource;
                }
              }
            }
          }
        } catch (enrichError) {
          this.logger.warn('Failed to enrich stories with media details', {
            metadata: { error: String(enrichError) },
          });
        }
      }
      // ------------------------------------------------------------------

      return stories.map((s: any) => {
        const id = s.id || s.post_id || s.media_id || `unknown_${Date.now()}`;
        const mediaSrc = s.source || s.media_url || s.full_picture || s.picture || s.image?.src;
        let publishedAt = new Date();
        if (s.created_time) {
          publishedAt = new Date(s.created_time);
        } else if (s.creation_time) {
          publishedAt = new Date(Number(s.creation_time) * 1000);
        }

        const mediaTypeStr = (s.media_type || '').toLowerCase();
        const mediaType = mediaTypeStr === 'video' ? 'video' : 'image';

        return {
          id: `${FB_CONSTANTS.PREFIX}story_${id}`,
          platform: this.platform.type,
          mediaType,
          mediaUrl: mediaSrc || '',
          thumbnailUrl: mediaType === 'video' ? s.picture || undefined : mediaSrc,
          publishedAt,
          status: s.status?.toLowerCase() || 'published',
        };
      });
    } catch (error) {
      throw this.normalizeError(error, 'getStories');
    }
  }

  public async getAccountInfo(
    providerId: string,
    accessToken: string
  ): Promise<PlatformAccountProfile> {
    const fields = 'id,name,username,fan_count,followers_count,picture{url},about,website,category';
    const url = `${this.baseUrl}/${providerId}?fields=${fields}&access_token=${accessToken}`;
    const response = await this.client.executeRequest<any>(
      url,
      { method: 'GET' },
      { action: 'getAccountInfo' }
    );

    return {
      id: response.id,
      name: response.name,
      username: response.username,
      followersCount: response.followers_count || response.fan_count || 0,
      biography: response.about,
      website: response.website,
      profilePictureUrl: response.picture?.data?.url,
      category: response.category,
    };
  }

  public async getInsights(
    type: InsightType,
    options: GetInsightsOptions
  ): Promise<InsightData | null> {
    try {
      if (type === 'content_stats') {
        return await this.getContentStats(options);
      }

      return await this.insightsProvider.getInsights(type, options);
    } catch (error) {
      const domainError = this.normalizeError(error, 'getInsights');
      if (domainError instanceof TokenError) {
        throw domainError;
      }
      return null;
    }
  }

  public getSupportedInsightTypes(): InsightType[] {
    return [
      'overview',
      'page_content',
      'results',
      'post_insights',
      'top_content',
      'content_stats',
      'audience',
      'profile',
    ];
  }

  private async getContentStats(options: GetInsightsOptions): Promise<InsightData | null> {
    const since = options.since || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const until = options.until || new Date();
    const contentType = options.contentType;

    const currentStats = await this.fetchAggregatedStats(
      since,
      until,
      options.accessToken,
      options.entityId,
      contentType
    );

    const duration = until.getTime() - since.getTime();
    const prevUntil = new Date(since.getTime() - 1);
    const prevSince = new Date(prevUntil.getTime() - duration);

    const prevStats = await this.fetchAggregatedStats(
      prevSince,
      prevUntil,
      options.accessToken,
      options.entityId,
      contentType
    );

    const calcTrend = (curr: number, prev: number) => {
      if (prev === 0) {
        return curr > 0 ? 100 : 0;
      }
      return Math.round(((curr - prev) / prev) * 100);
    };

    const publishedTrend = calcTrend(currentStats.totalCount, prevStats.totalCount);
    const viewsTrend = calcTrend(currentStats.totalViews, prevStats.totalViews);
    const interactionsTrend = calcTrend(
      currentStats.totalInteractions,
      prevStats.totalInteractions
    );

    const makeItems = (sourceStats: any, field: 'count' | 'views' | 'interactions') =>
      [
        { label: 'Photos', type: 'photo', value: sourceStats.photo[field] },
        { label: 'Videos', type: 'video', value: sourceStats.video[field] },
        { label: 'Others', type: 'post', value: sourceStats.other[field] },
      ].filter((i) => i.value > 0);

    const periodLabel = `${since.toLocaleDateString('vi-VN')} - ${until.toLocaleDateString('vi-VN')}`;

    return {
      type: 'content_stats',
      data: {
        platform: 'facebook',
        total: currentStats.totalCount,
        published: {
          items: makeItems(currentStats.breakdown, 'count'),
          trend: publishedTrend,
          periodLabel,
        },
        views: {
          items: makeItems(currentStats.breakdown, 'views'),
          trend: viewsTrend,
          periodLabel,
        },
        interactions: {
          items: makeItems(currentStats.breakdown, 'interactions'),
          trend: interactionsTrend,
          periodLabel,
        },
      },
    };
  }

  private async fetchAggregatedStats(
    since: Date,
    until: Date,
    accessToken: string,
    pageId: string,
    contentType?: string
  ) {
    const fields =
      'id,created_time,attachments{media,type,url,subattachments},insights.metric(post_media_view).period(lifetime),shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)';

    const sinceUnix = Math.floor(since.getTime() / 1000);
    const untilUnix = Math.floor(until.getTime() / 1000);

    const basicUrl = `${this.baseUrl}/${pageId}/posts?fields=${fields}&limit=100&since=${sinceUnix}&until=${untilUnix}&access_token=${accessToken}`;

    let allPosts: any[] = [];
    let nextUrl: string | undefined = basicUrl;
    let pageCount = 0;
    const MAX_PAGES = 50;

    try {
      while (nextUrl && pageCount < MAX_PAGES) {
        const urlToFetch: string = nextUrl;
        const response = await this.client.executeRequest<{
          data: any[];
          paging?: { next?: string };
        }>(urlToFetch, { method: 'GET' }, { action: `getContentStats:fetch` });

        const data = response.data || [];
        if (data.length === 0) {
          break;
        }

        allPosts = allPosts.concat(data);
        nextUrl = response.paging?.next;
        pageCount++;
      }
    } catch (e) {
      this.logger.warn('ContentStats partial fetch failed', { metadata: { error: String(e) } });
    }

    const stats = {
      photo: { count: 0, views: 0, interactions: 0 },
      video: { count: 0, views: 0, interactions: 0 },
      other: { count: 0, views: 0, interactions: 0 },
    };

    let totalCount = 0;
    let totalViews = 0;
    let totalInteractions = 0;

    allPosts.forEach((p) => {
      const { media, sharedLink } = buildMediaFromFacebookPost(p);
      const mType = determineMediaType(media, { hasSharedLink: !!sharedLink });

      if (!this.matchesContentType(mType, contentType)) {
        return;
      }

      let typeKey: 'photo' | 'video' | 'other' = 'other';
      if (mType === 'video') {
        typeKey = 'video';
      } else if (mType === 'image' || mType === 'carousel') {
        typeKey = 'photo';
      } else {
        typeKey = 'other';
      }

      const views =
        p.insights?.data?.find((i: any) => i.name === 'post_media_view')?.values?.[0]?.value || 0;
      const likes = p.reactions?.summary?.total_count || 0;
      const comments = p.comments?.summary?.total_count || 0;
      const shares = p.shares?.count || 0;

      // ✅ Use DerivedMetricsCalculator instead of inline calculation
      const interactions = this.metricsCalculator.calculateEngagement({
        reactions: likes,
        comments,
        shares,
      });

      stats[typeKey].count++;
      stats[typeKey].views += views;
      stats[typeKey].interactions += interactions;

      totalCount++;
      totalViews += views;
      totalInteractions += interactions;
    });

    return { breakdown: stats, totalCount, totalViews, totalInteractions };
  }

  private matchesContentType(mediaType: string, contentType?: string): boolean {
    if (!contentType || contentType === 'all') {
      return true;
    }

    if (contentType === 'posts') {
      return ['text', 'link', 'image', 'carousel'].includes(mediaType);
    }

    if (contentType === 'reels') {
      return mediaType === 'video';
    }

    // 'stories' is handled separately via /stories endpoint
    return true;
  }

  private async mapToDTO(
    fbPost: FacebookRawPost,
    userId: string,
    account: SocialAccountInfo,
    isStory = false,
    realId?: string
  ): Promise<PostDetailDTO> {
    let media: MediaItem[] = [];
    let sharedLink: string | undefined;

    if (isStory) {
      media = buildMediaFromStory(fbPost as any);
    } else {
      const built = buildMediaFromFacebookPost(fbPost as any);
      media = built.media;
      sharedLink = built.sharedLink;
    }

    const isVideo = isStory ? media.some((m) => m.type === 'video') : this.isVideoPost(fbPost);
    const accountInfo = this.mapAccountInfo(account);

    let postType: 'story' | 'reel' | 'post' = 'post';
    if (isStory) {
      postType = 'story';
    }

    const finalId =
      isStory && realId
        ? `${FB_CONSTANTS.PREFIX}${realId}`
        : `${FB_CONSTANTS.PREFIX}${fbPost.id || fbPost.post_id || ''}`;
    const createdAt = fbPost.created_time ? new Date(fbPost.created_time) : new Date();
    const isPublished = isStory ? fbPost.status === 'PUBLISHED' : (fbPost.is_published ?? true);

    const dto: PostDetailDTO = {
      id: finalId,
      userId,
      content: fbPost.message || fbPost.story || '',
      media: media.length > 0 ? media : undefined,
      mediaType: determineMediaType(media, { isReel: isVideo, hasSharedLink: !!sharedLink }),
      permaLink: fbPost.permalink_url || fbPost.url,
      sharedLink,
      status: isPublished ? FB_CONSTANTS.STATUS.PUBLISHED : FB_CONSTANTS.STATUS.SCHEDULED,
      platform: this.platform.type,
      socialAccountIds: [account.id],
      createdAt,
      updatedAt: createdAt,
      account: accountInfo,
      engagement: this.mapEngagement(fbPost),
      comments: this.mapComments(fbPost),
      isHidden: fbPost.is_hidden,
      author: fbPost.from
        ? {
          id: fbPost.from.id,
          name: fbPost.from.name,
          picture: getStableAvatarUrl('facebook_page', fbPost.from.id),
        }
        : undefined,
      type: postType,
    };

    return dto;
  }

  private async enrichWithInsights(
    postData: PostDetailDTO,
    fbPost: FacebookRawPost,
    postId: string,
    accessToken: string
  ): Promise<void> {
    if ((postData.type as string) !== 'story' && postData.engagement.totalViews === 0) {
      try {
        const url = `${this.baseUrl}/${postId}/insights?metric=post_media_view&period=lifetime&access_token=${accessToken}`;
        const res = await this.client.executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: `enrichWithInsights:views:${postData.type}` }
        );
        const val = res.data?.find((m) => m.name === 'post_media_view')?.values?.[0]?.value || 0;
        postData.engagement.totalViews = val;
      } catch (e) {
        this.logger.warn(`Failed to enrich views for ${postData.type}`, {
          metadata: { postId, error: String(e) },
        });
      }
    }

    const totalEng =
      postData.engagement.totalLikes +
      postData.engagement.totalComments +
      postData.engagement.totalShares;
    if ((postData.engagement.totalViews || 0) < totalEng) {
      postData.engagement.totalViews = totalEng;
    }

    const isStory = (postData.type as string) === 'story';
    if (isStory && postData.createdAt) {
      if (Date.now() - postData.createdAt.getTime() < 300000) {
        postData.insightsStatus = 'INSUFFICIENT_DATA';
      }
    }
  }

  private mapAccountInfo(account: SocialAccountInfo): AccountInfo {
    return {
      providerId: account.providerId,
      internalId: account.id,
      name: account.name,
      avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
    };
  }

  private mapEngagement(fbPost: FacebookRawPost): EngagementMetrics {
    const totalReactions = fbPost.reactions?.summary?.total_count || 0;
    const totalComments = fbPost.comments?.summary?.total_count || 0;
    const totalShares = fbPost.shares?.count || 0;

    // Extract insights if available
    const insightsData = (fbPost as any).insights?.data || [];
    const totalClicks =
      insightsData.find((m: any) => m.name === 'post_clicks')?.values?.[0]?.value || 0;
    const totalViews =
      insightsData.find((m: any) => m.name === 'post_media_view')?.values?.[0]?.value || 0;

    return {
      totalReactions,
      totalLikes: fbPost.likes?.summary?.total_count || totalReactions,
      totalComments,
      totalShares,
      totalViews,
      totalClicks,
      totalEngagement: totalReactions + totalComments + totalShares + totalClicks,
    };
  }

  private mapComments(fbPost: FacebookRawPost): CommentDTO[] {
    return (
      fbPost.comments?.data?.map((c) => ({
        id: c.id,
        message: c.message,
        createdAt: new Date(c.created_time),
        author: c.from
          ? {
            id: c.from.id,
            name: c.from.name,
            picture: getStableAvatarUrl('facebook_page', c.from.id),
          }
          : undefined,
      })) || []
    );
  }

  private mapAttachments(data: any[]): any[] {
    return data
      .filter((d) => d.media)
      .map((d) => ({ type: d.media.image ? 'image' : 'video', url: d.media.image?.src || d.url }));
  }

  private isVideoPost(fbPost: FacebookRawPost): boolean {
    const attachType = fbPost.attachments?.data?.[0]?.type?.toLowerCase() || '';
    const isUrlVideo =
      fbPost.permalink_url &&
      (fbPost.permalink_url.includes('/reel/') || fbPost.permalink_url.includes('/videos/'));
    return (
      fbPost.status_type === 'added_video' ||
      attachType === 'video_inline' ||
      attachType === 'video' ||
      !!isUrlVideo
    );
  }

  private buildDetailedPostFields(): string {
    return 'id,message,permalink_url,created_time,status_type,is_published,is_hidden,attachments{media,type,url,subattachments},from,place,shares,likes.summary(true),comments.summary(true),reactions.summary(true).limit(0),insights.metric(post_clicks,post_media_view)';
  }

  private hasMixedMedia(media: Media[]): boolean {
    return media.some((m) => m.isVideo()) && media.some((m) => m.isImage());
  }

  private normalizeError(error: unknown, action: string): DomainError {
    const msg = String(error instanceof Error ? error.message : error).toLowerCase();
    const context = { platform: 'facebook', action, requestId: '', businessId: '' };
    if (msg.includes('token') || msg.includes('190')) {
      return new TokenError(context, true);
    }
    if (msg.includes('limit')) {
      return new RateLimitError(context, 60);
    }
    return new PublishingError(context, msg);
  }
}
