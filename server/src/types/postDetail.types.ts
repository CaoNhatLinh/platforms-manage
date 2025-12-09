/**
 * Types cho Post Detail Modal Feature
 * Định nghĩa các interface cho API response và data structures
 */

// ============================================
// BASE TYPES
// ============================================

export type PostType = 'post' | 'reel' | 'story' | 'scheduled';
export type Platform = 'facebook' | 'instagram';
export type MediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS' | 'STORY';

// ============================================
// ENGAGEMENT TYPES
// ============================================

export interface PostEngagement {
    likes: number;
    comments: number;
    shares: number;
    saves?: number; // Chỉ có trên Instagram
}

export interface FacebookReactions {
    like: number;
    love: number;
    wow: number;
    haha: number;
    sad: number;
    angry: number;
}

// ============================================
// INSIGHTS TYPES
// ============================================

export interface BaseInsights {
    impressions?: number;
    reach?: number;
}

export interface FacebookPostInsights extends BaseInsights {
    clicks?: number;
    engagedUsers?: number;
    reactions?: FacebookReactions;
}

export interface FacebookReelInsights extends BaseInsights {
    totalVideoViews?: number;
    uniqueVideoViews?: number;
    avgWatchTime?: number; // milliseconds
    completeViews?: number;
    plays?: number;
    retention?: number[]; // Percentage at each timestamp
}

export interface InstagramPostInsights extends BaseInsights {
    engagement?: number;
    saved?: number;
}

export interface InstagramReelInsights extends BaseInsights {
    plays?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    saved?: number;
    totalInteractions?: number;
    avgWatchTime?: number; // milliseconds
    videoViewTotalTime?: number; // milliseconds
}

export interface StoryInsights extends BaseInsights {
    exits?: number;
    replies?: number;
    tapsForward?: number;
    tapsBack?: number;
}

// Union type cho tất cả insights
export type PostInsights =
    | FacebookPostInsights
    | FacebookReelInsights
    | InstagramPostInsights
    | InstagramReelInsights
    | StoryInsights;

// ============================================
// SCHEDULED POST TYPES
// ============================================

export interface ScheduledPostInfo {
    scheduledTime: string; // ISO date string
    targetPlatforms: Platform[];
    status: 'pending' | 'processing' | 'failed';
    failureReason?: string;
}

// ============================================
// ACCOUNT TYPES
// ============================================

export interface PostAccount {
    id: string;
    name: string;
    avatarUrl?: string;
    platform: Platform;
}

// ============================================
// MEDIA TYPES
// ============================================

export interface MediaItem {
    id: string;
    url: string;
    type: 'image' | 'video';
    thumbnailUrl?: string;
}

// ============================================
// MAIN POST DETAIL DTO
// ============================================

export interface PostDetailDTO {
    // Identifiers
    id: string;
    platform: Platform;
    type: PostType;
    mediaType: MediaType;

    // Content
    content: string;
    caption?: string;

    // Media
    mediaUrl?: string;
    mediaUrls?: string[];
    thumbnailUrl?: string;
    mediaItems?: MediaItem[];

    // Timestamps
    createdAt: string;
    updatedAt?: string;

    // Account Info
    account: PostAccount;

    // Engagement (luôn có cho published posts)
    engagement: PostEngagement;

    // Insights (platform-specific, nullable)
    insights?: PostInsights;

    // Scheduled Info (chỉ cho scheduled posts)
    scheduled?: ScheduledPostInfo;

    // External link
    permalinkUrl?: string;

    // Additional metadata
    isHidden?: boolean;
    isExpired?: boolean;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface PostDetailResponse {
    success: boolean;
    data: PostDetailDTO;
    error?: string;
}

// ============================================
// REQUEST TYPES
// ============================================

export interface GetPostDetailParams {
    id: string;
}

export interface GetPostDetailQuery {
    includeInsights?: boolean; // Default: true
    includeComments?: boolean; // Default: false
}

// ============================================
// HELPER TYPES cho Frontend
// ============================================

export interface InsightCardData {
    icon: string; // Lucide icon name
    label: string;
    value: string | number;
    change?: number; // Percentage change
    trend?: 'up' | 'down' | 'neutral';
}

export interface MetricDisplayConfig {
    key: string; // Metric key - sử dụng string thay vì keyof để linh hoạt hơn
    label: string;
    icon: string;
    formatter?: (value: number) => string;
}

// Config cho từng loại post
export const FACEBOOK_POST_METRICS: MetricDisplayConfig[] = [
    { key: 'impressions', label: 'Impressions', icon: 'Eye' },
    { key: 'reach', label: 'Reach', icon: 'Users' },
    { key: 'clicks', label: 'Clicks', icon: 'MousePointer' },
    { key: 'engagedUsers', label: 'Engaged Users', icon: 'TrendingUp' }
];

export const INSTAGRAM_POST_METRICS: MetricDisplayConfig[] = [
    { key: 'reach', label: 'Reach', icon: 'Users' },
    { key: 'impressions', label: 'Impressions', icon: 'Eye' },
    { key: 'engagement', label: 'Engagement', icon: 'Activity' },
    { key: 'saved', label: 'Saves', icon: 'Bookmark' }
];

export const REEL_METRICS: MetricDisplayConfig[] = [
    { key: 'plays', label: 'Plays', icon: 'Play' },
    { key: 'reach', label: 'Reach', icon: 'Users' },
    {
        key: 'avgWatchTime', label: 'Avg Watch Time', icon: 'Clock',
        formatter: (ms: number) => `${(ms / 1000).toFixed(1)}s`
    },
    { key: 'totalInteractions', label: 'Interactions', icon: 'Activity' }
];

export const STORY_METRICS: MetricDisplayConfig[] = [
    { key: 'impressions', label: 'Impressions', icon: 'Eye' },
    { key: 'reach', label: 'Reach', icon: 'Users' },
    { key: 'tapsForward', label: 'Taps Forward', icon: 'ArrowRight' },
    { key: 'tapsBack', label: 'Taps Back', icon: 'ArrowLeft' },
    { key: 'exits', label: 'Exits', icon: 'LogOut' },
    { key: 'replies', label: 'Replies', icon: 'MessageCircle' }
];
