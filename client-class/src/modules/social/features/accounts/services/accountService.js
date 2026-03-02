import { apiClient as api } from '@/modules/social/features/auth/services/authService';
import { logError, logInfo } from '@/shared/utils';
export const getConnectedAccounts = async (page, limit, search) => {
    try {
        const params = {};
        if (page) params.page = page;
        if (limit) params.limit = limit;
        if (search) params.search = search;


        const response = await api.get('/api/accounts', { params });

        const accounts = response.data.data;
        const meta = response.data.meta;

        logInfo('Connected Accounts', `Found ${accounts.length} accounts`);

        return {
            success: response.data.success,
            data: accounts,
            meta: meta,
            message: response.data.message
        };
    } catch (error) {
        logError('Get Connected Accounts Error', error);
        throw error;
    }
};
export const connectFacebookAccount = async (accessToken) => {
    try {
        const response = await api.post('/api/accounts/connect/facebook', { accessToken });
        logInfo('Facebook Connection', 'Successfully connected Facebook account');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Connect Facebook Error', error);
        throw error;
    }
};
export const connectGoogleAccount = async (authorizationCode) => {
    try {
        const response = await api.post('/api/accounts/connect/google', { authorizationCode });
        logInfo('Google Connection', 'Successfully connected Google account');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Connect Google Error', error);
        throw error;
    }
};
export const connectTikTokAccount = async (authorizationCode) => {
    try {
        const response = await api.post('/api/accounts/connect/tiktok', { authorizationCode });
        logInfo('TikTok Connection', 'Successfully connected TikTok account');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Connect TikTok Error', error);
        throw error;
    }
};
export const disconnectAccount = async (accountId) => {
    try {
        const response = await api.delete(`/api/accounts/${accountId}`);
        logInfo('Account Disconnection', 'Successfully disconnected account');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Disconnect Account Error', error);
        throw error;
    }
};
export const refreshGoogleToken = async (accountId) => {
    try {

        const response = await api.post(`/api/accounts/${accountId}/refresh`);
        logInfo('Google Token Refresh', 'Successfully refreshed Google token');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Refresh Google Token Error', error);
        throw error;
    }
};

export const getPagePosts = async (pageId, pageAccessToken,) => {
    try {
        const config = pageAccessToken ? { headers: { 'x-fb-access-token': pageAccessToken } } : {};
        const response = await api.get('/facebook/pages', config);
        logInfo('Page Posts', `Found ${response.data.data?.length || 0} posts`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    } catch (error) {
        logError('Get Posts Error', error);
        throw error;
    }
};

/**
 * Force-refresh avatars for all connected accounts.
 * Calls platform APIs (Instagram Graph, TikTok User Info) to fetch fresh CDN URLs
 * and persists them to the DB.
 *
 * @returns {{ success: boolean, data: { updated: number, accounts: Array } }}
 */
export const refreshAccountAvatars = async () => {
    try {
        const response = await api.post('/api/accounts/refresh-avatars');
        logInfo('Avatar Refresh', `Updated ${response.data?.data?.updated ?? 0} avatar(s)`);
        return {
            success: response.data.success,
            data: response.data.data,
        };
    } catch (error) {
        logError('Refresh Avatars Error', error);
        throw error;
    }
};
