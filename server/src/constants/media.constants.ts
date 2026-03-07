/**
 * Media Constants
 * Centralized constants for media type detection and handling
 */

// ═══════════════════════════════════════════════════════════════════════
// MEDIA LIBRARY FOLDER CONSTANTS
// ═══════════════════════════════════════════════════════════════════════

/**
 * ID đại diện cho root folder trong Media Library
 * Sử dụng constant thay vì null để đảm bảo type safety và rõ ràng về intent
 */
export const ROOT_FOLDER_ID = '__ROOT__' as const;

/**
 * Kiểm tra xem folderId có phải là root folder không
 */
export const isRootFolder = (folderId: string | null | undefined): boolean => {
  return folderId === ROOT_FOLDER_ID || folderId === null || folderId === undefined;
};

// ═══════════════════════════════════════════════════════════════════════
// MEDIA TYPE & EXTENSION CONSTANTS
// ═══════════════════════════════════════════════════════════════════════

export const VIDEO_EXTENSIONS = ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm4v'] as const;
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] as const;
export type InternalMediaType = 'image' | 'video' | 'carousel' | 'text' | 'link';
export type PlatformMediaType =
  | 'IMAGE'
  | 'VIDEO'
  | 'CAROUSEL_ALBUM'
  | 'REELS'
  | 'STORY'
  | 'STORIES';
export interface BaseMediaItem {
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
}
export const VIDEO_URL_PATTERNS = ['/video/', 'resource_type=video', 'type=video', '/v/'] as const;
export const CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM = 'so_auto,w_400,h_400,c_fill';
