/**
 * PageInsightsUseCase
 *
 * Focused UseCase for Page-level insights: Overview, Results
 * Extracted from monolithic InsightsUseCase (SRP compliance)
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import {
  GetInsightsOptions,
  InsightType,
  OverviewInsight,
  ResultsInsight,
} from '../../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform as PlatformVO } from '../../../domain/value-objects/Platform';
import { SocialAccount } from '../../../types';
import type { MetricType, ContentType, MetricChartDTO } from '../../../types/dtos/metric-chart.dto';
import { toPlatformName } from '../../../types/platform.types';
import { InsightsFetchService } from '../../services/InsightsFetchService';
import { PlatformExecutionService } from '../../services/PlatformExecutionService';

// DTOs
export interface InsightOptions {
  period?: string;
  since?: Date;
  until?: Date;
  contentType?: string;
}

export interface PageInsights {
  reach: number;
  impressions: number;
  engagement: number;
  views?: number;
  threeSecondViews?: number;
  watchTime?: number;
  newFollows?: number;
  trends?: Record<string, number>;
  dailyValues?: Record<string, { date: string; value: number }[]>;
  chartData?: Record<string, string | number>[];
}

export interface OverviewInsights {
  followers: number;
  reach: number;
  engagement: number;
  impressions: number;
  profileViews: number;
  views?: number;
  platform?: string;
  _raw?: any;
}

export type ResultsInsights = ResultsInsight;

export class PageInsightsUseCase {
  constructor(
    private readonly insightsFetchService: InsightsFetchService,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  /**
   * Get Page-level insights (V1 compatible)
   */
  public async getPage(
    userId: string,
    accountId: string,
    options: InsightOptions
  ): Promise<PageInsights> {
    const sinceTs = options.since?.getTime() || 'default';
    const untilTs = options.until?.getTime() || 'default';
    const typeKey = options.contentType || 'all';
    const cacheKey = `insights:page:${accountId}:${options.period ?? 'day'}:${typeKey}:${sinceTs}:${untilTs}`;

    return this.insightsFetchService.getOrFetchWithCoalescing<PageInsights>(
      cacheKey,
      3600,
      async () => {
        return this.insightsFetchService.fetchInsights<PageInsights, OverviewInsight>(
          userId,
          accountId,
          'page_content',
          () => this.emptyPageInsights(),
          (data: OverviewInsight) => ({
            reach: data.reach ?? 0,
            impressions: data.views ?? data.impressions ?? 0,
            engagement: data.engagement ?? 0,
            views: data.views ?? data.impressions ?? 0,
            ...(data.threeSecondViews !== undefined && { threeSecondViews: data.threeSecondViews }),
            ...(data.watchTime !== undefined && { watchTime: data.watchTime }),
            ...(data.newFollows !== undefined && { newFollows: data.newFollows }),
            trends: data.trends,
            dailyValues: data.dailyValues,
            chartData: data.chartData,
          }),
          options as Partial<GetInsightsOptions>
        );
      }
    );
  }

  /**
   * Get Overview insights
   */
  public async getOverview(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<OverviewInsights> {
    this.logger.info('[UseCase] getOverview called', { userId, accountId });

    return this.insightsFetchService.fetchInsights<OverviewInsights, OverviewInsight>(
      userId,
      accountId,
      'overview',
      () => ({ followers: 0, reach: 0, engagement: 0, impressions: 0, profileViews: 0 }),
      (data: OverviewInsight) => {
        const rawData = data as any;
        this.logger.info('[UseCase] getOverview raw data received:', {
          metadata: {
            views: rawData.views,
            visits: rawData.visits,
            profileViews: data.profileViews,
            platform: rawData.platform,
            hasRaw: !!data._raw,
          },
        });

        return {
          followers: data.followers,
          reach: data.reach,
          engagement: data.engagement,
          impressions: data.impressions ?? 0,
          profileViews: data.profileViews ?? rawData.visits ?? 0,
          views: rawData.views,
          platform: rawData.platform,
          _raw: data,
        };
      },
      options as Partial<GetInsightsOptions>
    );
  }

  /**
   * Get Results insights
   */
  public async getResults(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<ResultsInsights> {
    return await this.insightsFetchService.fetchInsights<ResultsInsights>(
      userId,
      accountId,
      'results',
      () => {
        const empty = { value: 0, trend: 0, chartData: [] };
        return {
          views: empty,
          viewers: empty,
          interactions: empty,
          visits: empty,
          followers: empty,
          linkClicks: empty,
          emailClicks: empty,
          phoneClicks: empty,
          directionClicks: empty,
          period: { since: new Date(), until: new Date() },
        };
      },
      (data: any) => {
        // [MODIFIED] Nếu adapter đã trả về metrics structure, pass-through luôn
        if (data.metrics) {
          return {
            metrics: data.metrics,
            period: {
              since: new Date(data.periodSince || data.period?.since || Date.now()),
              until: new Date(data.periodUntil || data.period?.until || Date.now()),
            },
          } as ResultsInsight;
        }

        // Fallback: Build MetricData from flat value + trend + charts
        const mkMetric = (valKey: string, trendKey: string, chartKey: string) => ({
          value: data[valKey] || 0,
          trend: data[trendKey] || 0,
          chartData: data.metricCharts?.[chartKey] || [],
        });

        return {
          views: mkMetric('views', 'viewsTrend', 'views'),
          viewers: mkMetric('reach', 'reachTrend', 'reach'),
          interactions: mkMetric('engagement', 'interactionsTrend', 'interactions'),
          visits: mkMetric('visits', 'visitsTrend', 'visits'),
          followers: mkMetric('followers', 'followsTrend', 'follows'),
          linkClicks: mkMetric('linkClicks', 'linkClicksTrend', 'linkClicks'),
          emailClicks: mkMetric('emailClicks', 'emailClicksTrend', 'emailClicks'),
          phoneClicks: mkMetric('phoneClicks', 'phoneClicksTrend', 'phoneClicks'),
          directionClicks: mkMetric('directionClicks', 'directionClicksTrend', 'directionClicks'),
          period: {
            since: new Date(data.periodSince || Date.now()),
            until: new Date(data.periodUntil || Date.now()),
          },
        };
      },
      options as Partial<GetInsightsOptions>
    );
  }

  // ============ PRIVATE HELPERS ============

  private emptyPageInsights(): PageInsights {
    return { reach: 0, impressions: 0, engagement: 0, views: 0 };
  }

  /**
   * Get metric-specific chart data with breakdowns
   * Platform-agnostic metric visualization endpoint
   */
  public async getMetricChart(
    userId: string,
    accountId: string,
    metric: MetricType,
    options?: { since?: number; until?: number; contentType?: ContentType }
  ): Promise<MetricChartDTO> {
    const sinceTs = options?.since || 'default';
    const untilTs = options?.until || 'default';
    const typeKey = options?.contentType || 'all';
    const cacheKey = `insights:metric-chart:${accountId}:${metric}:${typeKey}:${sinceTs}:${untilTs}`;

    return this.insightsFetchService.getOrFetchWithCoalescing<MetricChartDTO>(
      cacheKey,
      1800,
      async () => {
        return this.insightsFetchService.fetchInsights<MetricChartDTO>(
          userId,
          accountId,
          'reach', // Gọi đúng type để delegate sang provider.getMetricChart()
          () => ({
            metric,
            total: 0,
            chartData: [],
            period: { since: '', until: '', days: 0 },
          }),
          // Provider getMetricChart() trả về ReachInsight format trực tiếp
          // { metric, total, trend, chartData, breakdowns, period }
          (data: any) => {
            // Data từ provider đã có đúng format, chỉ cần map
            return {
              metric: data.metric || metric,
              total: data.total || 0,
              trend: data.trend || 0,
              chartData: data.chartData || [],
              breakdowns: data.breakdowns,
              period: {
                since:
                  data.period?.since instanceof Date
                    ? data.period.since.toISOString()
                    : data.period?.since || new Date().toISOString(),
                until:
                  data.period?.until instanceof Date
                    ? data.period.until.toISOString()
                    : data.period?.until || new Date().toISOString(),
                days: data.period?.days || data.days || 0,
              },
            };
          },
          { ...options, metric } as Partial<GetInsightsOptions>
        );
      }
    );
  }

  private async getAccountWithToken(
    accountId: string,
    userId: string
  ): Promise<SocialAccount | null> {
    const account = await this.accountRepository.findById(accountId);
    if (!account || account.userId !== userId || !account.accessToken) {
      return null;
    }
    return account;
  }

  private buildMetricBreakdowns(
    metric: MetricType,
    data: OverviewInsight,
    contentType = 'posts'
  ): MetricChartDTO['breakdowns'] {
    const getKeys = () => {
      if (metric === 'views') {
        return contentType === 'reels'
          ? ['video_organic', 'video_paid', 'video_repeat']
          : ['is_from_ads', 'is_from_followers'];
      }
      if (metric === 'watchTime') {
        return [];
      }
      if (metric === 'threeSecondViews') {
        // Có thể dùng giống views của video nếu muốn, hoặc empty theo yêu cầu user
        return [];
      }

      // Default mappings
      const commonMap: Record<string, string[]> = {
        reach: ['reach_by_product', 'media_product_type'],
        engagement: ['engagement_by_type'],
        interactions: ['interaction_type'],
        follows: ['follow_source'],
      };
      return commonMap[metric] || [];
    };

    const relatedBreakdownKeys = getKeys();

    // 1. New Format: Flat Array of Breakdown Items
    if (Array.isArray(data.breakdowns)) {
      const filtered = data.breakdowns.filter((item: any) => {
        // Keep item if it has no ID (legacy/generic/global) OR if its ID is in the related list
        return !item.id || relatedBreakdownKeys.includes(item.id);
      });
      return filtered.length > 0 ? (filtered as any) : undefined;
    }

    // 2. Legacy Format: Object with Breakdown Keys
    const breakdowns: any = {};
    if (data.breakdowns && typeof data.breakdowns === 'object') {
      Object.keys(data.breakdowns).forEach((key) => {
        // Check if key is in related map
        if (relatedBreakdownKeys.includes(key) && Array.isArray((data.breakdowns as any)[key])) {
          breakdowns[key] = (data.breakdowns as any)[key];
        }
      });
    }

    return Object.keys(breakdowns).length > 0
      ? (breakdowns as MetricChartDTO['breakdowns'])
      : undefined;
  }
}
