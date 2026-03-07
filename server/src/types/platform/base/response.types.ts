
import { Platform as PlatformBase } from '../../platform.types';

export type Platform = PlatformBase;

export type PostStatus = 'published' | 'scheduled' | 'draft' | 'failed' | 'processing';

export type MediaType = 'image' | 'video' | 'carousel' | 'reel' | 'story' | 'text' | 'link';

export type Visibility = 'public' | 'private' | 'friends' | 'followers';

export interface UnifiedMedia {
  id?: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  altText?: string;
  duration?: number;
  dimensions?: {
    width: number;
    height: number;
  };
}

export interface UnifiedAuthor {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  providerId?: string;
}

export interface UnifiedEngagement {
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  views?: number;
  reach?: number;
  impressions?: number;
  engagementRate?: number;
  reactionsBreakdown?: {
    like?: number;
    love?: number;
    care?: number;
    haha?: number;
    wow?: number;
    sad?: number;
    angry?: number;
  };
}

export interface UnifiedInsights {
  period?: {
    since: Date;
    until: Date;
  };
  dailyData?: {
    date: string;
    views: number;
    reach: number;
    engagement: number;
  }[];
  demographics?: {
    ageGender?: Record<string, number>;
    countries?: Record<string, number>;
    cities?: Record<string, number>;
  };
}

export interface UnifiedPost {
  id: string;
  platformPostId?: string;
  platform: Platform;
  content: string;
  media?: UnifiedMedia[];
  mediaType: MediaType;
  permalink?: string;
  sharedLink?: string;
  status: PostStatus;
  visibility?: Visibility;
  isReel?: boolean;
  isStory?: boolean;
  author?: UnifiedAuthor;
  engagement?: UnifiedEngagement;
  scheduledTime?: Date;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt?: Date;
}

export interface UnifiedPostDetail extends UnifiedPost {
  insights?: UnifiedInsights;
  recentComments?: {
    id: string;
    text: string;
    authorName: string;
    authorAvatar?: string;
    createdAt: Date;
    likeCount?: number;
  }[];
  rawData?: Record<string, unknown>;
}

export function isUnifiedPost(obj: unknown): obj is UnifiedPost {
  if (!obj || typeof obj !== 'object') {
    return false;
  }
  const post = obj as Record<string, unknown>;
  return (
    typeof post.id === 'string' &&
    typeof post.platform === 'string' &&
    typeof post.content === 'string' &&
    ['facebook', 'instagram', 'tiktok', 'google'].includes(post.platform)
  );
}

export function isUnifiedPostDetail(obj: unknown): obj is UnifiedPostDetail {
  if (!isUnifiedPost(obj)) {
    return false;
  }
  return true; // UnifiedPostDetail extends UnifiedPost
}

export function hasEngagement(post: UnifiedPost): boolean {
  return (
    post.engagement !== undefined &&
    ((post.engagement.likes ?? 0) > 0 ||
      (post.engagement.comments ?? 0) > 0 ||
      (post.engagement.views ?? 0) > 0)
  );
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  nextCursor?: string;
}

export interface AdapterError {
  code: string;
  message: string;
  platform: Platform;
  statusCode?: number;
  retryable?: boolean;
  originalError?: unknown;
}

export interface AdapterResult<T> {
  success: boolean;
  data?: T;
  error?: AdapterError;
}
