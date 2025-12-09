/**
 * Post DTOs
 * Data Transfer Objects for posts
 */

import { PostEngagement } from '../entities/post.types';

export interface PostEngagementDTO {
    shares?: number;
    likes?: number;
    comments?: number;
    saves?: number;
    reactionsBreakdown?: {
        like: number;
        love: number;
        care: number;
        haha: number;
        wow: number;
        sad: number;
        angry: number;
    };
}

export interface PostAccountDTO {
    id: string;
    name: string;
    avatarUrl?: string;
    providerId?: string;
    username?: string;
}

export interface PostDTO {
    id: string;
    userId: string;
    content: string;
    platform: 'facebook' | 'instagram' | 'google';
    accountId: string;
    accountName: string;
    account?: PostAccountDTO;
    status: 'published' | 'scheduled' | 'draft' | 'failed';
    visibility?: string;
    mediaType: 'video' | 'image' | 'carousel' | 'text';
    mediaUrls?: string[];
    mediaUrl?: string;
    thumbnailUrl?: string;
    link?: string;
    isReel?: boolean;
    reelTitle?: string;
    scheduledTime?: Date;
    publishedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    engagement?: PostEngagementDTO;
    socialAccountIds?: string[];
    comments?: any[];
    isHidden?: boolean;
    videoUrl?: string;
    author?: {
        id: string;
        name: string;
        picture?: string;
    };
}

export interface PostDetailDTO extends PostDTO {
    insights?: any;
    permalinkUrl?: string;
    isExpired?: boolean;
}
