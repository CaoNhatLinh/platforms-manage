/**
 * Instagram Services Index
 * Re-export tất cả Instagram services
 */

// Import individual services
import { instagramPostsService } from './ig.posts';
import { instagramStoriesService } from './ig.stories';
import { instagramMediaService } from './ig.media';
import { instagramInsightsService } from './ig.insights';

// Import utilities
import { delay, waitForContainer, isLikelyIgUserId, getIgUserIdFromPage, BASE_URL } from './ig.common';

// Backward compatibility - merged service object
export const instagramService = {
    // Posts
    fetchInstagramPosts: instagramPostsService.fetchInstagramPosts,
    getInstagramPost: instagramPostsService.getInstagramPost,
    publishToInstagram: instagramPostsService.publishToInstagram,
    publishInstagramPost: instagramPostsService.publishInstagramPost,

    // Stories
    publishInstagramStory: instagramStoriesService.publishInstagramStory,
    getInstagramStories: instagramStoriesService.getInstagramStories,

    // Media
    getInstagramMedia: instagramMediaService.getInstagramMedia,

    // Insights
    getMediaInsights: instagramInsightsService.getMediaInsights,
    getStoryWithInsights: instagramInsightsService.getStoryWithInsights,
    getAccountInsights: instagramInsightsService.getAccountInsights,
    getAccountInfo: instagramInsightsService.getAccountInfo,
    getRecentMediaWithInsights: instagramInsightsService.getRecentMediaWithInsights,
    getAudienceDemographics: instagramInsightsService.getAudienceDemographics,
    getFollowerGrowth: instagramInsightsService.getFollowerGrowth,
    getDetailedAccountInsights: instagramInsightsService.getDetailedAccountInsights,

    // Utilities (backward compat)
    waitForContainer
};

// Re-export individual services cho granular imports
export { instagramPostsService } from './ig.posts';
export { instagramStoriesService } from './ig.stories';
export { instagramMediaService } from './ig.media';
export { instagramInsightsService } from './ig.insights';

// Export utilities
export { delay, waitForContainer, isLikelyIgUserId, getIgUserIdFromPage } from './ig.common';
