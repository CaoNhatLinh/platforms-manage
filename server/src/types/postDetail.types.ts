import { Platform as PlatformBase } from './platform.types';
const MS_PER_SECOND = 1000;

export type PostType = 'post' | 'reel' | 'story' | 'scheduled';
export type Platform = PlatformBase;
export type MediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS' | 'STORY';

export interface PostEngagement {
  likes: number;
  comments: number;
  shares: number;
  saves?: number; // Ch? có trên Instagram
}

export interface FacebookReactions {
  like: number;
  love: number;
  wow: number;
  haha: number;
  sad: number;
  angry: number;
}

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
  avgWatchTime?: number; // Milliseconds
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
  avgWatchTime?: number; // Milliseconds
  videoViewTotalTime?: number; // Milliseconds
}

export interface StoryInsights extends BaseInsights {
  exits?: number;
  replies?: number;
  tapsForward?: number;
  tapsBack?: number;
}
export type PostInsights =
  | FacebookPostInsights
  | FacebookReelInsights
  | InstagramPostInsights
  | InstagramReelInsights
  | StoryInsights;

export interface ScheduledPostInfo {
  scheduledTime: string; // ISO date string
  targetPlatforms: Platform[];
  status: 'pending' | 'processing' | 'failed';
  failureReason?: string;
}

export interface PostAccount {
  id: string;
  name: string;
  avatarUrl?: string;
  platform: Platform;
}

export interface PostDetailMediaItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  thumbnailUrl?: string;
}

export interface PostDetailDTO {
  id: string;
  platform: Platform;
  type: PostType;
  mediaType: MediaType;
  content: string;
  caption?: string;
  media?: PostDetailMediaItem[];
  createdAt: string;
  updatedAt?: string;
  account: PostAccount;
  engagement: PostEngagement;
  insights?: PostInsights;
  scheduled?: ScheduledPostInfo;
  link?: string;
  isHidden?: boolean;
  isExpired?: boolean;
}

export interface PostDetailResponse {
  success: boolean;
  data: PostDetailDTO;
  error?: string;
}

export interface GetPostDetailParams {
  id: string;
}

export interface GetPostDetailQuery {
  includeInsights?: boolean; // Default: true
  includeComments?: boolean; // Default: false
}

export interface InsightCardData {
  icon: string; // Lucide icon name
  label: string;
  value: string | number;
  change?: number; // Percentage change
  trend?: 'up' | 'down' | 'neutral';
}

export interface MetricDisplayConfig {
  key: string; // Metric key - s? d?ng string thay vì keyof d? linh ho?t hon
  label: string;
  icon: string;
  formatter?: (value: number) => string;
}
export const FACEBOOK_POST_METRICS: MetricDisplayConfig[] = [
  { key: 'impressions', label: 'Impressions', icon: 'Eye' },
  { key: 'reach', label: 'Reach', icon: 'Users' },
  { key: 'clicks', label: 'Clicks', icon: 'MousePointer' },
  { key: 'engagedUsers', label: 'Engaged Users', icon: 'TrendingUp' },
];

export const INSTAGRAM_POST_METRICS: MetricDisplayConfig[] = [
  { key: 'reach', label: 'Reach', icon: 'Users' },
  { key: 'impressions', label: 'Impressions', icon: 'Eye' },
  { key: 'engagement', label: 'Engagement', icon: 'Activity' },
  { key: 'saved', label: 'Saves', icon: 'Bookmark' },
];

export const REEL_METRICS: MetricDisplayConfig[] = [
  { key: 'plays', label: 'Plays', icon: 'Play' },
  { key: 'reach', label: 'Reach', icon: 'Users' },
  {
    key: 'avgWatchTime',
    label: 'Avg Watch Time',
    icon: 'Clock',
    formatter: (ms: number) => `${(ms / MS_PER_SECOND).toFixed(1)}s`,
  },
  { key: 'totalInteractions', label: 'Interactions', icon: 'Activity' },
];

export const STORY_METRICS: MetricDisplayConfig[] = [
  { key: 'impressions', label: 'Impressions', icon: 'Eye' },
  { key: 'reach', label: 'Reach', icon: 'Users' },
  { key: 'tapsForward', label: 'Taps Forward', icon: 'ArrowRight' },
  { key: 'tapsBack', label: 'Taps Back', icon: 'ArrowLeft' },
  { key: 'exits', label: 'Exits', icon: 'LogOut' },
  { key: 'replies', label: 'Replies', icon: 'MessageCircle' },
];
