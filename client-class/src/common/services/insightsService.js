/**
 * Insights Service - Frontend API calls for page/account insights
 */

import { apiClient as api } from '@/features/auth/services/authService';

export const insightsService = {
    /**
     * Get page overview with insights
     * @param {string} accountId - Social account ID
     */
    getPageOverview: async (accountId) => {
        const response = await api.get(`/api/insights/page/${accountId}/overview`);
        return response.data;
    },

    /**
     * Get basic page insights with period
     * @param {string} accountId - Social account ID
     * @param {string} period - day | week | days_28
     */
    getPageInsights: async (accountId, period = 'days_28') => {
        const response = await api.get(`/api/insights/page/${accountId}?period=${period}`);
        return response.data;
    },

    /**
     * Get video analytics for page
     * @param {string} accountId - Social account ID
     * @param {string} period - day | week | days_28
     */
    getVideoAnalytics: async (accountId, period = 'days_28') => {
        const response = await api.get(`/api/insights/page/${accountId}/video-analytics?period=${period}`);
        return response.data;
    },

    /**
     * Get audience growth data
     * @param {string} accountId - Social account ID
     * @param {string} period - day | week | days_28
     */
    getAudienceGrowth: async (accountId, period = 'days_28') => {
        const response = await api.get(`/api/insights/page/${accountId}/audience-growth?period=${period}`);
        return response.data;
    },

    /**
     * Get post distribution for pie chart
     * @param {string} accountId - Social account ID
     */
    getPostDistribution: async (accountId) => {
        const response = await api.get(`/api/insights/page/${accountId}/post-distribution`);
        return response.data;
    },

    /**
     * Get extended post insights (views, reach, reactions, clicks)
     * @param {string} postId - Post ID
     * @param {string} accountId - Social account ID for auth
     */
    getPostInsights: async (postId, accountId) => {
        const response = await api.get(`/api/insights/post/${postId}?accountId=${accountId}`);
        return response.data;
    }
};

export default insightsService;


