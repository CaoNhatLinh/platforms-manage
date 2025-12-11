/**
 * Media Helpers - Utility functions for handling media in posts
 * Backend structure: media = [{ type, url, thumbnailUrl }]
 * Link: post.link (instead of permalinkUrl)
 */

import { cloudinaryService } from '@/features/posts/services/cloudinaryService';
import { toast } from 'react-hot-toast';

/**
 * Get display URL from post - Simplified
 * Priority: media[0] > thumbnailUrl > mediaUrls[0] > mediaUrl
 */
export const getDisplayMediaUrl = (post) => {
    if (!post) return null;
    if (post.media?.length > 0) {
        const firstMedia = post.media[0];
        return firstMedia.thumbnailUrl || firstMedia.url || null;
    }

    if (post.thumbnailUrl) return post.thumbnailUrl;

    if (post.mediaUrls?.length > 0) {
        return post.mediaUrls.find(url => url) || null;
    }
    // 4. Backward compatible: single mediaUrl
    if (post.mediaUrl) return post.mediaUrl;

    // 5. Facebook specific
    if (post.platformSpecific?.full_picture) return post.platformSpecific.full_picture;

    return null;
};

/**
 * Get permalink URL of the original post
 */
export const getPostLink = (post) => {
    if (!post) return null;
    return post.permalink || post.permaLink || post.link || post.permalinkUrl || null;
};

/**
 * Get shared link in the post
 */
export const getSharedLink = (post) => {
    if (!post) return null;
    return post.sharedLink || null;
};

/**
 * Check if media URL is an external Facebook link image (pattern external.xxx.fbcdn.net)
 */
export const isExternalLinkImage = (url) => {
    if (!url) return false;
    return url.includes('external') && url.includes('fbcdn.net');
};

/**
 * Check if post is a link post
 */
export const isLinkPost = (post) => {
    if (!post) return false;
    if (post.mediaType === 'link' || !!post.sharedLink) return true;

    // Check nếu media là external link
    const displayMedia = post.media?.[0] || {};
    const mediaUrl = displayMedia.url || displayMedia.thumbnailUrl || post.mediaUrl || post.thumbnailUrl;

    return isExternalLinkImage(mediaUrl);
};

/**
 * Check if post contains a video
 */
export const postHasVideo = (post) => {
    if (!post) return false;
    if (post.mediaType === 'video') return true;
    if (post.isReel) return true;

    // Check media array
    if (post.media?.length > 0) {
        return post.media.some(m => m.type === 'video');
    }

    return false;
};

/**
 * Check if a URL is a video
 */
export const isVideoMedia = (media) => {
    if (!media) return false;
    if (typeof media === 'string') {
        return /\.(mp4|mov|avi|wmv|webm)(\?|$)/i.test(media);
    }
    if (media.type === 'video') return true;
    return false;
};

/**
 * Check if URL is a GIF
 */
export const isGifMedia = (media) => {
    if (!media) return false;
    if (typeof media === 'string') {
        return /\.gif(\?|$)/i.test(media);
    }
    return media.format === 'gif';
};

/**
 * Count media items in a post
 */
export const getMediaCount = (post) => {
    if (!post) return 0;
    if (post.media?.length) return post.media.length;
    if (post.mediaUrls?.length) return post.mediaUrls.filter(Boolean).length;
    if (post.mediaUrl) return 1;
    return 0;
};

/**
 * Get media type label
 */
export const getMediaTypeLabel = (post) => {
    if (!post) return 'Post';
    if (post.isReel) return 'Reel';
    if (postHasVideo(post)) return 'Video';

    const mediaUrl = getDisplayMediaUrl(post);
    if (mediaUrl) {
        if (isGifMedia(mediaUrl)) return 'GIF';
        return 'Photo';
    }
    return 'Text';
};

/**
 * Get media array from the post (for iteration)
 */
export const getMediaArray = (post) => {
    if (!post) return [];

    if (post.media?.length > 0) return post.media;

    // Backward compatible
    if (post.mediaUrls?.length > 0) {
        return post.mediaUrls.filter(Boolean).map(url => ({
            type: isVideoMedia(url) ? 'video' : 'image',
            url,
            thumbnailUrl: post.thumbnailUrl || url
        }));
    }

    if (post.mediaUrl) {
        return [{
            type: post.mediaType === 'video' ? 'video' : 'image',
            url: post.mediaUrl,
            thumbnailUrl: post.thumbnailUrl || post.mediaUrl
        }];
    }

    return [];
};

/**
 * Get thumbnail URL
 */
export const getThumbnailUrl = (post) => {
    return getDisplayMediaUrl(post);
};

/**
 * Get first media URL
 */
export const getFirstMediaUrl = (post) => {
    if (!post) return null;
    if (post.media?.length > 0) return post.media[0].url;
    if (post.mediaUrls?.length > 0) return post.mediaUrls[0];
    return post.mediaUrl || null;
};

/**
 * Cloudinary video thumbnail helper
 */
export const getCloudinaryVideoThumbnail = (videoUrl, width = 120, height = 120) => {
    if (!videoUrl) return null;
    if (/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(videoUrl)) return videoUrl;

    if (videoUrl.includes('cloudinary.com') && videoUrl.includes('/video/')) {
        return videoUrl
            .replace('/video/upload/', `/video/upload/so_auto,w_${width},h_${height},c_fill/`)
            .replace(/\.(mp4|mov|webm|avi|mkv)(\?.*)?$/i, '.jpg');
    }
    return null;
};

// ============================================
// UPLOAD HELPERS
// ============================================

/**
 * Upload multiple media files to Cloudinary
 */
export const uploadMediaFiles = async (files, onProgress) => {
    try {
        if (onProgress) onProgress(true);
        const uploadPromises = files.map(file => cloudinaryService.uploadMedia(file));
        const uploadedMedia = await Promise.all(uploadPromises);
        toast.success('Media uploaded successfully!');
        return uploadedMedia;
    } catch (error) {
        console.error('Upload failed:', error);
        toast.error('Failed to upload media.');
        throw error;
    } finally {
        if (onProgress) onProgress(false);
    }
};

/**
 * Create media object from URL
 */
export const createMediaFromUrl = (url, type = 'image') => {
    return {
        url,
        type,
        resource_type: type
    };
};