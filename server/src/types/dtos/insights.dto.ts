
import { Platform } from '../../types/platform.types';
export type InsightType =
  | 'overview' // Tổng quan account: followers, reach, impressions
  | 'page_content' // Content tab metrics: views, threeSecondViews, watchTime, engagement
  | 'content_stats' // Thống kê content types: posts, reels, stories count
  | 'top_content' // Top performing posts by engagement
  | 'engagement' // Engagement breakdown: reactions, comments, shares
  | 'audience' // Audience demographics: age, gender, location
  | 'reach' // Reach & impressions over time
  | 'post_insights' // Single post metrics
  | 'results' // Page actions: website clicks, contact clicks
  | 'profile'; // Profile static info (about, avatar, etc.)
export interface InsightMetric {
  readonly name: string;
  readonly value: number | string;
  readonly period?: string;
  readonly title?: string;
  readonly description?: string;
  readonly change?: number; // Percentage change vs previous period
}
export interface MetricData {
  readonly value: number;
  readonly trend: number;
  readonly chartData: { date: string; value: number }[];
}
export interface InsightPeriod {
  readonly since: Date;
  readonly until: Date;
  readonly label?: string; // E.g., "Last 7 days"
  readonly days?: number; // Number of days in period
}
export interface ResultsInsight {
  readonly metrics?: Record<string, MetricData>; // V2 Dynamic Structure
  readonly views?: MetricData;
  readonly viewers?: MetricData;
  readonly interactions?: MetricData;
  readonly visits?: MetricData;
  readonly followers?: MetricData;
  readonly linkClicks?: MetricData;
  readonly emailClicks?: MetricData;
  readonly phoneClicks?: MetricData;
  readonly directionClicks?: MetricData;

  readonly period: InsightPeriod;
}
export interface OverviewInsight {
  readonly followers: number;
  readonly followersChange?: number;
  readonly reach: number;
  readonly reachChange?: number;
  readonly impressions?: number;
  readonly impressionsChange?: number;
  readonly engagement: number;
  readonly engagementRate?: number;
  readonly views?: number;
  readonly interactions?: number;
  readonly profileViews?: number;
  readonly likes?: number;
  readonly comments?: number;
  readonly shares?: number;
  readonly saves?: number;
  readonly replies?: number;
  readonly breakdowns?: Record<string, unknown[]>;
  readonly platform?: string;
  readonly visits?: number;
  readonly linkClicks?: number;
  readonly emailClicks?: number;
  readonly phoneClicks?: number;
  readonly directionClicks?: number;
  readonly viewsTrend?: number;
  readonly reachTrend?: number;
  readonly interactionsTrend?: number;
  readonly visitsTrend?: number;
  readonly followsTrend?: number;
  readonly periodSince?: string;
  readonly periodUntil?: string;
  readonly periodDays?: number;
  readonly threeSecondViews?: number;
  readonly watchTime?: number;
  readonly newFollows?: number;
  readonly followsGained?: number;
  readonly followsLost?: number;
  readonly _raw?: {
    views?: number;
    viewsTrend?: number;
    interactions?: number;
    interactionsTrend?: number;
    visits?: number;
    visitsTrend?: number;
    follows?: number;
    followsTrend?: number;
    followsGained?: number;
    followsLost?: number;
    replies?: number;
    repliesTrend?: number;
    threeSecondViews?: number;
    threeSecondViewsTrend?: number;
    watchTime?: number;
    watchTimeTrend?: number;
    periodSince?: string; // ISO date
    periodUntil?: string; // ISO date
    periodDays?: number;
    [key: string]: unknown;
  };
  readonly trends?: Record<string, number>;
  readonly dailyValues?: Record<string, { date: string; value: number }[]>;
  readonly metricCharts?: {
    views?: { date: string; value: number }[];
    interactions?: { date: string; value: number }[];
    threeSecondViews?: { date: string; value: number }[];
    watchTime?: { date: string; value: number }[];
    follows?: { date: string; value: number }[];
    visits?: { date: string; value: number }[];
    reach?: { date: string; value: number }[];
    impressions?: { date: string; value: number }[];
    fromFollowers?: { date: string; value: number }[];
    fromAds?: { date: string; value: number }[];
    organic?: { date: string; value: number }[];
    gained?: { date: string; value: number }[];
    lost?: { date: string; value: number }[];
    [key: string]: { date: string; value: number }[] | undefined;
  };
  readonly chartData?: Record<string, string | number>[];

  readonly period?: InsightPeriod;
}

export interface ContentStatItem {
  readonly label: string;
  readonly type: string;
  readonly value: number;
}

export interface ContentStatGroup {
  readonly items: ContentStatItem[];
  readonly trend: number;
  readonly periodLabel: string;
}
export interface ContentStatsInsight {
  readonly platform: Platform;
  readonly total: number;
  readonly published: ContentStatGroup;
  readonly views: ContentStatGroup;
  readonly interactions: ContentStatGroup;
}

export interface TopPost {
  readonly id: string;
  readonly mediaType: string;
  readonly caption: string;
  readonly thumbnail?: string;
  readonly createdTime: string;
  readonly metrics: {
    readonly views: number;
    readonly likes: number;
    readonly comments: number;
    readonly shares: number;
  };
  readonly engagement?: number;
  readonly reach?: number;
}
export interface TopContentInsight {
  readonly posts: TopPost[];
  readonly sortBy: 'engagement' | 'reach' | 'views';
  readonly period: InsightPeriod;
}
export interface EngagementInsight {
  readonly totalEngagement: number;
  readonly period: InsightPeriod;
  readonly components: {
    readonly likes: number;
    readonly comments: number;
    readonly shares: number;
    readonly saves?: number; // Instagram/Facebook
    readonly replies?: number; // Story replies (Instagram)
    readonly reactions?: number; // Alias for likes (TypeScript compatibility)
  };
  readonly viewsBreakdown?: {
    readonly total: number;
    readonly byContentType: {
      readonly type: 'post' | 'reel' | 'story' | 'video';
      readonly value: number;
    }[];
  };
  readonly platformSpecific?: Record<string, unknown>;
}

export interface AgeGroup {
  readonly range: string; // E.g., "18-24", "25-34"
  readonly percentage: number;
}

export interface GenderBreakdown {
  readonly male: number;
  readonly female: number;
  readonly other?: number;
}

export interface LocationBreakdown {
  readonly name: string;
  readonly count: number;
  readonly percentage: number;
}
export interface AudienceInsight {
  readonly totalFollowers: number;
  readonly ageGroups: AgeGroup[];
  readonly genderBreakdown: GenderBreakdown;
  readonly topCities?: LocationBreakdown[];
  readonly topCountries?: LocationBreakdown[];
}
export interface PostInsight {
  readonly postId: string;
  readonly metrics?: InsightMetric[];
  readonly reach?: number;
  readonly impressions?: number;
  readonly engagement?: number;
  readonly reactions?: number;
  readonly comments?: number;
  readonly shares?: number;
  readonly views?: number; // New V24 Standard
  readonly likes?: number; // Specific reaction type
  readonly saved?: number; // Instagram specific
}
export interface ProfileInsight {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly about?: string;
  readonly avatarUrl?: string;
  readonly followersCount: number;
  readonly fanCount?: number;
  readonly followingCount: number;
  readonly postCount: number;
  readonly website?: string;
  readonly category?: string;
}
export interface ReachInsight {
  readonly metric: string;
  readonly total: number;
  readonly trend: number;
  readonly chartData: { date: string; value: number }[];
  readonly period: InsightPeriod;
  readonly days?: number;
  readonly breakdowns?: {
    readonly id?: string;
    readonly label: string;
    readonly value: number;
    readonly chartData?: { date: string; value: number }[];
  }[];
}
export type InsightData =
  | { type: 'overview'; data: OverviewInsight }
  | { type: 'content_stats'; data: ContentStatsInsight }
  | { type: 'top_content'; data: TopContentInsight }
  | { type: 'engagement'; data: EngagementInsight }
  | { type: 'audience'; data: AudienceInsight }
  | { type: 'post_insights'; data: PostInsight }
  | { type: 'results'; data: ResultsInsight }
  | { type: 'profile'; data: ProfileInsight }
  | { type: 'reach'; data: ReachInsight };

export interface GetInsightsOptions {
  readonly entityId: string; // Account ID or Post ID
  readonly accessToken: string;
  readonly period?: 'day' | 'week' | 'days_28' | 'month' | 'lifetime';
  readonly since?: Date;
  readonly until?: Date;
  readonly limit?: number; // For top_content
  readonly sortBy?: 'engagement' | 'reach' | 'views';
  readonly contentType?: 'all' | 'posts' | 'reels' | 'stories'; // Content filter
  readonly metric?: string; // Specific metric request (e.g. for metric-chart)
}
