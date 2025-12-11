/**
 * Media Constants
 * Centralized constants for media type detection and handling
 */

// File extensions
export const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v'] as const;
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] as const;

// Internal media types (lowercase - used in DTOs)
export type InternalMediaType = 'image' | 'video' | 'carousel' | 'text' | 'link';

// Platform media types (uppercase - from Facebook/Instagram APIs)
export type PlatformMediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS' | 'STORY' | 'STORIES';

// Media item interface for internal use
export interface MediaItem {
    type: 'image' | 'video';
    url: string;
    thumbnailUrl?: string;
}

// Video URL patterns for detection
export const VIDEO_URL_PATTERNS = [
    '/video/',
    'resource_type=video',
    'type=video',
    '/v/',
] as const;

// Cloudinary transformation for video thumbnails
export const CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM = 'so_auto,w_400,h_400,c_fill';
