import { apiClient as api } from '@/features/auth/services/authService';
import { logError, logInfo } from '@/utils/helpers';
export const getConnectedAccounts = async () => {
    try {
        const response = await api.get('/api/accounts');
        logInfo('Connected Accounts', `Found ${response.data.data.length} accounts`);
        return response.data.data;
    } catch (error) {
        logError('Get Connected Accounts Error', error);
        throw error;
    }
};
export const connectFacebookAccount = async (accessToken) => {
    try {
        const response = await api.post('/api/accounts/connect/facebook', { accessToken });
        logInfo('Facebook Connection', 'Successfully connected Facebook account');
        return response.data.data;
    } catch (error) {
        logError('Connect Facebook Error', error);
        throw error;
    }
};
export const connectGoogleAccount = async (authorizationCode) => {
    try {
        const response = await api.post('/api/accounts/connect/google', { authorizationCode });
        logInfo('Google Connection', 'Successfully connected Google account');
        return response.data.data;
    } catch (error) {
        logError('Connect Google Error', error);
        throw error;
    }
};
export const disconnectAccount = async (accountId) => {
    try {
        const response = await api.delete(`/api/accounts/${accountId}`);
        logInfo('Account Disconnection', 'Successfully disconnected account');
        return response.data;
    } catch (error) {
        logError('Disconnect Account Error', error);
        throw error;
    }
};
export const refreshGoogleToken = async (accountId) => {
    try {
        
        const response = await api.post(`/api/accounts/${accountId}/refresh`);
        logInfo('Google Token Refresh', 'Successfully refreshed Google token');
        return response.data;
    } catch (error) {
        logError('Refresh Google Token Error', error);
        throw error;
    }
};
export const getUserPages = async (fbAccessToken) => {
    try {
        const accounts = await getConnectedAccounts();
        return accounts.filter(account => account.provider === 'facebook_page' || account.provider === 'instagram_business');
    } catch (error) {
        logError('Get Pages Error', error);
        throw error;
    }
};
export const getPagePosts = async (pageId, pageAccessToken, platform) => {
    try {
        const config = pageAccessToken ? { headers: { 'x-fb-access-token': pageAccessToken } } : {};
        const response = await api.get('/facebook/pages', config);
        logInfo('Page Posts', `Found ${response.data.data.length} posts`);
        return response.data.data;
    } catch (error) {
        logError('Get Posts Error', error);
        throw error;
    }
};