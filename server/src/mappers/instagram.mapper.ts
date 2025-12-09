/**
 * Instagram Mapper
 * Transforms raw Instagram API data to unified PostDTO
 */

import { PostDTO } from '../types/dtos';

export const instagramMapper = {

    toDTO: (raw: any): PostDTO => {
        return {
            id: raw.id,
            userId: '',
            content: raw.caption || '',
            platform: 'instagram',
            accountId: raw.igUserId || '',
            accountName: raw.username || '',
            status: 'published',
            createdAt: new Date(raw.timestamp || Date.now()),
            updatedAt: new Date(raw.timestamp || Date.now()),
            mediaType: raw.media_type === 'VIDEO' ? 'video' : 'image',
            mediaUrls: raw.media_url ? [raw.media_url] : [],
            thumbnailUrl: raw.thumbnail_url || raw.media_url,
            visibility: 'public'
        } as PostDTO;
    }
};
