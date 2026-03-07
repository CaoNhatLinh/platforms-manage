import { apiPath, appendPath, withQuery } from './apiPath';

const INSIGHTS = apiPath('insights');
const INSIGHTS_PAGE = appendPath(INSIGHTS, 'page');

export const insightsApi = {
    INSIGHTS_PROFILE: (accountId) => appendPath(INSIGHTS, accountId, 'profile'),
    INSIGHTS_PAGE_OVERVIEW: (accountId) => appendPath(INSIGHTS_PAGE, accountId, 'overview'),
    INSIGHTS_OVERVIEW: (accountId) => appendPath(INSIGHTS, accountId, 'overview'),
    INSIGHTS_RESULTS: (accountId) => appendPath(INSIGHTS, accountId, 'results'),
    INSIGHTS_CONTENT: (accountId) => appendPath(INSIGHTS, accountId, 'content'),
    INSIGHTS_PAGE_BASE: (accountId) => appendPath(INSIGHTS_PAGE, accountId),
    INSIGHTS_VIDEO_ANALYTICS: (accountId) => appendPath(INSIGHTS_PAGE, accountId, 'video-analytics'),
    INSIGHTS_AUDIENCE_GROWTH: (accountId) => appendPath(INSIGHTS_PAGE, accountId, 'audience-growth'),
    INSIGHTS_POST_DISTRIBUTION: (accountId) => appendPath(INSIGHTS_PAGE, accountId, 'post-distribution'),
    INSIGHTS_POST: (postId, accountId) => withQuery(appendPath(INSIGHTS, 'post', postId), { accountId }),
    INSIGHTS_TOP_CONTENT: (accountId) => appendPath(INSIGHTS_PAGE, accountId, 'top-content'),
    INSIGHTS_CONTENT_STATS: (accountId, queryString) =>
        withQuery(appendPath(INSIGHTS_PAGE, accountId, 'content-stats'), queryString),
    INSIGHTS_METRIC_CHART: (accountId, params) => withQuery(appendPath(INSIGHTS, accountId, 'metric-chart'), params),
    INSIGHTS_ENGAGEMENT: (accountId, params) => withQuery(appendPath(INSIGHTS, accountId, 'engagement'), params),
};
