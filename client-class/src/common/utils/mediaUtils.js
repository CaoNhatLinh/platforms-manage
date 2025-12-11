/**
 * Media Utilities
 * Functions for handling media URLs, thumbnails, and media type detection
 */

/**
 * Get display media URL from post
 * Priority: media[0] > thumbnailUrl > mediaUrls[0] > mediaUrl
 * @param {Object} post - Post object
 * @returns {string|null} - Display media URL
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
    
    if (post.mediaUrl) return post.mediaUrl;

    if (post.platformSpecific?.full_picture) return post.platformSpecific.full_picture;

    return null;
};

/**
 * Get permalink URL to the post
 * @param {Object} post - Post object
 * @returns {string|null} - Permalink URL
 */
export const getPostLink = (post) => {
    if (!post) return null;
    return post.permalink || post.permaLink || post.link || post.permalinkUrl || null;
};

/**
 * Get shared link in the post
 * @param {Object} post - Post object
 * @returns {string|null} - Shared link URL
 */
export const getSharedLink = (post) => {
    if (!post) return null;
    return post.sharedLink || null;
};

/**
 * Check if URL is external Facebook link image
 * @param {string} url - URL to check
 * @returns {boolean} - True if external link
 */
export const isExternalLinkImage = (url) => {
    if (!url) return false;
    return url.includes('external') && url.includes('fbcdn.net');
};

/**
 * Check if post is a link post
 * @param {Object} post - Post object
 * @returns {boolean} - True if link post
 */
export const isLinkPost = (post) => {
    if (!post) return false;
    if (post.mediaType === 'link' || !!post.sharedLink) return true;

    const displayMedia = post.media?.[0] || {};
    const mediaUrl = displayMedia.url || displayMedia.thumbnailUrl || post.mediaUrl || post.thumbnailUrl;

    return isExternalLinkImage(mediaUrl);
};

/**
 * Check if post has video
 * @param {Object} post - Post object
 * @returns {boolean} - True if has video
 */
export const postHasVideo = (post) => {
    if (!post) return false;
    if (post.mediaType === 'video') return true;
    if (post.isReel) return true;

    if (post.media?.length > 0) {
        return post.media.some(m => m.type === 'video');
    }

    return false;
};

/**
 * Check if media is video
 * @param {string|Object} media - Media URL or object
 * @returns {boolean} - True if video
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
 * Get thumbnail URL for Cloudinary video
 * @param {string} videoUrl - Video URL
 * @param {number} width - Thumbnail width
 * @param {number} height - Thumbnail height
 * @returns {string} - Thumbnail URL
 */
export const getCloudinaryThumbnail = (videoUrl, width = 80, height = 80) => {
    if (!videoUrl || !videoUrl.includes('cloudinary.com')) return videoUrl;
    
    const isVideo = videoUrl.includes('/video/') || videoUrl.match(/\.(mp4|mov|webm|avi|mkv)$/i);
    
    if (isVideo) {
        return videoUrl
            .replace('/video/upload/', `/video/upload/so_auto,w_${width},h_${height},c_fill/`)
            .replace(/\.(mp4|mov|webm|avi|mkv)$/i, '.jpg');
    }
    
    return videoUrl.replace('/upload/', `/upload/w_${width},h_${height},c_fill/`);
};

// Backward compatible alias
export const getCloudinaryVideoThumbnail = getCloudinaryThumbnail;

// Upload helpers - copied from legacy mediaHelpers
import { cloudinaryService } from '@/features/posts/services/cloudinaryService';
import { toast } from 'react-hot-toast';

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
