/**
 * ContentInsightsUseCase
 *
 * Focused UseCase for Content analytics: TopContent, ContentStats, MetricChart
 * Handles content-specific insights and performance metrics
 */

import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import {
  GetInsightsOptions,
  InsightType,
  TopContentInsight,
  ContentStatsInsight,
} from '../../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { InsightsFetchService } from '../../services/InsightsFetchService';

// DTOs
export interface InsightOptions {
  period?: string;
  since?: Date;
  until?: Date;
  contentType?: string;
}

export interface TopContentOptions {
  type?: string;
  period?: string;
  limit?: number;
  since?: number;
  until?: number;
}

export interface TopContent {
  id: string;
  mediaType: string;
  caption: string;
  thumbnail?: string;
  createdTime: string;
  metrics: Record<string, number>;
}

export interface ContentStatGroup {
  items: { label: string; type: string; value: number }[];
  trend: number;
  periodLabel: string;
}

export interface ContentStats {
  platform: string;
  total: number;
  published: ContentStatGroup;
  views: ContentStatGroup;
  interactions: ContentStatGroup;
}

export interface ContentInsights {
  posts: number;
  stories: number;
  reels: number;
  avgEngagement: number;
}

export interface EngagementBreakdown {
  totalEngagement: number;
  period: { since: Date; until: Date };
  components: {
    likes: number;
    comments: number;
    shares: number;
    saves?: number;
    replies?: number;
    reactions?: number;
  };
  viewsBreakdown?: {
    total: number;
    byContentType: {
      type: 'post' | 'reel' | 'story' | 'video';
      value: number;
    }[];
  };
}

export class ContentInsightsUseCase {
  constructor(
    private readonly insightsFetchService: InsightsFetchService,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  public async getTopContent(
    userId: string,
    accountId: string,
    options: TopContentOptions
  ): Promise<TopContent[]> {
    const sinceTs = options.since || 'default';
    const untilTs = options.until || 'default';
    const cacheKey = `insights:top:${accountId}:${options.type ?? 'all'}:${sinceTs}:${untilTs}`;

    return this.insightsFetchService.getOrFetchWithCoalescing<TopContent[]>(
      cacheKey,
      3600,
      async () => {
        const insightOptions: Partial<GetInsightsOptions> = {
          since: options.since ? new Date(options.since * 1000) : undefined,
          until: options.until ? new Date(options.until * 1000) : undefined,
          limit: options.limit,
          sortBy: 'views',
          contentType: options.type as any,
        };

        return this.insightsFetchService.fetchInsights<TopContent[], TopContentInsight>(
          userId,
          accountId,
          'top_content',
          () => [],
          (data: TopContentInsight) => {
            return data.posts.map((p) => ({
              id: p.id,
              mediaType: p.mediaType,
              caption: p.caption,
              thumbnail: p.thumbnail,
              createdTime: p.createdTime,
              metrics: p.metrics,
            })) as TopContent[];
          },
          insightOptions
        );
      }
    );
  }

  public async getContentStats(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<ContentStats> {
    return await this.insightsFetchService.fetchInsights<ContentStats, ContentStatsInsight>(
      userId,
      accountId,
      'content_stats',
      () => ({
        platform: 'facebook',
        total: 0,
        published: { items: [], trend: 0, periodLabel: '' },
        views: { items: [], trend: 0, periodLabel: '' },
        interactions: { items: [], trend: 0, periodLabel: '' },
      }),
      (data: ContentStatsInsight) => ({
        platform: data.platform,
        total: data.total,
        published: data.published,
        views: data.views,
        interactions: data.interactions,
      }),
      { ...options } as any
    );
  }

  public async getContent(userId: string, accountId: string): Promise<ContentInsights> {
    return await this.insightsFetchService.fetchInsights<ContentInsights, ContentStatsInsight>(
      userId,
      accountId,
      'content_stats',
      () => ({ posts: 0, stories: 0, reels: 0, avgEngagement: 0 }),
      (data: ContentStatsInsight) => ({
        posts:
          data.published.items.find(
            (p) => p.type === 'post' || p.type === 'photo' || p.type === 'video'
          )?.value || 0,
        stories: data.published.items.find((p) => p.type === 'story')?.value || 0,
        reels: data.published.items.find((p) => p.type === 'reel')?.value || 0,
        avgEngagement: 0,
      })
    );
  }

  public async getEngagementBreakdown(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<EngagementBreakdown> {
    return await this.insightsFetchService.fetchInsights<EngagementBreakdown>(
      userId,
      accountId,
      'engagement',
      // Default fallback
      () => ({
        totalEngagement: 0,
        period: { since: new Date(), until: new Date() },
        components: { likes: 0, comments: 0, shares: 0, saves: 0, replies: 0, reactions: 0 },
        viewsBreakdown: { total: 0, byContentType: [] },
      }),
      // Transformer: map from adapter response to EngagementBreakdown
      (data: any) => ({
        totalEngagement: data.totalEngagement || 0,
        period: data.period,
        components: data.components || {
          likes: data.reactions || 0,
          comments: data.comments || 0,
          shares: data.shares || 0,
          saves: data.saves || 0,
          replies: data.replies || 0,
          reactions: data.reactions || data.components?.likes || 0,
        },
        viewsBreakdown: data.viewsBreakdown,
      }),
      { ...options } as any
    );
  }
}
