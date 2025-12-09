/**
 * Instagram-specific Types
 */

export interface InstagramBusinessAccount {
    id: string;
    username: string;
    name?: string;
    profile_picture_url?: string;
    followers_count?: number;
    media_count?: number;
}

export interface InstagramMedia {
    id: string;
    caption?: string;
    media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
    media_product_type?: 'REELS' | 'FEED' | 'STORY';
    media_url?: string;
    thumbnail_url?: string;
    permalink?: string;
    timestamp: string;
    like_count?: number;
    comments_count?: number;
    children?: {
        data: Array<{
            id: string;
            media_url?: string;
            thumbnail_url?: string;
            media_type?: string;
        }>;
    };
}

export interface InstagramStory {
    id: string;
    media_type: 'IMAGE' | 'VIDEO';
    media_url?: string;
    thumbnail_url?: string;
    timestamp: string;
    permalink?: string;
}

export interface InstagramInsights {
    reach?: number;
    impressions?: number;
    engagement?: number;
    saved?: number;
    plays?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    total_interactions?: number;
}

export type InstagramMediaType = 'IMAGE' | 'REELS' | 'VIDEO' | 'STORIES';
