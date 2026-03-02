/**
 * Insights Service - Frontend API calls for page/account insights
 */

import { apiClient as api } from '@/modules/social/features/auth/services/authService';

export const insightsService = {
    /**
     * Get account profile info for dashboard header
     * @param {string} accountId - Social account ID
     */
    getAccountProfile: async (accountId) => {
        const response = await api.get(`/api/insights/${accountId}/profile`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Refresh avatars for a list of accounts by fetching fresh profile data
     * @param {Array} accounts - List of account objects
     * @returns {Promise<Array>} Accounts with updated avatars
     */
    /**
     * @deprecated Backend now returns stable avatar URLs via enrichAccountsWithStableAvatars.
     * Facebook uses Graph API redirect URLs that never expire.
     * The AccountAvatar component handles broken images with a fallback.
     * This function is kept for backward compatibility but is no longer called.
     */
    refreshAccountAvatars: async (accounts) => {
        // No-op: backend now returns stable avatar URLs
        return accounts || [];
    },

    /**
     * Get page overview with insights (LEGACY)
     * @param {string} accountId - Social account ID
     */
    getPageOverview: async (accountId) => {
        const response = await api.get(`/api/insights/page/${accountId}/overview`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * NEW API v2: Get Overview tab metrics
     * @param {string} accountId - Social account ID
     */
    getOverviewMetrics: async (accountId) => {
        const response = await api.get(`/api/insights/${accountId}/overview`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * NEW API v2: Get Results tab metrics with charts
     * @param {string} accountId - Social account ID
     * @param {number} since - Unix timestamp start
     * @param {number} until - Unix timestamp end
     */
    getResultsMetrics: async (accountId, since, until) => {
        const params = new URLSearchParams();
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());
        const queryString = params.toString() ? `?${params.toString()}` : '';
        const response = await api.get(`/api/insights/${accountId}/results${queryString}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * NEW API v2: Get Content tab metrics
     * @param {string} accountId - Social account ID
     * @param {string} contentType - all|posts|reels|stories
     * @param {Object} options - Query options
     */
    getContentMetrics: async (accountId, contentType = 'all', options = {}) => {
        const { since, until, limit = 10 } = options;
        const params = new URLSearchParams({ type: contentType, limit: limit.toString() });
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());
        const response = await api.get(`/api/insights/${accountId}/content?${params}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get basic page insights with date range
     * @param {string} accountId - Social account ID
     * @param {number} since - Unix timestamp (seconds) start date
     * @param {number} until - Unix timestamp (seconds) end date
     */
    getPageInsights: async (accountId, since, until, contentType) => {
        const params = new URLSearchParams();
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());
        if (contentType) params.append('contentType', contentType);

        const queryString = params.toString() ? `?${params.toString()}` : '';
        const response = await api.get(`/api/insights/page/${accountId}${queryString}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get video analytics for page
     * @param {string} accountId - Social account ID
     * @param {string} period - day | week | days_28
     */
    getVideoAnalytics: async (accountId, period = 'days_28') => {
        const response = await api.get(`/api/insights/page/${accountId}/video-analytics?period=${period}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get audience growth data
     * @param {string} accountId - Social account ID
     * @param {string} period - day | week | days_28
     */
    getAudienceGrowth: async (accountId, period = 'days_28') => {
        const response = await api.get(`/api/insights/page/${accountId}/audience-growth?period=${period}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get post distribution for pie chart
     * @param {string} accountId - Social account ID
     */
    getPostDistribution: async (accountId) => {
        const response = await api.get(`/api/insights/page/${accountId}/post-distribution`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get extended post insights (views, reach, reactions, clicks)
     * @param {string} postId - Post ID
     * @param {string} accountId - Social account ID for auth
     */
    getPostInsights: async (postId, accountId) => {
        const response = await api.get(`/api/insights/post/${postId}?accountId=${accountId}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get top performing content for dashboard
     * @param {string} accountId - Social account ID
     * @param {Object} options - Query options
     * @param {number} options.limit - Number of items (default 10)
     * @param {string} options.sortBy - Sort by 'views' or 'engagement'
     * @param {string} options.contentType - Filter by 'all', 'posts', 'stories', 'reels', 'live'
     * @param {number} options.since - Start date (unix timestamp)
     * @param {number} options.until - End date (unix timestamp)
     */
    getTopContent: async (accountId, options = {}) => {
        const { limit = 10, sortBy = 'views', contentType = 'all', since, until } = options;
        const params = new URLSearchParams({
            limit: limit.toString(),
            sortBy,
            contentType
        });
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());

        const response = await api.get(`/api/insights/page/${accountId}/top-content?${params}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get content statistics by type
     * @param {string} accountId - Social account ID
     * @param {Object} options - Query options
     * @param {number} options.since - Start date (unix timestamp)
     * @param {number} options.until - End date (unix timestamp)
     */
    getContentStats: async (accountId, options = {}) => {
        const { since, until } = options;
        const params = new URLSearchParams();
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());

        const queryString = params.toString();
        const url = `/api/insights/page/${accountId}/content-stats${queryString ? `?${queryString}` : ''}`;
        const response = await api.get(url);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * NEW: Get chart data for a specific metric with breakdowns
     * @param {string} accountId - Social account ID
     * @param {string} metric - Metric type: 'views' | 'interactions' | 'threeSecondViews' | 'watchTime' | 'reach' | 'follows'
     * @param {Object} options - Query options
     * @param {number} options.since - Start date (unix timestamp seconds)
     * @param {number} options.until - End date (unix timestamp seconds)
     * @param {string} options.contentType - Filter by 'all', 'posts', 'reels', 'stories'
     */
    getMetricChart: async (accountId, metric, options = {}) => {
        const { since, until, contentType } = options;
        const params = new URLSearchParams({ metric });
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());
        if (contentType) params.append('contentType', contentType);

        const response = await api.get(`/api/insights/${accountId}/metric-chart?${params}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    },

    /**
     * Get engagement breakdown (likes, comments, etc)
     * @param {string} accountId - Social account ID
     * @param {Object} options - Query options
     */
    getEngagementBreakdown: async (accountId, options = {}) => {
        const { since, until } = options;
        const params = new URLSearchParams();
        if (since) params.append('since', since.toString());
        if (until) params.append('until', until.toString());
        const response = await api.get(`/api/insights/${accountId}/engagement?${params}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }
};

export default insightsService;
