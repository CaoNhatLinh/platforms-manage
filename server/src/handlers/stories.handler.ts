/**
 * Stories Handler (Clean Architecture)
 * Orchestrates story operations across platforms
 */

import { metaService } from '../services/platforms/meta';
import { SocialAccount } from '../types';
import { storiesRepository } from '../repositories/stories.repository';
import { normalizeMediaType, buildMediaFromStory, isVideoUrl } from '../utils/mediaUtils';

export interface StoryDTO {
    id: string;
    platform: 'facebook' | 'instagram';
    mediaType: 'image' | 'video';
    media?: { type: 'image' | 'video'; url: string; thumbnailUrl?: string }[];
    source?: string;         // Direct media URL (video source or photo URL)
    thumbnail_url?: string;  // Direct thumbnail URL
    timestamp: Date;
    link?: string;
    accountId: string;
    accountName: string;
    status?: 'PUBLISHED' | 'ARCHIVED';  // Story status
    insights?: {
        reach?: number;
        impressions?: number;
        views?: number;    // Tách riêng view
        exits?: number;
        replies?: number;
        tapsForward?: number;
        tapsBack?: number;
        reactions?: number; // New: pages_fb_story_thread_lightweight_reactions
        shares?: number;    // New: pages_fb_story_shares
        interactions?: number; // New: story_interaction
    };
}

export interface StoryFilterOptions {
    status?: 'PUBLISHED' | 'ARCHIVED' | 'ALL';
    since?: number;  // Unix timestamp
    until?: number;  // Unix timestamp
    limit?: number;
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
     * Get stories from a specific platform account with optional filters
     */
    async getStories(account: SocialAccount, options?: StoryFilterOptions): Promise<StoryDTO[]> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                const stories = await metaService.facebook.getPageStories(
                    account.providerId,
                    account.accessToken,
                    options  // Pass filter options
                );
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
                const isVideo = isVideoUrl(options.mediaUrl);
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


    private mapFacebookStories(stories: any[], account: SocialAccount): StoryDTO[] {
        return stories.map(story => {
            const mediaType = normalizeMediaType(story.media_type);
            const media = buildMediaFromStory(story);

            // Parse story_insights from API
            const storyInsights = story.story_insights?.data;
            const insightsMap: Record<string, number> = {};

            // Only log if insights are found (don't spam console for archived stories)
            if (storyInsights && Array.isArray(storyInsights)) {
                for (const metric of storyInsights) {
                    insightsMap[metric.name] = metric.values?.[0]?.value || 0;
                }
            }
            // Note: Archived stories (>24h) typically don't have insights available

            return {
                id: `fb_story_${story.post_id || story.id}`,
                platform: 'facebook' as const,
                mediaType,
                media: media.length > 0 ? media : undefined,
                source: story.source,           // Direct pass source URL
                thumbnail_url: story.thumbnail_url,  // Direct pass thumbnail
                timestamp: new Date(story.creation_time ? story.creation_time * 1000 : story.timestamp),
                link: story.url || story.permalink_url,
                accountId: account.id as string,
                accountName: account.name,
                status: story.status,  // PUBLISHED or ARCHIVED
                insights: {
                    reach: insightsMap['page_story_impressions_by_story_id_unique'] || 0,
                    impressions: insightsMap['page_story_impressions_by_story_id'] || 0,
                    views: insightsMap['story_media_view'] || insightsMap['page_story_impressions_by_story_id'] || 0,
                    replies: insightsMap['pages_fb_story_replies'] || 0,
                    reactions: insightsMap['pages_fb_story_thread_lightweight_reactions'] || 0,
                    shares: insightsMap['pages_fb_story_shares'] || 0,
                    interactions: insightsMap['story_interaction'] || 0,
                    // Keep old fields for backward compatibility/zeros for now as we removed them from request
                    exits: 0,
                    tapsForward: 0,
                    tapsBack: 0
                }
            };
        });
    }

    private mapInstagramStories(stories: any[], account: SocialAccount): StoryDTO[] {
        return stories.map(story => {
            const mediaType = normalizeMediaType(story.media_type);
            const media = buildMediaFromStory(story);

            return {
                id: `ig_story_${story.id}`,
                platform: 'instagram' as const,
                mediaType,
                media: media.length > 0 ? media : undefined,
                timestamp: new Date(story.timestamp),
                link: story.permalink,
                accountId: account.id as string,
                accountName: account.name
            };
        });
    }
}

export const storiesHandler = new StoriesHandler();
