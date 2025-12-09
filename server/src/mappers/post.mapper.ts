
import { PostDTO, PostEngagementDTO } from '../types/dtos';
import { SocialAccount } from '../types';

export class PostMapper {
    /**
     * Map raw post data to unified PostDTO
     */
    toDTO(rawPost: any, platform: string, account: any): PostDTO {
        switch (platform) {
            case 'facebook':
                return this.mapFacebookPost(rawPost, account);
            case 'instagram':
                return this.mapInstagramPost(rawPost, account);
            case 'google':
                return this.mapGooglePost(rawPost, account);
            default:
                throw new Error(`Unsupported platform for mapping: ${platform}`);
        }
    }

    private mapFacebookPost(p: any, account: any): PostDTO {
        // Handle media attachments logic
        const attachmentType = p.attachments?.data?.[0]?.type || '';
        const hasVideoAttachment = attachmentType.toLowerCase().includes('video') ||
            attachmentType === 'video_inline';
        const hasVideoSource = !!p.source;
        const isVideo = hasVideoAttachment || hasVideoSource;

        const videoUrl = p.source ||
            (hasVideoAttachment ? p.attachments?.data?.[0]?.url : undefined);

        const thumbnailUrl = p.full_picture ||
            p.attachments?.data?.[0]?.media?.image?.src;

        // Define media URLs
        let mediaUrls: string[] = [];
        if (videoUrl) {
            mediaUrls = [videoUrl];
        } else if (thumbnailUrl) {
            mediaUrls = [thumbnailUrl];
        }

        // Map status
        let status: any = 'published';
        if (p.is_published === false) status = 'scheduled';
        // Note: FB API might return scheduled posts differently

        return {
            id: `fb_${p.id}`,
            userId: account.userId,
            content: p.message || p.story || '',
            platform: 'facebook',
            accountId: account.id,
            accountName: account.name,
            account: {
                id: account.id,
                name: account.name,
                avatarUrl: account.avatar || (account.providerId ? `https://graph.facebook.com/${account.providerId}/picture?type=square` : undefined),
                providerId: account.providerId
            },
            status: status,
            visibility: p.privacy?.description || 'Public',
            mediaType: isVideo ? 'video' : (mediaUrls.length > 0 ? 'image' : 'text'),
            mediaUrls: mediaUrls,
            thumbnailUrl: thumbnailUrl,
            link: p.permalink_url,
            isReel: isVideo,
            scheduledTime: p.scheduled_publish_time ? new Date(p.scheduled_publish_time * 1000) : undefined,
            createdAt: new Date(p.created_time),
            updatedAt: p.updated_time ? new Date(p.updated_time) : new Date(p.created_time),
            engagement: {
                shares: p.shares?.count || 0,
                likes: p.likes?.summary?.total_count || p.reactions?.summary?.total_count || 0,
                comments: p.comments?.summary?.total_count || 0
            },
            socialAccountIds: [account.id]
        };
    }

    private mapInstagramPost(m: any, account: any): PostDTO {
        // Logic from ig.posts.ts
        const isVideo = m.media_type === 'VIDEO' || m.media_product_type === 'REELS';
        const isCarousel = m.media_type === 'CAROUSEL_ALBUM';

        const mediaUrls = m.children?.data?.map((child: any) => child.media_url || child.thumbnail_url)
            || (m.media_url ? [m.media_url] : []);

        const thumbnailUrl = m.thumbnail_url || (m.media_type === 'IMAGE' ? m.media_url : undefined);

        let mediaType: any = 'image';
        if (isVideo) mediaType = 'video';
        if (isCarousel) mediaType = 'carousel';
        if (!m.media_url && !mediaUrls.length) mediaType = 'text';

        return {
            id: `ig_${m.id}`,
            userId: account.userId,
            content: m.caption || '',
            platform: 'instagram',
            accountId: account.id,
            accountName: account.name,
            account: {
                id: account.id,
                name: account.name,
                avatarUrl: account.avatar || (account.providerId ? `https://graph.facebook.com/${account.providerId}/picture?type=square` : undefined),
                providerId: account.providerId
            },
            status: 'published', // IG API mostly returns published media
            visibility: 'Public',
            mediaType: mediaType,
            mediaUrls: mediaUrls,
            thumbnailUrl: thumbnailUrl,
            link: m.permalink,
            isReel: m.media_product_type === 'REELS',
            createdAt: new Date(m.timestamp),
            updatedAt: new Date(m.timestamp),
            engagement: {
                likes: m.like_count || 0,
                comments: m.comments_count || 0,
                shares: 0 // IG API might not return shares
            },
            socialAccountIds: [account.id]
        };
    }

    private mapGooglePost(p: any, account: any): PostDTO {
        // Logic from postsAggregator.service.ts
        const mediaUrls = p.media?.map((m: any) => m.sourceUrl) || [];

        return {
            id: `google_${p.name}`, // p.name is the resource name ID
            userId: account.userId,
            content: p.summary || '',
            platform: 'google',
            accountId: account.id,
            accountName: account.name,
            account: {
                id: account.id,
                name: account.name,
                avatarUrl: account.avatar,
                providerId: account.providerId
            },
            status: 'published',
            visibility: 'Public',
            mediaType: mediaUrls.length > 0 ? 'image' : 'text',
            mediaUrls: mediaUrls,
            thumbnailUrl: mediaUrls[0],
            link: p.callToAction?.url,
            createdAt: new Date(p.createTime),
            updatedAt: new Date(p.updateTime),
            socialAccountIds: [account.id],
            engagement: {
                likes: 0,
                comments: 0,
                shares: 0
            }
        };
    }
}

export const postMapper = new PostMapper();
