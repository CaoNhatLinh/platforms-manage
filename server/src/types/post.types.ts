
import { Platform } from './platform.types';

export type PostStatus = 'published' | 'scheduled' | 'draft' | 'failed';
export type MediaType = 'image' | 'video' | 'carousel' | 'text' | 'link' | 'reel';

export interface PostMediaItem {
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
}

export interface CreatePostDTO {
  userId: string;
  content?: string;
  mediaUrls?: string[];
  link?: string;
  platform?: Platform | Platform[]; // Support both single platform and array
  socialAccountIds: string[];
  scheduledTime?: Date;
  status?: PostStatus;
  isReel?: boolean;
  reelTitle?: string;
  platformSpecific?: Record<string, unknown>;
}

export interface UpdatePostDTO {
  content?: string;
  mediaUrls?: string[];
  link?: string;
  scheduledTime?: Date;
  status?: PostStatus;
  errorMessage?: string | null;
}

export interface ScheduledPostDTO {
  id: string;
  userId: string;
  content: string;
  mediaUrls?: string[];
  thumbnailUrl?: string;
  link?: string;
  platform: Platform | Platform[]; // Support both single platform and array
  socialAccountIds: string[];
  scheduledTime: Date;
  isReel?: boolean;
  reelTitle?: string;
  status: PostStatus;
  createdAt: Date;
  updatedAt: Date;
  errorMessage?: string;
}

export interface PostPayload {
  message?: string;
  mediaUrls?: string[];
  link?: string;
  socialAccountIds?: string[];
  scheduleTime?: string | Date;
  platformSpecific?: Record<string, unknown>;
  userId: string;
  isReel?: boolean;
  reelTitle?: string;
}
