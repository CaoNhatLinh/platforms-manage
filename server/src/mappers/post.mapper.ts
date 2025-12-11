/**
 * Post Mapper
 * Transforms raw platform data to unified PostDTO
 */

import { PostDTO, PostEngagementDTO, MediaItemDTO } from '../types/dtos';
import { determineMediaType as determineMediaTypeUtil } from '../utils/mediaUtils';

// Media item trong raw data từ aggregator (new structure)
interface RawMediaItem {
    type: 'image' | 'video';
    url: string;
    thumbnailUrl?: string;
}

interface RawPostData {
    id: string;
    userId: string;
    content: string;
    media?: RawMediaItem[];

    thumbnailUrl?: string;
    mediaType?: string;
    // Common fields
    permalink?: string; // Link đến bài viết trên platform
    sharedLink?: string; // Link mà user share trong post (nếu có)
    link?: string; // Legacy - sẽ được map thành permalink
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
    from?: any;
}

export const postMapper = {

    toDTO(raw: RawPostData): PostDTO {
        const media = this.buildMediaArray(raw);
        const mediaType = this.determineMediaType(raw, media);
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
            media: media.length > 0 ? media : undefined,
            permalink: raw.permalink || raw.link, // permalink là link đến bài viết
            sharedLink: raw.sharedLink, // link user share (nếu có)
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

    // Build media array từ raw data
    buildMediaArray(raw: RawPostData): MediaItemDTO[] {
        if (raw.media && raw.media.length > 0) {
            return raw.media.map(m => ({
                type: m.type,
                url: m.url,
                thumbnailUrl: m.thumbnailUrl
            }));
        }
        return [];
    },

    // Sử dụng centralized helper từ mediaUtils
    determineMediaType(raw: RawPostData, media: MediaItemDTO[]): PostDTO['mediaType'] {
        // Optimization: Skip redundant calculation if mediaType already provided by aggregator
        if (raw.mediaType) {
            return raw.mediaType as PostDTO['mediaType'];
        }
        return determineMediaTypeUtil(media, { hasSharedLink: !!raw.sharedLink, isReel: raw.isReel });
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

        // Remove zero values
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
