import { ILogger } from '@domain/ports/ILogger';
import { GetInsightsOptions, InsightData, InsightType } from '@domain/ports/IPlatformAdapter';
import { buildMediaFromFacebookPost, determineMediaType } from '@utils/mediaUtils';

import { FB_CONSTANTS } from './constants';
import { FacebookClient } from './FacebookClient';

export class FacebookInsightsProvider {
  constructor(
    private readonly client: FacebookClient,
    private readonly logger: ILogger,
    private readonly baseUrl: string
  ) {}

  public async getInsights(
    type: InsightType,
    options: GetInsightsOptions
  ): Promise<InsightData | null> {
    if (type === 'overview') {
      return this.getPageOverview(options, false);
    }
    if (type === 'results') {
      return this.getPageOverview(options, true);
    }
    if (type === 'reach') {
      return this.getMetricChart(options);
    }
    if (type === 'post_insights') {
      return this.getPostInsights(options);
    }
    if (type === 'top_content') {
      return this.getTopContent(options);
    }
    if (type === 'audience') {
      return this.getAudienceInsights(options);
    }
    if (type === 'profile') {
      return this.getPageProfile(options);
    }
    if (type === 'page_content') {
      return this.getPageContent(options);
    }
    return null;
  }

  private async getAudienceInsights(options: GetInsightsOptions): Promise<InsightData | null> {
    try {
      const metrics = ['page_follows_gender_age', 'page_follows_city', 'page_follows_country'];
      const res: { data: any[] } = await this.client.executeRequest<{ data: any[] }>(
        `${this.baseUrl}/${options.entityId}/insights?metric=${metrics.join(',')}&period=lifetime&access_token=${options.accessToken}`,
        { method: 'GET' },
        { action: 'getAudienceInsights' }
      );

      const getValues = (name: string) =>
        res.data?.find((m) => m.name === name)?.values?.[0]?.value || {};

      const genderAge = getValues('page_follows_gender_age');
      const maleCount = Object.keys(genderAge)
        .filter((k) => k.startsWith('M.'))
        .reduce((s, k) => s + genderAge[k], 0);
      const femaleCount = Object.keys(genderAge)
        .filter((k) => k.startsWith('F.'))
        .reduce((s, k) => s + genderAge[k], 0);
      const total = maleCount + femaleCount || 1;

      const ageGroups = Object.keys(genderAge)
        .reduce((acc: any[], key) => {
          const range = key.split('.')[1];
          const existing = acc.find((a) => a.range === range);
          if (existing) {
            existing.percentage += (genderAge[key] / total) * 100;
          } else {
            acc.push({ range, percentage: (genderAge[key] / total) * 100 });
          }
          return acc;
        }, [])
        .sort((a, b) => a.range.localeCompare(b.range));

      const mapLocation = (name: string) => {
        const val = getValues(name);
        return Object.keys(val)
          .map((k) => ({ name: k, count: val[k], percentage: 0 }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);
      };

      return {
        type: 'audience',
        data: {
          totalFollowers: total,
          ageGroups,
          genderBreakdown: {
            male: (maleCount / total) * 100,
            female: (femaleCount / total) * 100,
          },
          topCities: mapLocation('page_follows_city'),
          topCountries: mapLocation('page_follows_country'),
        },
      };
    } catch (e) {
      this.logger.error('Failed to get audience insights', { metadata: { error: String(e) } });
      return null;
    }
  }

  private async getPageProfile(options: GetInsightsOptions): Promise<InsightData | null> {
    const fields = 'id,name,username,about,followers_count,fan_count,picture{url},website,category';
    const url = `${this.baseUrl}/${options.entityId}?fields=${fields}&access_token=${options.accessToken}`;
    const response: any = await this.client.executeRequest<any>(
      url,
      { method: 'GET' },
      { action: 'getPageProfile' }
    );

    return {
      type: 'profile',
      data: {
        id: response.id,
        name: response.name,
        username: response.username,
        about: response.about,
        avatarUrl: response.picture?.data?.url,
        followersCount: response.followers_count || 0,
        fanCount: response.fan_count || 0,
        followingCount: 0,
        postCount: 0,
        website: response.website,
        category: response.category,
      },
    };
  }

  private async getPostInsights(options: GetInsightsOptions): Promise<InsightData | null> {
    const fetchWithMetric = async (metricName: string) => {
      const metricsUrl = `${this.baseUrl}/${options.entityId}/insights?metric=${metricName}&period=lifetime&access_token=${options.accessToken}`;
      const fieldsUrl = `${this.baseUrl}/${options.entityId}?fields=shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)&access_token=${options.accessToken}`;

      return Promise.all([
        this.client.executeRequest<{ data: any[] }>(
          metricsUrl,
          { method: 'GET' },
          { action: `getPostInsights:metrics:${metricName}` }
        ),
        this.client.executeRequest<any>(
          fieldsUrl,
          { method: 'GET' },
          { action: 'getPostInsights:fields' }
        ),
      ]);
    };

    const mapToInsightData = (
      metricsRes: { data: any[] },
      fieldsRes: any,
      metricName: string
    ): InsightData => {
      const getMetricValue = (name: string) =>
        metricsRes.data?.find((m) => m.name === name)?.values?.[0]?.value || 0;

      const likes = fieldsRes.reactions?.summary?.total_count || 0;
      const comments = fieldsRes.comments?.summary?.total_count || 0;
      const shares = fieldsRes.shares?.count || 0;

      return {
        type: 'post_insights',
        data: {
          postId: options.entityId,
          reach: getMetricValue(metricName),
          impressions: getMetricValue(metricName),
          engagement: likes + comments + shares,
          reactions: likes,
          comments,
          shares,
        },
      };
    };

    try {
      const [metricsRes, fieldsRes] = await fetchWithMetric('post_media_view');
      return mapToInsightData(metricsRes, fieldsRes, 'post_media_view');
    } catch (error: any) {
      const errorMsg = String(error);
      if (
        errorMsg.includes('STORY_MEDIA_VIEW') ||
        errorMsg.includes('PAGE_STORY_IMPRESSIONS_BY_STORY_ID')
      ) {
        this.logger.info('Detected Story ID, retrying with Story metrics', {
          metadata: { entityId: options.entityId },
        });
        try {
          const detailsUrl = `${this.baseUrl}/${options.entityId}?fields=image,full_picture,source,creation_time&access_token=${options.accessToken}`;
          const detailsRes = await this.client.executeRequest<any>(
            detailsUrl,
            { method: 'GET' },
            { action: 'getStoryInsights:details' }
          );

          const imageUrl =
            detailsRes.image?.src || detailsRes.full_picture || detailsRes.source || '';

          return {
            type: 'post_insights',
            data: {
              postId: options.entityId,
              reach: 0,
              impressions: 0,
              engagement: 0,
              reactions: 0,
              comments: 0,
              shares: 0,
              mediaUrl: imageUrl,
              thumbnail: imageUrl,
              media: imageUrl ? [{ type: 'image', url: imageUrl, thumbnailUrl: imageUrl }] : [],
            } as any,
          };
        } catch (retryError) {
          this.logger.warn('Failed to fetch story details', {
            metadata: { error: String(retryError) },
          });
          return null;
        }
      }

      this.logger.error('Failed to fetch post insights', { metadata: { error: errorMsg } });
      return null;
    }
  }

  private async getTopContent(options: GetInsightsOptions): Promise<InsightData | null> {
    const fields =
      'id,message,created_time,shares,reactions.summary(true).limit(0),comments.summary(true).limit(0),attachments{media,type,url,subattachments},insights.metric(post_media_view).period(lifetime)';

    const sinceUnix = options.since ? Math.floor(options.since.getTime() / 1000) : undefined;
    const untilUnix = options.until ? Math.floor(options.until.getTime() / 1000) : undefined;
    const dateParams = `${sinceUnix ? `&since=${sinceUnix}` : ''}${untilUnix ? `&until=${untilUnix}` : ''}`;

    const basicUrl = `${this.baseUrl}/${options.entityId}/posts?fields=${fields}&limit=100${dateParams}&access_token=${options.accessToken}`;

    let allRawPosts: any[] = [];
    let nextUrl: string | undefined = basicUrl;
    let pageCount = 0;
    const MAX_PAGES = 200;

    try {
      while (nextUrl && pageCount < MAX_PAGES) {
        const response: { data: any[]; paging?: { next?: string } } =
          await this.client.executeRequest<{ data: any[]; paging?: { next?: string } }>(
            nextUrl,
            { method: 'GET' },
            { action: `getTopContent:page${pageCount}` }
          );

        const data = response.data || [];
        if (data.length === 0) {
          break;
        }

        allRawPosts = allRawPosts.concat(data);
        nextUrl = response.paging?.next;
        pageCount++;
      }

      const posts = allRawPosts.map((p) => {
        const viewsMetric = p.insights?.data?.find((i: any) => i.name === 'post_media_view');
        const views = viewsMetric?.values?.[0]?.value || 0;
        const likes = p.reactions?.summary?.total_count || 0;
        const comments = p.comments?.summary?.total_count || 0;
        const shares = p.shares?.count || 0;
        const totalEngagement = likes + comments + shares;
        const finalViews = views > 0 ? views : totalEngagement > 0 ? totalEngagement : 0;

        const { media, sharedLink } = buildMediaFromFacebookPost(p);
        const mediaType = determineMediaType(media, { hasSharedLink: !!sharedLink });
        const thumbnail = media[0]?.thumbnailUrl;

        return {
          id: `${FB_CONSTANTS.PREFIX}${p.id}`,
          mediaType,
          caption: p.message || '',
          thumbnail,
          createdTime: p.created_time || new Date().toISOString(),
          metrics: {
            views: finalViews,
            likes,
            comments,
            shares,
          },
          engagement: totalEngagement,
          reach: finalViews,
        };
      });

      const validPosts = posts.filter((p) => {
        const t = new Date(p.createdTime).getTime();
        const s = options.since ? options.since.getTime() : 0;
        const u = options.until ? options.until.getTime() : Date.now();
        return t >= s && t <= u;
      });

      const matchesContentType = (type: string, target?: string) => {
        if (!target || target === 'all') {
          return true;
        }
        if (target === 'reels') {
          return type === 'reel' || type === 'video';
        }
        if (target === 'posts') {
          return type === 'image' || type === 'album' || type === 'link' || type === 'text';
        }
        return true;
      };

      const filteredByType = validPosts.filter((p) =>
        matchesContentType(p.mediaType, options.contentType)
      );

      const sortBy = options.sortBy || 'views';
      filteredByType.sort((a, b) => {
        if (sortBy === 'views') {
          return b.metrics.views - a.metrics.views;
        }
        if (sortBy === 'engagement') {
          return b.engagement - a.engagement;
        }
        if (sortBy === 'reach') {
          return b.reach - a.reach;
        }
        return 0;
      });

      return {
        type: 'top_content',
        data: {
          posts: filteredByType.slice(0, options.limit || 10),
          sortBy,
          period: { since: options.since || new Date(), until: options.until || new Date() },
        },
      };
    } catch (error) {
      this.logger.error('Failed to fetch top content', { metadata: { error: String(error) } });
      return null;
    }
  }

  private async getPageOverview(
    options: GetInsightsOptions,
    includeCharts = true
  ): Promise<InsightData | null> {
    const safeDate = (d: Date | string | number | undefined, def: Date): number => {
      if (!d) {
        return Math.floor(def.getTime() / 1000);
      }
      if (d instanceof Date) {
        return Math.floor(d.getTime() / 1000);
      }
      if (typeof d === 'number') {
        if (d > 100000000000) {
          return Math.floor(d / 1000);
        }
        return Math.floor(d);
      }
      return Math.floor(new Date(d).getTime() / 1000);
    };

    const until = safeDate(options.until, new Date(Date.now() - 86400 * 1000));
    const since = options.since ? safeDate(options.since, new Date()) : until - 30 * 24 * 60 * 60;

    const duration = until - since;
    const prevUntil = since;
    const prevSince = prevUntil - duration;

    let pageMetadata: any = null;
    try {
      pageMetadata = await this.client.executeRequest<any>(
        `${this.baseUrl}/${options.entityId}?fields=fan_count,followers_count,name&access_token=${options.accessToken}`,
        { method: 'GET' },
        { action: 'getPageOverview:metadata' }
      );
    } catch (e) {
      this.logger.warn('Failed to fetch metadata', { metadata: { error: String(e) } });
    }

    const dailyMetrics = [
      'page_post_engagements',
      'page_media_view',
      'page_video_views',
      'page_video_view_time',
      'page_views_total',
      'page_impressions_unique',
      'page_daily_follows_unique',
      'page_total_actions',
    ];

    const fetchPeriodMetrics = async (s: number, u: number, label: string) => {
      const results = await Promise.all(
        dailyMetrics.map((metric) =>
          this.client
            .executeRequest<{ data: any[] }>(
              `${this.baseUrl}/${options.entityId}/insights?metric=${metric}&period=day&since=${s}&until=${u}&access_token=${options.accessToken}`,
              { method: 'GET' },
              { action: `getPageOverview:${label}:${metric}` }
            )
            .then((res) => res)
            .catch(() => ({ data: [] }))
        )
      );
      return results.flatMap((r) => r.data || []);
    };

    const [dailyData, prevDailyData] = await Promise.all([
      fetchPeriodMetrics(since, until, 'current'),
      fetchPeriodMetrics(prevSince, prevUntil, 'previous'),
    ]);

    const lifetimeResults = await Promise.all([
      this.client
        .executeRequest<{ data: any[] }>(
          `${this.baseUrl}/${options.entityId}/insights?metric=page_follows&period=lifetime&access_token=${options.accessToken}`,
          { method: 'GET' },
          { action: `getPageOverview:lifetime:page_follows` }
        )
        .then((res) => res)
        .catch(() => ({ data: [] })),
    ]);
    const lifetimeData = lifetimeResults.flatMap((r) => r.data || []);

    const totalValue = (metricName: string, dataArr: any[]) => {
      const m = dataArr.find((x) => x.name === metricName);
      if (!m?.values) {
        return 0;
      }
      if (m.period === 'lifetime') {
        return m.values[0]?.value || 0;
      }
      return m.values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
    };

    const chartPoints = (metricName: string, dataArr: any[]) => {
      const m = dataArr.find((x) => x.name === metricName);
      return (m?.values || [])
        .map((v: any) => ({
          date: (v.end_time || '').substring(0, 10),
          value: v.value || 0,
        }))
        .sort((a: any, b: any) => a.date.localeCompare(b.date));
    };

    const calcTrend = (curr: number, prev: number) => {
      if (prev === 0) {
        return curr > 0 ? 100 : 0;
      }
      return Number((((curr - prev) / prev) * 100).toFixed(2));
    };

    const mediaViews = totalValue('page_media_view', dailyData);
    const videoViews = totalValue('page_video_views', dailyData);
    const pageInteractions = totalValue('page_post_engagements', dailyData);
    const impressionsUnique = totalValue('page_impressions_unique', dailyData);
    const pageVisits = totalValue('page_views_total', dailyData);
    const videoViewTime = totalValue('page_video_view_time', dailyData);
    const dailyFollows = totalValue('page_daily_follows_unique', dailyData);

    const prevMediaViews = totalValue('page_media_view', prevDailyData);
    const prevVideoViews = totalValue('page_video_views', prevDailyData);
    const prevPageInteractions = totalValue('page_post_engagements', prevDailyData);
    const prevPageVisits = totalValue('page_views_total', prevDailyData);
    const prevVideoViewTime = totalValue('page_video_view_time', prevDailyData);
    const prevDailyFollows = totalValue('page_daily_follows_unique', prevDailyData);

    const dailyClicks = totalValue('page_total_actions', dailyData);
    const prevDailyClicks = totalValue('page_total_actions', prevDailyData);

    let finalViews = 0;
    let finalInteractions = 0;
    let finalClicks = 0;
    let finalPrevViews = 0;
    let finalPrevInteractions = 0;
    let finalPrevClicks = 0;

    if (options.contentType && options.contentType !== 'all') {
      const sinceDate =
        options.since instanceof Date ? options.since : new Date((since - 30 * 86400) * 1000);
      const untilDate = options.until instanceof Date ? options.until : new Date(until * 1000);
      const postStats = await this.calcPostStats(
        sinceDate,
        untilDate,
        options.accessToken,
        options.entityId,
        options.contentType
      );

      if (options.contentType === 'reels') {
        finalViews = videoViews || 0;
        finalPrevViews = prevVideoViews || 0;
        finalInteractions = postStats.totalInteractions;

        finalPrevInteractions = 0;
        finalClicks = 0;
        finalPrevClicks = 0;
      } else {
        finalViews = mediaViews || 0;
        finalPrevViews = prevMediaViews || 0;
        finalInteractions = postStats.totalInteractions;
        finalPrevInteractions = 0;
        finalClicks = 0;
        finalPrevClicks = 0;
      }
    } else {
      finalViews = (mediaViews || 0) + (videoViews || 0);
      finalPrevViews = (prevMediaViews || 0) + (prevVideoViews || 0);

      finalInteractions = pageInteractions;
      finalPrevInteractions = prevPageInteractions;

      finalClicks = dailyClicks;
      finalPrevClicks = prevDailyClicks;
    }

    const finalReach = impressionsUnique || 0;

    let followersCount = totalValue('page_follows', lifetimeData);
    if (!followersCount && pageMetadata) {
      followersCount = pageMetadata.followers_count || pageMetadata.fan_count || 0;
    }

    const viewsTrend = calcTrend(finalViews, finalPrevViews);
    const interactionsTrend =
      finalPrevInteractions > 0 ? calcTrend(finalInteractions, finalPrevInteractions) : 0;
    const visitsTrend = calcTrend(pageVisits, prevPageVisits);
    const followsTrend = calcTrend(dailyFollows, prevDailyFollows); // Trend of "New Follows"
    const watchTimeTrend = calcTrend(videoViewTime, prevVideoViewTime);
    const threeSecondViewsTrend = calcTrend(videoViews, prevVideoViews);
    const clicksTrend = calcTrend(finalClicks, finalPrevClicks);

    const prevReach = totalValue('page_impressions_unique', prevDailyData);
    const reachTrend = calcTrend(finalReach, prevReach);

    let configs: any[] = [];
    const breakdownConfigs = {
      mediaView: [
        {
          type: 'dimension',
          metric: 'page_media_view',
          param: 'is_from_ads',
          id: 'is_from_ads',
          labelMap: { '0': 'Organic', '1': 'Paid' },
        },
        {
          type: 'dimension',
          metric: 'page_media_view',
          param: 'is_from_followers',
          id: 'is_from_followers',
          labelMap: { '1': 'Followers', '0': 'Non-followers' },
        },
      ],
      videoView: [
        {
          type: 'metric',
          metric: 'page_video_views_organic',
          id: 'video_organic',
          label: 'Organic Video',
        },
        { type: 'metric', metric: 'page_video_views_paid', id: 'video_paid', label: 'Paid Video' },
        {
          type: 'metric',
          metric: 'page_video_repeat_views',
          id: 'video_repeat',
          label: 'Repeat Views',
        },
      ],
    };

    if (options.contentType === 'reels') {
      configs = breakdownConfigs.videoView;
    } else {
      configs = breakdownConfigs.mediaView;
    }

    const breakdownsList = await this.fetchDynamicBreakdowns(
      options.entityId,
      options.accessToken,
      Math.floor(since),
      Math.floor(until),
      configs
    );

    const vCharts = chartPoints('page_media_view', dailyData);
    const vvCharts = chartPoints('page_video_views', dailyData);

    let viewsChart = options.contentType === 'reels' ? vvCharts : vCharts;
    if (options.contentType === 'all' && vCharts.length === 0) {
      viewsChart = vvCharts;
    }

    return {
      type: 'overview',
      data: {
        platform: 'facebook',

        metrics: includeCharts
          ? {
              views: { value: finalViews, trend: viewsTrend, chartData: viewsChart },
              viewers: {
                value: finalReach,
                trend: reachTrend,
                chartData: chartPoints('page_impressions_unique', dailyData),
              },
              interactions: {
                value: finalInteractions,
                trend: interactionsTrend,
                chartData: chartPoints('page_post_engagements', dailyData),
              },
              clicks: {
                value: finalClicks,
                trend: clicksTrend,
                chartData: chartPoints('page_total_actions', dailyData),
              },
              visits: {
                value: pageVisits,
                trend: visitsTrend,
                chartData: chartPoints('page_views_total', dailyData),
              },
              follows: {
                value: followersCount,
                trend: followsTrend,
                chartData: chartPoints('page_daily_follows_unique', dailyData),
              },
            }
          : {
              viewers: { value: finalReach, trend: reachTrend },
              interactions: { value: finalInteractions, trend: interactionsTrend },
              clicks: { value: finalClicks, trend: clicksTrend },
              follows: { value: followersCount, trend: followsTrend },
            },

        period: {
          since: new Date(since * 1000).toISOString(),
          until: new Date(until * 1000).toISOString(),
          days: Math.round((until - since) / 86400),
        },
        periodSince: new Date(since * 1000).toISOString(),
        periodUntil: new Date(until * 1000).toISOString(),

        followers: followersCount,
        reach: finalReach,
        engagement: finalInteractions,
        views: finalViews,
        visits: pageVisits,
        threeSecondViews: videoViews,
        watchTime: videoViewTime,

        metricCharts: {
          views: viewsChart,
          interactions: chartPoints('page_post_engagements', dailyData),
          clicks: chartPoints('page_total_actions', dailyData),
          visits: chartPoints('page_views_total', dailyData),
        },
      } as any,
    };
  }

  private async getPageContent(options: GetInsightsOptions): Promise<InsightData | null> {
    const safeDate = (d: Date | string | number | undefined, def: Date): number => {
      if (!d) {
        return Math.floor(def.getTime() / 1000);
      }
      if (d instanceof Date) {
        return Math.floor(d.getTime() / 1000);
      }
      if (typeof d === 'number') {
        if (d > 100000000000) {
          return Math.floor(d / 1000);
        }
        return Math.floor(d);
      }
      return Math.floor(new Date(d).getTime() / 1000);
    };

    const until = safeDate(options.until, new Date(Date.now() - 86400 * 1000));
    const since = options.since ? safeDate(options.since, new Date()) : until - 30 * 24 * 60 * 60;

    const dailyMetrics = [
      'page_post_engagements',
      'page_media_view',
      'page_video_views',
      'page_video_view_time',
    ];

    const fetchMetrics = async (s: number, u: number) => {
      const results = await Promise.all(
        dailyMetrics.map((metric) =>
          this.client
            .executeRequest<{ data: any[] }>(
              `${this.baseUrl}/${options.entityId}/insights?metric=${metric}&period=day&since=${s}&until=${u}&access_token=${options.accessToken}`,
              { method: 'GET' },
              { action: `getPageContent:${metric}` }
            )
            .then((res) => res)
            .catch(() => ({ data: [] }))
        )
      );
      return results.flatMap((r) => r.data || []);
    };

    const dailyData = await fetchMetrics(since, until);

    const totalValue = (metricName: string, dataArr: any[]) => {
      const m = dataArr.find((x) => x.name === metricName);
      if (!m?.values) {
        return 0;
      }
      return m.values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
    };

    const mediaViews = totalValue('page_media_view', dailyData);
    const videoViews = totalValue('page_video_views', dailyData);
    const pageInteractions = totalValue('page_post_engagements', dailyData);
    const videoViewTime = totalValue('page_video_view_time', dailyData);

    let finalViews = 0;
    let finalThreeSecondViews = 0;
    let finalWatchTime = 0;
    const finalEngagement = pageInteractions;

    if (options.contentType === 'reels') {
      finalViews = videoViews;
      finalThreeSecondViews = videoViews;
      finalWatchTime = videoViewTime;
    } else if (options.contentType === 'posts') {
      finalViews = mediaViews;
      finalThreeSecondViews = 0;
      finalWatchTime = 0;
    } else {
      finalViews = mediaViews + videoViews;
      finalThreeSecondViews = videoViews;
      finalWatchTime = videoViewTime;
    }

    return {
      type: 'overview',
      data: {
        platform: 'facebook',
        reach: totalValue('page_impressions_unique', dailyData) || 0,
        impressions: finalViews,
        engagement: finalEngagement,
        views: finalViews,
        threeSecondViews: finalThreeSecondViews,
        watchTime: finalWatchTime,
        periodSince: new Date(since * 1000).toISOString(),
        periodUntil: new Date(until * 1000).toISOString(),
        periodDays: Math.round((until - since) / 86400),
      } as any,
    };
  }

  private async getMetricChart(options: GetInsightsOptions): Promise<InsightData | null> {
    const safeDate = (d: Date | string | number | undefined, def: Date): number => {
      if (!d) {
        return Math.floor(def.getTime() / 1000);
      }
      if (d instanceof Date) {
        return Math.floor(d.getTime() / 1000);
      }
      if (typeof d === 'number') {
        if (d > 100000000000) {
          return Math.floor(d / 1000);
        }
        return Math.floor(d);
      }
      return Math.floor(new Date(d).getTime() / 1000);
    };

    const until = safeDate(options.until, new Date(Date.now() - 86400 * 1000));
    const since = options.since ? safeDate(options.since, new Date()) : until - 30 * 24 * 60 * 60;
    const duration = until - since;

    const prevUntil = since;
    const prevSince = prevUntil - duration;

    const requestedMetric = options.metric || 'views';
    const contentType = options.contentType || 'all';

    const getApiMetric = (metric: string, cType: string): string => {
      if (metric === 'views') {
        return cType === 'reels' ? 'page_video_views' : 'page_media_view';
      }

      const metricApiMap: Record<string, string> = {
        threeSecondViews: 'page_video_views',
        watchTime: 'page_video_view_time',
        interactions: 'page_post_engagements',
        visits: 'page_views_total',
        reach: 'page_impressions_unique',
        follows: 'page_daily_follows_unique',
        clicks: 'page_total_actions',
      };
      return metricApiMap[metric] || 'page_media_view';
    };

    const apiMetric = getApiMetric(requestedMetric, contentType);

    const fetchMetric = async (
      s: number,
      u: number
    ): Promise<{ total: number; chartData: { date: string; value: number }[] }> => {
      try {
        const url = `${this.baseUrl}/${options.entityId}/insights?metric=${apiMetric}&period=day&since=${s}&until=${u}&access_token=${options.accessToken}`;
        const res = await this.client.executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: `getMetricChart:${apiMetric}` }
        );

        if (!res.data || res.data.length === 0) {
          return { total: 0, chartData: [] };
        }

        const metricData = res.data[0];
        let total = 0;
        const chartData: { date: string; value: number }[] = [];

        if (metricData?.values) {
          metricData.values.forEach((v: any) => {
            const date = (v.end_time || '').substring(0, 10);
            const value = Number(v.value) || 0;
            total += value;
            chartData.push({ date, value });
          });
        }

        chartData.sort((a, b) => a.date.localeCompare(b.date));
        return { total, chartData };
      } catch (e) {
        return { total: 0, chartData: [] };
      }
    };

    const [currentData, prevData] = await Promise.all([
      fetchMetric(since, until),
      fetchMetric(prevSince, prevUntil),
    ]);

    const calcTrend = (curr: number, prev: number) => {
      if (prev === 0) {
        return curr > 0 ? 100 : 0;
      }
      return Number((((curr - prev) / prev) * 100).toFixed(2));
    };
    const trend = calcTrend(currentData.total, prevData.total);

    let breakdowns: {
      id?: string;
      label: string;
      value: number;
      chartData?: { date: string; value: number }[];
    }[] = [];

    const breakdownConfigs: Record<string, any[]> = {
      views: [
        {
          type: 'dimension',
          metric: 'page_media_view',
          param: 'is_from_ads',
          id: 'is_from_ads',
          labelMap: { '0': 'Organic', '1': 'Paid' },
        },
        {
          type: 'dimension',
          metric: 'page_media_view',
          param: 'is_from_followers',
          id: 'is_from_followers',
          labelMap: { '1': 'Followers', '0': 'Non-followers' },
        },
      ],
      threeSecondViews: [
        {
          type: 'metric',
          metric: 'page_video_views_organic',
          id: 'video_organic',
          label: 'Organic',
        },
        { type: 'metric', metric: 'page_video_views_paid', id: 'video_paid', label: 'Paid' },
      ],
      interactions: [],
      visits: [],
      reach: [],
      follows: [],
      clicks: [],
    };

    const configs = breakdownConfigs[requestedMetric] || [];
    if (configs.length > 0) {
      breakdowns = await this.fetchDynamicBreakdowns(
        options.entityId,
        options.accessToken,
        since,
        until,
        configs
      );
    }

    const days = Math.round(duration / 86400);

    return {
      type: 'reach',
      data: {
        metric: requestedMetric,
        total: currentData.total,
        trend,
        chartData: currentData.chartData,
        breakdowns: breakdowns.length > 0 ? breakdowns : undefined,
        period: {
          since: new Date(since * 1000),
          until: new Date(until * 1000),
          days,
          label: `${days}d`,
        },
        days,
      },
    };
  }

  private async fetchDynamicBreakdowns(
    entityId: string,
    accessToken: string,
    since: number,
    until: number,
    configs: any[]
  ): Promise<
    { id?: string; label: string; value: number; chartData: { date: string; value: number }[] }[]
  > {
    const breakdowns: any[] = [];
    const toChartData = (data: Record<string, number>) =>
      Object.entries(data)
        .map(([date, value]) => ({ date, value }))
        .sort((a, b) => a.date.localeCompare(b.date));

    const metricConfigs = configs.filter((c) => c.type === 'metric');
    const dimensionConfigs = configs.filter((c) => c.type === 'dimension');
    const promises: Promise<any>[] = [];

    if (metricConfigs.length > 0) {
      const metricNames = Array.from(new Set(metricConfigs.map((c) => c.metric))).join(',');
      if (metricNames) {
        const url = `${this.baseUrl}/${entityId}/insights?metric=${metricNames}&period=day&since=${since}&until=${until}&access_token=${accessToken}`;
        const batchPromise = this.client
          .executeRequest<{ data: any[] }>(
            url,
            { method: 'GET' },
            { action: `fetchDynamicBreakdowns:batch_metrics` }
          )
          .then((res) => {
            if (res.data?.length > 0) {
              metricConfigs.forEach((config) => {
                const metricData = res.data.find((m: any) => m.name === config.metric);
                if (metricData?.values) {
                  const daily: Record<string, number> = {};
                  let total = 0;
                  metricData.values.forEach((v: any) => {
                    const date = (v.end_time || '').substring(0, 10);
                    const value = Number(v.value) || 0;
                    daily[date] = (daily[date] || 0) + value;
                    total += value;
                  });
                  if (total > 0) {
                    breakdowns.push({
                      id: config.id,
                      label: config.label,
                      value: total,
                      chartData: toChartData(daily),
                    });
                  }
                }
              });
            }
          })
          .catch((e) => this.logger.error(`Error batch metrics`, { metadata: { error: String(e) } }, e instanceof Error ? e : undefined));
        promises.push(batchPromise);
      }
    }

    dimensionConfigs.forEach((config) => {
      const url = `${this.baseUrl}/${entityId}/insights?metric=${config.metric}&period=day&since=${since}&until=${until}&breakdown=${config.param}&access_token=${accessToken}`;
      const dimPromise = this.client
        .executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: `fetchDynamicBreakdowns:dimension:${config.param}` }
        )
        .then((res) => {
          if (res.data?.length > 0) {
            const metricData = res.data[0];
            if (metricData?.values) {
              const breakdownDataMap: Record<
                string,
                { total: number; daily: Record<string, number> }
              > = {};
              metricData.values.forEach((v: any) => {
                const date = (v.end_time || '').substring(0, 10);
                const value = Number(v.value) || 0;
                const dimValue = v[config.param];
                const label = config.labelMap?.[dimValue] || dimValue || 'Unknown';
                if (!breakdownDataMap[label]) {
                  breakdownDataMap[label] = { total: 0, daily: {} };
                }
                breakdownDataMap[label].total += value;
                breakdownDataMap[label].daily[date] =
                  (breakdownDataMap[label].daily[date] || 0) + value;
              });
              Object.entries(breakdownDataMap).forEach(([label, data]) => {
                if (data.total > 0) {
                  breakdowns.push({
                    id: config.id,
                    label,
                    value: data.total,
                    chartData: toChartData(data.daily),
                  });
                }
              });
            }
          }
        })
        .catch((e) =>
          this.logger.error(`Error fetching dimension breakdown ${config.param}`, { metadata: { error: String(e) } }, e instanceof Error ? e : undefined)
        );
      promises.push(dimPromise);
    });

    await Promise.all(promises);
    return breakdowns;
  }

  private async calcPostStats(
    since: Date,
    until: Date,
    accessToken: string,
    entityId: string,
    contentType?: string
  ): Promise<{ totalInteractions: number }> {
    const topContent = await this.getTopContent({
      entityId,
      accessToken,
      since,
      until,
      contentType: contentType as any,
      limit: 100,
    });
    if ((topContent?.data as any)?.posts) {
      const sum = (topContent!.data as any).posts.reduce(
        (acc: number, p: any) => acc + (p.engagement || 0),
        0
      );
      return { totalInteractions: sum };
    }
    return { totalInteractions: 0 };
  }
}
