/**
 * InsightsUseCase
 *
 * Application Layer - Use Case cho Insights & Analytics
 * Tích hợp với Platform Adapters (Facebook, Instagram)
 */

import { IAccountsUseCase } from '../accounts/AccountsUseCase';
import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import {
  GetInsightsOptions,
  MetricData,
  InsightType,
  TopContentInsight,
  ContentStatsInsight,
  AudienceInsight,
  OverviewInsight,
  PostInsight,
  ResultsInsight,
  ProfileInsight,
} from '../../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform as PlatformVO } from '../../../domain/value-objects/Platform';
import { SocialAccount } from '../../../types';
import { MetricChartDTO, MetricType, ContentType } from '../../../types/dtos/metric-chart.dto';
import { Platform, toPlatformName } from '../../../types/platform.types';



import { InsightsFetchService } from '../../services/InsightsFetchService';
import { PlatformExecutionService } from '../../services/PlatformExecutionService';

// Import focused UseCases
import { AudienceInsightsUseCase } from './AudienceInsightsUseCase';
import {
  ContentInsightsUseCase,
  TopContent,
  ContentStats,
  ContentStatGroup,
} from './ContentInsightsUseCase';
import { PageInsightsUseCase } from './PageInsightsUseCase';
import { PostInsightsUseCase } from './PostInsightsUseCase';

// DTO interfaces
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
  since?: number; // Unix timestamp
  until?: number; // Unix timestamp
}

export interface IInsightsUseCase {
  getPage(userId: string, accountId: string, options: InsightOptions): Promise<PageInsights>;
  getPost(userId: string, postId: string): Promise<PostInsights>;
  getProfile(userId: string, accountId: string): Promise<ProfileInsights>;
  getVideoAnalytics(userId: string, accountId: string): Promise<VideoAnalytics>;
  getAudienceGrowth(userId: string, accountId: string, period: string): Promise<AudienceGrowth>;
  getPostDistribution(userId: string, accountId: string): Promise<PostDistribution>;
  getTopContent(
    userId: string,
    accountId: string,
    options: TopContentOptions
  ): Promise<TopContent[]>;
  getContentStats(
    userId: string,
    accountId: string,
    options?: InsightOptions
  ): Promise<ContentStats>;
  getInstagramAudience(userId: string, accountId: string): Promise<InstagramAudience>;
  getOverview(
    userId: string,
    accountId: string,
    options?: InsightOptions
  ): Promise<OverviewInsights>;
  getResults(userId: string, accountId: string, options?: InsightOptions): Promise<ResultsInsights>;
  getContent(userId: string, accountId: string): Promise<ContentInsights>;
  getEngagementBreakdown(
    userId: string,
    accountId: string,
    options?: InsightOptions
  ): Promise<import('./ContentInsightsUseCase').EngagementBreakdown>;
  getMetricChart(
    userId: string,
    accountId: string,
    metric: MetricType,
    options?: { since?: number; until?: number; contentType?: ContentType }
  ): Promise<MetricChartDTO>;
}

// Insight DTOs
export interface PageInsights {
  reach: number;
  impressions: number;
  engagement: number;

  // V1 Compatible fields
  views?: number;
  threeSecondViews?: number;
  watchTime?: number;
  newFollows?: number;

  // Trends (percentage change from previous period)
  trends?: Record<string, number>;

  // Daily values for charts
  dailyValues?: Record<string, { date: string; value: number }[]>;

  // Chart-ready data
  chartData?: Record<string, string | number>[];
}

export interface PostInsights {
  postId: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  engagement: number;
}

export interface ProfileInsights {
  id: string;
  name: string;
  username: string;
  about: string;
  avatarUrl: string;
  followersCount: number;
  fanCount: number;
  followingCount: number;
  postCount: number;
  website?: string;
  category?: string;
}

export interface VideoAnalytics {
  totalViews: number;
  avgWatchTime: number;
  completionRate: number;
  topVideos: { id: string; title: string; views: number }[];
}

export interface AudienceGrowth {
  data: { date: string; followers: number; gained: number; lost: number }[];
  totalGrowth: number;
  growthRate: number;
}

export interface PostDistribution {
  byType: Record<string, number>;
  byDay: Record<string, number>;
  byHour: Record<number, number>;
}

// Re-export types from ContentInsightsUseCase for backward compatibility
export type { TopContent, ContentStats, ContentStatGroup };

export interface InstagramAudience {
  demographics: {
    gender: Record<string, number>;
    age: Record<string, number>;
    location: { city: string; count: number }[];
  };
  activeHours: Record<number, number>;
}

export interface OverviewInsights {
  followers: number;
  reach: number;
  engagement: number;
  impressions: number;
  profileViews: number;

  // Additional fields for compatibility
  platform?: string;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;

  // Breakdowns for charts
  breakdowns?: {
    views?: any;
    media_product_type?: any;
    interactions?: any;
    follows?: any;
  };

  // Raw data from adapter
  _raw?: any;
}

// ResultsInsights with MetricData fields (matches domain ResultsInsight)
export interface ResultsInsights {
  views?: MetricData;
  viewers?: MetricData;
  interactions?: MetricData;
  visits?: MetricData;
  followers?: MetricData;
  linkClicks?: MetricData;
  websiteClicks?: MetricData; // Alias for linkClicks
  emailClicks?: MetricData;
  phoneClicks?: MetricData;
  directionClicks?: MetricData;
  period?: any;
}

export interface ContentInsights {
  posts: number;
  stories: number;
  reels: number;
  avgEngagement: number;
}

export class InsightsUseCase implements IInsightsUseCase {
  // Focused UseCases (Delegation)
  private readonly pageInsights: PageInsightsUseCase;
  private readonly contentInsights: ContentInsightsUseCase;
  private readonly postInsights: PostInsightsUseCase;
  private readonly audienceInsights: AudienceInsightsUseCase;

  constructor(
    private readonly insightsFetchService: InsightsFetchService,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {
    // Initialize focused UseCases with InsightsFetchService
    this.pageInsights = new PageInsightsUseCase(
      insightsFetchService,
      accountRepository,
      adapterFactory,
      cache,
      logger
    );
    this.contentInsights = new ContentInsightsUseCase(
      insightsFetchService,
      accountRepository,
      adapterFactory,
      cache,
      logger
    );
    this.postInsights = new PostInsightsUseCase(
      insightsFetchService,
      accountRepository,
      adapterFactory,
      cache,
      logger
    );
    this.audienceInsights = new AudienceInsightsUseCase(
      insightsFetchService,
      accountRepository,
      adapterFactory,
      cache,
      logger
    );
  }

  /**
   * Lấy Facebook/Instagram Page Insights - Delegates to PageInsightsUseCase
   */
  public async getPage(
    userId: string,
    accountId: string,
    options: InsightOptions
  ): Promise<PageInsights> {
    return this.pageInsights.getPage(userId, accountId, options);
  }

  /**
   * Lấy Post Insights - Delegates to PostInsightsUseCase
   */
  public async getPost(userId: string, postId: string): Promise<PostInsights> {
    return this.postInsights.getPost(userId, postId);
  }

  /**
   * Lấy Profile Insights - Delegates to AudienceInsightsUseCase
   */
  public async getProfile(userId: string, accountId: string): Promise<ProfileInsights> {
    return this.audienceInsights.getProfile(userId, accountId);
  }

  public async getVideoAnalytics(userId: string, accountId: string): Promise<VideoAnalytics> {
    return { totalViews: 0, avgWatchTime: 0, completionRate: 0, topVideos: [] };
  }

  public async getAudienceGrowth(
    userId: string,
    accountId: string,
    period: string
  ): Promise<AudienceGrowth> {
    return { data: [], totalGrowth: 0, growthRate: 0 };
  }

  public async getPostDistribution(userId: string, accountId: string): Promise<PostDistribution> {
    return { byType: {}, byDay: {}, byHour: {} };
  }

  public async getTopContent(
    userId: string,
    accountId: string,
    options: TopContentOptions
  ): Promise<TopContent[]> {
    return this.contentInsights.getTopContent(userId, accountId, options);
  }

  public async getContentStats(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<ContentStats> {
    return this.contentInsights.getContentStats(userId, accountId, options);
  }

  public async getInstagramAudience(userId: string, accountId: string): Promise<InstagramAudience> {
    return this.audienceInsights.getAudience(userId, accountId);
  }

  public async getOverview(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<OverviewInsights> {
    return this.pageInsights.getOverview(userId, accountId, options);
  }

  public async getResults(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<ResultsInsights> {
    return this.pageInsights.getResults(userId, accountId, options);
  }

  public async getContent(userId: string, accountId: string): Promise<ContentInsights> {
    return this.contentInsights.getContent(userId, accountId);
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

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

  /**
   * Get metric-specific chart data with breakdowns
   * Delegates to PageInsightsUseCase
   */
  public async getEngagementBreakdown(
    userId: string,
    accountId: string,
    options: InsightOptions = {}
  ): Promise<import('./ContentInsightsUseCase').EngagementBreakdown> {
    return this.contentInsights.getEngagementBreakdown(userId, accountId, options);
  }

  public async getMetricChart(
    userId: string,
    accountId: string,
    metric: MetricType,
    options?: { since?: number; until?: number; contentType?: ContentType }
  ): Promise<MetricChartDTO> {
    return this.pageInsights.getMetricChart(userId, accountId, metric, options);
  }
}
