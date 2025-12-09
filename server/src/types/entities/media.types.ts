/**
 * Media Entity Types
 * Types for media items
 */

export type MediaType = 'image' | 'video' | 'carousel' | 'text';
export type PlatformMediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS' | 'STORY';

export interface MediaItem {
    id: string;
    url: string;
    type: 'image' | 'video';
    thumbnailUrl?: string;
    width?: number;
    height?: number;
    duration?: number; // Video duration in seconds
}

export interface MediaUploadResult {
    success: boolean;
    id?: string;
    url?: string;
    error?: string;
}
