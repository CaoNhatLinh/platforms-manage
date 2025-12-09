/**
 * Insights DTOs
 * Data Transfer Objects for analytics/insights
 */

export interface BaseInsightsDTO {
    impressions?: number;
    reach?: number;
}

export interface PostInsightsDTO extends BaseInsightsDTO {
    engagement?: number;
    saves?: number;
    shares?: number;
    likes?: number;
    comments?: number;
    plays?: number;
    totalInteractions?: number;
}

export interface PageInsightsDTO {
    followers?: number;
    followersGrowth?: number;
    reach?: number;
    impressions?: number;
    engagementRate?: number;
    period?: string;
}

export interface FacebookReactionsDTO {
    like: number;
    love: number;
    care: number;
    haha: number;
    wow: number;
    sad: number;
    angry: number;
}

export interface VideoInsightsDTO {
    plays?: number;
    totalViews?: number;
    uniqueViews?: number;
    avgWatchTime?: number;
    completeViews?: number;
}

export interface StoryInsightsDTO extends BaseInsightsDTO {
    exits?: number;
    replies?: number;
    tapsForward?: number;
    tapsBack?: number;
}
