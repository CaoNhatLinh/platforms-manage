/**
 * Media Utilities
 * Common media detection and processing functions
 */

// Video extensions
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];

/**
 * Detect if URL is a video
 */
export const isVideoUrl = (url: string): boolean => {
    if (!url) return false;
    const lowered = url.toLowerCase();

    // Check extension
    if (VIDEO_EXTENSIONS.some(ext => lowered.endsWith(`.${ext}`))) return true;

    // Check common video URL patterns
    if (lowered.includes('/video/')) return true;
    if (lowered.includes('resource_type=video')) return true;
    if (lowered.includes('type=video')) return true;

    return false;
};

/**
 * Detect if URL is an image
 */
export const isImageUrl = (url: string): boolean => {
    if (!url) return false;
    const lowered = url.toLowerCase();
    return IMAGE_EXTENSIONS.some(ext => lowered.endsWith(`.${ext}`));
};

/**
 * Get media type from URL
 */
export const getMediaType = (url: string): 'video' | 'image' | 'unknown' => {
    if (isVideoUrl(url)) return 'video';
    if (isImageUrl(url)) return 'image';
    return 'unknown';
};

/**
 * Get file extension from URL
 */
export const getFileExtension = (url: string): string => {
    if (!url) return '';
    const urlWithoutQuery = url.split('?')[0];
    const parts = urlWithoutQuery.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
};

/**
 * Determine media type for post based on URLs
 */
export const determinePostMediaType = (mediaUrls: string[] | undefined): 'video' | 'image' | 'carousel' | 'text' => {
    if (!mediaUrls || mediaUrls.length === 0) return 'text';
    if (mediaUrls.length > 1) return 'carousel';
    return isVideoUrl(mediaUrls[0]) ? 'video' : 'image';
};

/**
 * Check if media is a Reel (video with specific duration or aspect ratio indicators)
 */
export const isReelMedia = (mediaType: string, mediaProductType?: string): boolean => {
    if (mediaProductType === 'REELS') return true;
    if (mediaType === 'VIDEO' || mediaType === 'REELS') return true;
    return false;
};

/**
 * Get thumbnail URL from video URL (platform-specific logic)
 */
export const getThumbnailFromVideo = (videoUrl: string, platform: string): string | undefined => {
    // Placeholder - actual implementation would vary by platform
    // For now, return undefined and let caller use full_picture or similar
    return undefined;
};

/**
 * Validate media URL format
 */
export const isValidMediaUrl = (url: string): boolean => {
    if (!url) return false;
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};
