/**
 * Post Mapper
 * Transforms raw platform data to unified PostDTO
 */

import { PostDTO, PostEngagementDTO } from '../types/dtos';

interface RawPostData {
    id: string;
    userId: string;
    content: string;
    mediaUrl?: string;
    mediaUrls?: string[];
    link?: string;
    scheduledTime?: Date;
    status: string;
    platform: 'facebook' | 'instagram' | 'google';
    socialAccountIds: string[];
    createdAt: Date;
    updatedAt: Date;
    accountName: string;
    accountId: string;
    account?: {
        id: string;
        name: string;
        avatarUrl?: string;
        providerId?: string;
    };
    providerId?: string;
    platformSpecific?: any;
    shares_count?: number;
    like_count?: number;
    comments_count?: number;
    isHidden?: boolean;
    isReel?: boolean;
    thumbnailUrl?: string;
    videoUrl?: string;
    mediaType?: string;
    from?: any;
}

export const postMapper = {

    toDTO(raw: RawPostData): PostDTO {

        const mediaUrls = this.consolidateMediaUrls(raw);


        const mediaType = this.determineMediaType(raw, mediaUrls);


        const engagement = this.extractEngagement(raw);

        return {
            id: raw.id,
            userId: raw.userId,
            content: raw.content || '',
            platform: raw.platform,
            accountId: raw.accountId,
            accountName: raw.accountName,
            account: raw.account,
            status: this.normalizeStatus(raw.status),
            visibility: 'public',


            mediaType,
            mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
            thumbnailUrl: raw.thumbnailUrl,


            link: raw.link,
            isReel: raw.isReel,
            scheduledTime: raw.scheduledTime,
            publishedAt: raw.status === 'PUBLISHED' ? raw.createdAt : undefined,
            createdAt: raw.createdAt,
            updatedAt: raw.updatedAt,


            engagement: engagement.likes || engagement.comments || engagement.shares ? engagement : undefined
        };
    },


    toDTOArray(rawPosts: RawPostData[]): PostDTO[] {
        return rawPosts.map(post => this.toDTO(post));
    },


    consolidateMediaUrls(raw: RawPostData): string[] {
        const urls = new Set<string>();


        if (raw.mediaUrls && raw.mediaUrls.length > 0) {
            raw.mediaUrls.forEach(url => {
                if (url && url.trim()) urls.add(url);
            });
        }


        if (raw.mediaUrl && raw.mediaUrl.trim()) {
            urls.add(raw.mediaUrl);
        }


        if (raw.videoUrl && raw.videoUrl.trim() && !urls.has(raw.videoUrl)) {
            urls.add(raw.videoUrl);
        }

        return Array.from(urls);
    },


    determineMediaType(raw: RawPostData, mediaUrls: string[]): PostDTO['mediaType'] {

        if (raw.mediaType === 'video' || raw.videoUrl) {
            return 'video';
        }


        if (raw.isReel) {
            return 'video';
        }


        if (mediaUrls.length > 1) {
            return 'carousel';
        }


        if (mediaUrls.length === 1) {
            return 'image';
        }


        return 'text';
    },


    extractEngagement(raw: RawPostData): PostEngagementDTO {
        const engagement: PostEngagementDTO = {};


        if (raw.platform === 'facebook') {
            engagement.shares = raw.shares_count || 0;
            engagement.likes = raw.like_count || 0;
            engagement.comments = raw.comments_count || 0;
        } else if (raw.platform === 'instagram') {
            engagement.likes = raw.like_count || 0;
            engagement.comments = raw.comments_count || 0;
        } else if (raw.platform === 'google') {
            engagement.likes = raw.like_count || 0;
        }


        Object.keys(engagement).forEach(key => {
            if (engagement[key as keyof PostEngagementDTO] === 0) {
                delete engagement[key as keyof PostEngagementDTO];
            }
        });

        return engagement;
    },


    normalizeStatus(status: string): 'published' | 'scheduled' | 'draft' | 'failed' {
        const upperStatus = status.toUpperCase();

        if (upperStatus === 'PUBLISHED') return 'published';
        if (upperStatus === 'SCHEDULED') return 'scheduled';
        if (upperStatus === 'DRAFT') return 'draft';
        if (upperStatus === 'FAILED') return 'failed';

        return 'published';
    }
};
