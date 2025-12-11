/**
 * Post Data Normalization and Type Detection Utilities
 */

import { isVideoMedia } from './mediaUtils';
import { FileText, Video, Layers, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';

/**
 * Normalize post data from API to unified structure
 * @param {Object} rawPost - Raw post data from API
 * @returns {Object} - Normalized post object
 */
export const normalizePost = (rawPost) => {
    if (!rawPost) return null;

    const media = rawPost.media || buildLegacyMedia(rawPost);
    const mediaType = rawPost.mediaType || inferMediaType(media, rawPost);

    return {
        id: rawPost.id,
        platform: rawPost.platform,
        content: rawPost.message || rawPost.caption || rawPost.content || '',
        media,
        mediaType,
        link: rawPost.link || rawPost.sharedLink || rawPost.permalink_url || rawPost.permalink,
        sharedLink: rawPost.sharedLink,
        account: normalizeAccount(rawPost),
        engagement: normalizeEngagement(rawPost),
        insights: rawPost.insights || {},
        createdAt: rawPost.created_time || rawPost.createdAt,
        scheduledAt: rawPost.scheduled_publish_time || rawPost.scheduledAt,
        publishedAt: rawPost.published_at || rawPost.publishedAt,
        isReel: rawPost.isReel || rawPost.media_product_type === 'REELS',
        isStory: rawPost.media_product_type === 'STORY' || rawPost.isStory,
        isDraft: rawPost.status === 'DRAFT' || rawPost.isDraft,
        isScheduled: rawPost.status === 'SCHEDULED' || rawPost.isScheduled,
        platformSpecific: {
            status_type: rawPost.status_type,
            media_type: rawPost.media_type,
            media_product_type: rawPost.media_product_type,
            full_picture: rawPost.full_picture,
            ...rawPost.platformSpecific
        },
        location: rawPost.location,
        title: rawPost.title || rawPost.name
    };
};

/**
 * Build media array from legacy field structures
 */
const buildLegacyMedia = (post) => {
    const mediaItems = [];

    if (post.children && Array.isArray(post.children) && post.children.length > 0) {
        return post.children.map(child => ({
            type: child.media_type === 'VIDEO' || child.resource_type === 'video' ? 'video' : 'image',
            url: child.media_url || child.url,
            thumbnailUrl: child.thumbnail_url || child.thumbnailUrl || child.media_url || child.url
        }));
    }

    if (post.mediaUrls && Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
        return post.mediaUrls
            .filter(url => url)
            .map(url => ({
                type: isVideoMedia(url) ? 'video' : 'image',
                url,
                thumbnailUrl: url
            }));
    }

    if (post.mediaUrl) {
        mediaItems.push({
            type: isVideoMedia(post.mediaUrl) ? 'video' : 'image',
            url: post.mediaUrl,
            thumbnailUrl: post.thumbnailUrl || post.mediaUrl
        });
    }

    return mediaItems;
};

/**
 * Infer media type from media array and post data
 */
const inferMediaType = (media, post) => {
    if (media.length > 1) return 'carousel';
    if (media.length === 1) {
        if (media[0].type === 'video') return 'video';
        return 'image';
    }
    if (post.sharedLink || post.link) return 'link';
    return 'text';
};

/**
 * Normalize account information
 */
const normalizeAccount = (post) => {
    return {
        id: post.account?.id || post.accountId,
        name: post.account?.name || post.accountName,
        platform: post.platform
    };
};

/**
 * Normalize engagement metrics
 */
const normalizeEngagement = (post) => {
    return {
        likes: post.like_count || post.likes || 0,
        comments: post.comment_count || post.comments || 0,
        shares: post.share_count || post.shares || 0,
        views: post.view_count || post.views || 0
    };
};

/**
 * Get post type information (label, icon, colors)
 * @param {Object} post - Normalized post object
 * @returns {Object} - Type info with label, icon, color, bg
 */
export const getPostTypeInfo = (post) => {
    if (!post) {
        return { 
            label: 'Post', 
            icon: FileText, 
            color: 'text-slate-600', 
            bg: 'bg-slate-50' 
        };
    }

    if (post.isDraft) {
        return { 
            label: 'Draft', 
            icon: FileText, 
            color: 'text-yellow-600', 
            bg: 'bg-yellow-50' 
        };
    }

    if (post.platform === 'instagram') {
        if (post.isReel || post.media_product_type === 'REELS') {
            return { 
                label: 'Reel', 
                icon: Video, 
                color: 'text-pink-600', 
                bg: 'bg-pink-50' 
            };
        }
        
        if (post.isStory || post.media_product_type === 'STORY') {
            return { 
                label: 'Story', 
                icon: Layers, 
                color: 'text-orange-600', 
                bg: 'bg-orange-50' 
            };
        }
        
        if (post.media_type === 'CAROUSEL_ALBUM' || post.mediaType === 'carousel') {
            return { 
                label: 'Carousel', 
                icon: Layers, 
                color: 'text-purple-600', 
                bg: 'bg-purple-50' 
            };
        }
        
        if (post.media_type === 'VIDEO' || post.mediaType === 'video') {
            return { 
                label: 'Video', 
                icon: Video, 
                color: 'text-blue-600', 
                bg: 'bg-blue-50' 
            };
        }
        
        return { 
            label: 'Photo', 
            icon: ImageIcon, 
            color: 'text-emerald-600', 
            bg: 'bg-emerald-50' 
        };
    }

    if (post.platform === 'facebook' || !post.platform) {
        if (post.status_type === 'added_video' || post.mediaType === 'video') {
            return { 
                label: 'Video', 
                icon: Video, 
                color: 'text-blue-600', 
                bg: 'bg-blue-50' 
            };
        }
        
        if (post.status_type === 'shared_story' || post.mediaType === 'link') {
            return { 
                label: 'Link', 
                icon: LinkIcon, 
                color: 'text-sky-600', 
                bg: 'bg-sky-50' 
            };
        }
        
        if (post.mediaType === 'carousel' || post.media?.length > 1) {
            return { 
                label: 'Carousel', 
                icon: Layers, 
                color: 'text-purple-600', 
                bg: 'bg-purple-50' 
            };
        }
        
        if (post.media?.length === 1 && post.media[0].type === 'image') {
            return { 
                label: 'Photo', 
                icon: ImageIcon, 
                color: 'text-emerald-600', 
                bg: 'bg-emerald-50' 
            };
        }
    }

    return { 
        label: 'Post', 
        icon: FileText, 
        color: 'text-slate-600', 
        bg: 'bg-slate-50' 
    };
};
