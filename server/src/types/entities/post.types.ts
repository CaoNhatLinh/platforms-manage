/**
 * Post Entity Types
 * Domain entities for posts
 */

export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';
export type PostPlatform = 'facebook' | 'instagram' | 'google';

export interface Post {
    id?: string;
    userId: string;
    content: string;
    mediaUrl?: string;
    mediaUrls?: string[];
    link?: string;
    scheduledTime?: Date;
    status: PostStatus;
    platform: PostPlatform;
    socialAccountIds?: string[];
    platformSpecific?: Record<string, any>;
    publishingResults?: any[];
    createdAt?: Date;
    updatedAt?: Date;
    isReel?: boolean;
    reelTitle?: string;
}

export interface PostEngagement {
    likes: number;
    comments: number;
    shares: number;
    saves?: number;
}

export interface PostComment {
    id: string;
    message: string;
    createdAt: Date | string;
    likeCount?: number;
    from?: {
        id: string;
        name: string;
        picture?: string;
    };
}
