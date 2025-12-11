/**
 * Media Utils
 * Centralized utilities for media type detection and array building
 */

import {
    VIDEO_EXTENSIONS,
    IMAGE_EXTENSIONS,
    VIDEO_URL_PATTERNS,
    CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM,
    MediaItem,
    InternalMediaType,
    PlatformMediaType
} from '../constants/media.constants';

// Re-export types and interfaces
export type { MediaItem, InternalMediaType, PlatformMediaType };

/**
 * Kiểm tra URL có phải video không
 */
export const isVideoUrl = (url: string): boolean => {
    if (!url) return false;
    const lowered = url.toLowerCase();

    // Check extension
    if (VIDEO_EXTENSIONS.some(ext => lowered.endsWith(`.${ext}`))) return true;

    // Check common patterns
    if (VIDEO_URL_PATTERNS.some(pattern => lowered.includes(pattern))) return true;

    return false;
};

/**
 * Kiểm tra URL có phải image không
 */
export const isImageUrl = (url: string): boolean => {
    if (!url) return false;
    const lowered = url.toLowerCase();
    return IMAGE_EXTENSIONS.some(ext => lowered.endsWith(`.${ext}`));
};

/**
 * Get media type từ URL
 */
export const getMediaType = (url: string): 'video' | 'image' | 'unknown' => {
    if (isVideoUrl(url)) return 'video';
    if (isImageUrl(url)) return 'image';
    return 'unknown';
};

/**
 * Normalize platform media type sang internal lowercase format
 * 'VIDEO' | 'IMAGE' | 'REELS' → 'video' | 'image'
 */
export const normalizeMediaType = (platformType: PlatformMediaType | string): 'video' | 'image' => {
    const upper = platformType?.toUpperCase() || '';
    if (upper === 'VIDEO' || upper === 'REELS') return 'video';
    return 'image';
};

/**
 * Lấy video thumbnail từ Cloudinary URL
 */
export const getVideoThumbnail = (videoUrl: string): string => {
    if (!videoUrl || !videoUrl.includes('cloudinary.com')) return videoUrl;
    return videoUrl
        .replace('/video/upload/', `/video/upload/${CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM}/`)
        .replace(/\.(mp4|mov|avi|mkv|webm)$/i, '.jpg');
};

/**
 * Build media array từ URL strings (for scheduled posts)
 */
export const buildMediaFromUrls = (
    urls: string[] | undefined,
    fallbackThumbnail?: string
): MediaItem[] => {
    if (!urls || urls.length === 0) return [];

    return urls.map(url => ({
        type: isVideoUrl(url) ? 'video' as const : 'image' as const,
        url,
        thumbnailUrl: isVideoUrl(url) ? getVideoThumbnail(url) : (fallbackThumbnail || url)
    }));
};

export const buildMediaFromFacebookPost = (post: any): { media: MediaItem[], sharedLink?: string } => {
    const media: MediaItem[] = [];
    const attachments = post.attachments?.data || [];
    let sharedLink: string | undefined;

    // 1. Video source (direct video)
    if (post.source) {
        media.push({
            type: 'video',
            url: post.source,
            thumbnailUrl: post.full_picture
        });
        return { media };
    }

    // 2. Process attachments
    for (const attachment of attachments) {
        const attachType = attachment.type?.toLowerCase() || '';
        // Type 'share' = link post, extract sharedLink
        if (attachType === 'share') {
            sharedLink = attachment.url || attachment.target?.url;

            // Extract thumbnail from share attachment if available
            if (attachment.media?.image?.src) {
                media.push({
                    type: 'image',
                    url: attachment.media.image.src,
                    thumbnailUrl: attachment.media.image.src
                });
            }
            continue;
        }

        if (attachType.includes('video') || attachType === 'video_inline') {
            const videoUrl = attachment.media?.source || attachment.url;
            const thumb = attachment.media?.image?.src || post.full_picture;
            if (videoUrl) {
                media.push({ type: 'video', url: videoUrl, thumbnailUrl: thumb });
            }
        } else if (attachType === 'album' && attachment.subattachments?.data) {
            // Album (carousel)
            for (const sub of attachment.subattachments.data) {
                const subType = sub.type?.toLowerCase() || '';
                const isSubVideo = subType.includes('video');
                const url = isSubVideo ? (sub.media?.source || sub.url) : sub.media?.image?.src;
                if (url) {
                    media.push({
                        type: isSubVideo ? 'video' : 'image',
                        url,
                        thumbnailUrl: sub.media?.image?.src
                    });
                }
            }
        } else if (attachType === 'photo' && attachment.media?.image?.src) {
            // Single photo
            media.push({
                type: 'image',
                url: attachment.media.image.src,
                thumbnailUrl: attachment.media.image.src
            });
        }
    }

    // 3. Fallback to full_picture (chỉ khi không phải link post hoặc link post không có media)
    if (media.length === 0 && post.full_picture) {
        media.push({
            type: 'image',
            url: post.full_picture,
            thumbnailUrl: post.full_picture
        });
    }

    return { media, sharedLink };
};

/**
 * Build media array từ Instagram post/media
 */
export const buildMediaFromInstagramPost = (post: any): MediaItem[] => {
    const media: MediaItem[] = [];
    const mediaType = post.media_type?.toUpperCase() || '';
    const children = post.children?.data;

    // Carousel
    if (mediaType === 'CAROUSEL_ALBUM' && children) {
        for (const child of children) {
            media.push({
                type: child.media_type === 'VIDEO' ? 'video' : 'image',
                url: child.media_url,
                thumbnailUrl: child.thumbnail_url || child.media_url
            });
        }
    }
    // Video
    else if (mediaType === 'VIDEO') {
        media.push({
            type: 'video',
            url: post.media_url,
            thumbnailUrl: post.thumbnail_url || post.cover_url // cover_url cho IG Reels
        });
    }
    // Image
    else {
        media.push({
            type: 'image',
            url: post.media_url,
            thumbnailUrl: post.media_url
        });
    }

    return media;
};

/**
 * Build media array từ Google post
 */
export const buildMediaFromGooglePost = (post: any): MediaItem[] => {
    const media: MediaItem[] = [];

    if (post.media) {
        for (const m of post.media) {
            if (m.mediaFormat === 'VIDEO') {
                media.push({
                    type: 'video',
                    url: m.sourceUrl,
                    thumbnailUrl: m.thumbnailUrl
                });
            } else {
                media.push({
                    type: 'image',
                    url: m.sourceUrl,
                    thumbnailUrl: m.sourceUrl
                });
            }
        }
    }

    return media;
};

/**
 * Build media array từ Story
 * FB Stories API returns: post_id, status, creation_time, media_type, media_id, url, source
 * - source: URL của video/photo media
 * - url: URL của story page (facebook.com/stories/...)
 */
export const buildMediaFromStory = (story: any): MediaItem[] => {
    const media: MediaItem[] = [];

    // FB Stories API uses 'source' for video URL
    // Instagram uses 'media_url' or 'thumbnail_url'
    const url = story.source || story.media_url || story.thumbnail_url || story.target?.file?.url;

    if (url) {
        const isVideo = story.media_type === 'VIDEO' || story.media_type === 'video';
        media.push({
            type: isVideo ? 'video' : 'image',
            url,
            thumbnailUrl: story.thumbnail_url || (isVideo ? undefined : url)
        });
    }

    return media;
};


/**
 * Determine final media type from media array and context
 */
export const determineMediaType = (
    media: MediaItem[],
    options?: { hasSharedLink?: boolean; isReel?: boolean }
): InternalMediaType => {
    if (options?.isReel) return 'video';
    if (options?.hasSharedLink) return 'link';
    if (media.length > 1) return 'carousel';
    if (media.length === 1) return media[0].type;
    return 'text';
};

/**
 * Validate media URL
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
