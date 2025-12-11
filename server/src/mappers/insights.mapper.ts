/**
 * Insights Mapper
 * Maps raw platform insights to unified DTOs
 */

import { PostInsightsDTO, PageInsightsDTO, VideoInsightsDTO, StoryInsightsDTO, FacebookReactionsDTO } from '../types/dtos/insights.dto';

export const insightsMapper = {
    /**
     * Map Facebook post insights to DTO
     */
    fromFacebookPost(raw: any): PostInsightsDTO {
        if (!raw) return {};

        return {
            impressions: raw.post_impressions || 0,
            reach: raw.post_impressions_unique || 0,
            engagement: raw.post_engaged_users || 0,
            likes: raw.post_reactions_like_total || 0,
            comments: raw.post_comments || 0,
            shares: raw.post_shares || 0
        };
    },

    /**
     * Map Facebook video insights to DTO
     */
    fromFacebookVideo(raw: any): VideoInsightsDTO {
        if (!raw) return {};

        return {
            plays: raw.total_video_views || 0,
            totalViews: raw.total_video_views || 0,
            uniqueViews: raw.total_video_views_unique || 0,
            avgWatchTime: raw.total_video_avg_time_watched || 0,
            completeViews: raw.total_video_complete_views || 0
        };
    },

    /**
     * Map Instagram post/reel insights to DTO
     */
    fromInstagramMedia(raw: any): PostInsightsDTO {
        if (!raw) return {};

        return {
            reach: raw.reach || 0,
            impressions: raw.impressions || 0,
            engagement: raw.engagement || 0,
            saves: raw.saved || 0,
            likes: raw.likes || 0,
            comments: raw.comments || 0,
            shares: raw.shares || 0,
            plays: raw.plays || 0,
            totalInteractions: raw.total_interactions || 0
        };
    },

    /**
     * Map story insights to DTO
     */
    fromStory(raw: any): StoryInsightsDTO {
        if (!raw) return {};

        return {
            reach: raw.reach || 0,
            impressions: raw.impressions || 0,
            exits: raw.exits || 0,
            replies: raw.replies || 0,
            tapsForward: raw.taps_forward || 0,
            tapsBack: raw.taps_back || 0
        };
    },

    /**
     * Map Facebook page insights to DTO
     */
    fromFacebookPage(raw: any, period: string = 'day'): PageInsightsDTO {
        if (!raw) return { period };

        return {
            followers: raw.page_fans || 0,
            followersGrowth: raw.page_fan_adds || 0,
            reach: raw.page_impressions_unique || 0,
            impressions: raw.page_impressions || 0,
            engagementRate: raw.page_engagement || 0,
            period
        };
    },

    /**
     * Extract Facebook reactions breakdown
     */
    extractReactions(post: any): FacebookReactionsDTO {
        return {
            like: post.reactions_like?.summary?.total_count || 0,
            love: post.reactions_love?.summary?.total_count || 0,
            care: post.reactions_care?.summary?.total_count || 0,
            haha: post.reactions_haha?.summary?.total_count || 0,
            wow: post.reactions_wow?.summary?.total_count || 0,
            sad: post.reactions_sad?.summary?.total_count || 0,
            angry: post.reactions_angry?.summary?.total_count || 0
        };
    },

    /**
     * Merge post insights with video insights
     */
    mergeWithVideo(postInsights: PostInsightsDTO, videoInsights: VideoInsightsDTO): PostInsightsDTO {
        return {
            ...postInsights,
            plays: videoInsights.plays || postInsights.plays,
            ...videoInsights
        };
    }
};
