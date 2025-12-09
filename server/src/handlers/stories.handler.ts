/**
 * Stories Handler (Clean Architecture)
 * Orchestrates story operations across platforms
 */

import { metaService } from '../services/platforms/meta';
import { SocialAccount } from '../types';
import { storiesRepository } from '../repositories/stories.repository';

export interface StoryDTO {
    id: string;
    platform: 'facebook' | 'instagram';
    mediaUrl?: string;
    thumbnailUrl?: string;
    mediaType: 'image' | 'video';
    timestamp: Date;
    permalink?: string;
    accountId: string;
    accountName: string;
    insights?: {
        reach?: number;
        impressions?: number;
        exits?: number;
        replies?: number;
    };
}

export interface PublishStoryOptions {
    mediaUrl: string;
    pageId: string;
    accessToken: string;
    platform: 'facebook' | 'instagram';
    skipPageLookup?: boolean;
}

export class StoriesHandler {

    /**
     * Parse story ID to determine platform
     */
    parseStoryId(storyId: string): { platform: string; realId: string } {
        if (storyId.startsWith('fb_story_')) return { platform: 'facebook', realId: storyId.replace('fb_story_', '') };
        if (storyId.startsWith('ig_story_')) return { platform: 'instagram', realId: storyId.replace('ig_story_', '') };
        // Fallback
        return { platform: 'unknown', realId: storyId };
    }

    /**
     * Get stories from a specific platform account
     */
    async getStories(account: SocialAccount): Promise<StoryDTO[]> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                const stories = await metaService.facebook.getPageStories(account.providerId, account.accessToken);
                return this.mapFacebookStories(stories || [], account);
            }

            if (platform === 'instagram') {
                const stories = await metaService.instagram.getInstagramStories(account.providerId, account.accessToken);
                return this.mapInstagramStories(stories || [], account);
            }

            return [];
        } catch (error) {
            console.error(`Error fetching stories for ${account.name}:`, error);
            return [];
        }
    }

    /**
     * Get aggregated stories from all accounts
     */
    async getAggregatedStories(accounts: SocialAccount[]): Promise<StoryDTO[]> {
        const storiesPromises = accounts
            .filter(acc => ['facebook_page', 'instagram_business'].includes(acc.provider))
            .map(acc => this.getStories(acc));

        const results = await Promise.all(storiesPromises);
        const allStories = results.flat();

        // Sort by timestamp DESC
        allStories.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

        return allStories;
    }

    /**
     * Publish story to platform
     */
    async publishStory(options: PublishStoryOptions): Promise<{ id: string } | null> {
        try {
            if (options.platform === 'facebook') {
                // Determine if video or image
                const isVideo = this.isVideoUrl(options.mediaUrl);
                if (isVideo) {
                    return await metaService.facebook.publishVideoStory(options.pageId, options.mediaUrl, options.accessToken);
                } else {
                    return await metaService.facebook.publishPhotoStory(options.pageId, options.mediaUrl, options.accessToken);
                }
            }

            if (options.platform === 'instagram') {
                const result = await metaService.instagram.publishInstagramStory(
                    options.pageId,
                    options.mediaUrl,
                    options.accessToken,
                    options.skipPageLookup
                );
                return result || null;
            }

            return null;
        } catch (error) {
            console.error(`Error publishing story to ${options.platform}:`, error);
            throw error;
        }
    }

    /**
     * Get scheduled stories from database
     */
    async getScheduledStories(userId: string): Promise<any[]> {
        try {
            return await storiesRepository.getScheduledStories(userId);
        } catch (error) {
            console.error('Error fetching scheduled stories:', error);
            return [];
        }
    }

    // Private helpers
    private getPlatformFromProvider(provider: string): string {
        if (provider === 'facebook_page') return 'facebook';
        if (provider === 'instagram_business') return 'instagram';
        return 'unknown';
    }

    private isVideoUrl(url: string): boolean {
        const videoExtensions = ['mp4', 'mov', 'avi', 'mkv', 'webm'];
        const lowered = url.toLowerCase();
        return videoExtensions.some(ext => lowered.endsWith(`.${ext}`)) ||
            lowered.includes('/video/') ||
            lowered.includes('resource_type=video');
    }

    private mapFacebookStories(stories: any[], account: SocialAccount): StoryDTO[] {
        return stories.map(story => ({
            id: `fb_story_${story.id}`,
            platform: 'facebook' as const,
            mediaUrl: story.media_url || story.full_picture,
            thumbnailUrl: story.full_picture,
            mediaType: story.media_type === 'VIDEO' ? 'video' as const : 'image' as const,
            timestamp: new Date(story.timestamp || story.created_time),
            permalink: story.permalink_url,
            accountId: account.id as string,
            accountName: account.name
        }));
    }

    private mapInstagramStories(stories: any[], account: SocialAccount): StoryDTO[] {
        return stories.map(story => ({
            id: `ig_story_${story.id}`,
            platform: 'instagram' as const,
            mediaUrl: story.media_url,
            thumbnailUrl: story.thumbnail_url || story.media_url,
            mediaType: story.media_type === 'VIDEO' ? 'video' as const : 'image' as const,
            timestamp: new Date(story.timestamp),
            permalink: story.permalink,
            accountId: account.id as string,
            accountName: account.name
        }));
    }
}

export const storiesHandler = new StoriesHandler();
