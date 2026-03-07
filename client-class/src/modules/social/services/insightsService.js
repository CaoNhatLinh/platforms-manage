import { apiClient as api } from './authService';
import { API } from '../api';
import { toQueryString, withQuery } from '../utils/urlUtils';

const DEFAULT_CONTENT_TYPE = 'all';
const DEFAULT_LIMIT = 10;
const DEFAULT_PERIOD = 'days_28';
const DEFAULT_SORT_BY = 'views';

const normalizeResponse = (response) => ({
    success: response.data.success,
    data: response.data.data,
    message: response.data.message
});

export const insightsService = {
    getAccountProfile: async (accountId) => {
        const response = await api.get(API.INSIGHTS_PROFILE(accountId));
        return normalizeResponse(response);
    },

    getPageOverview: async (accountId) => {
        const response = await api.get(API.INSIGHTS_PAGE_OVERVIEW(accountId));
        return normalizeResponse(response);
    },

    getOverviewMetrics: async (accountId) => {
        const response = await api.get(API.INSIGHTS_OVERVIEW(accountId));
        return normalizeResponse(response);
    },

    getResultsMetrics: async (accountId, since, until) => {
        const response = await api.get(withQuery(API.INSIGHTS_RESULTS(accountId), {
            since,
            until,
        }));
        return normalizeResponse(response);
    },

    getContentMetrics: async (accountId, contentType = DEFAULT_CONTENT_TYPE, options = {}) => {
        const { since, until, limit = DEFAULT_LIMIT } = options;
        const response = await api.get(withQuery(API.INSIGHTS_CONTENT(accountId), {
            type: contentType,
            limit,
            since,
            until,
        }));
        return normalizeResponse(response);
    },

    getPageInsights: async (accountId, since, until, contentType) => {
        const response = await api.get(withQuery(API.INSIGHTS_PAGE_BASE(accountId), {
            since,
            until,
            contentType,
        }));
        return normalizeResponse(response);
    },

    getVideoAnalytics: async (accountId, period = DEFAULT_PERIOD) => {
        const response = await api.get(withQuery(API.INSIGHTS_VIDEO_ANALYTICS(accountId), { period }));
        return normalizeResponse(response);
    },

    getAudienceGrowth: async (accountId, period = DEFAULT_PERIOD) => {
        const response = await api.get(withQuery(API.INSIGHTS_AUDIENCE_GROWTH(accountId), { period }));
        return normalizeResponse(response);
    },

    getPostDistribution: async (accountId) => {
        const response = await api.get(API.INSIGHTS_POST_DISTRIBUTION(accountId));
        return normalizeResponse(response);
    },

    getPostInsights: async (postId, accountId) => {
        const response = await api.get(API.INSIGHTS_POST(postId, accountId));
        return normalizeResponse(response);
    },

    getTopContent: async (accountId, options = {}) => {
        const { limit = DEFAULT_LIMIT, sortBy = DEFAULT_SORT_BY, contentType = DEFAULT_CONTENT_TYPE, since, until } = options;
        const response = await api.get(withQuery(API.INSIGHTS_TOP_CONTENT(accountId), {
            limit,
            sortBy,
            contentType,
            since,
            until,
        }));
        return normalizeResponse(response);
    },

    getContentStats: async (accountId, options = {}) => {
        const { since, until } = options;
        const queryString = toQueryString({ since, until });
        const url = API.INSIGHTS_CONTENT_STATS(accountId, queryString);
        const response = await api.get(url);
        return normalizeResponse(response);
    },

    getMetricChart: async (accountId, metric, options = {}) => {
        const { since, until, contentType } = options;
        const params = toQueryString({ metric, since, until, contentType });
        const response = await api.get(API.INSIGHTS_METRIC_CHART(accountId, params));
        return normalizeResponse(response);
    },

    getEngagementBreakdown: async (accountId, options = {}) => {
        const { since, until } = options;
        const params = toQueryString({ since, until });
        const response = await api.get(API.INSIGHTS_ENGAGEMENT(accountId, params));
        return normalizeResponse(response);
    }
};

export default insightsService;
