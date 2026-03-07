import { apiClient as api } from './authService';
import { logError, logInfo } from '../utils';
import { API } from '../api';
export const getConnectedAccounts = async (page, limit, search) => {
    try {
        const params = {};
        if (page) params.page = page;
        if (limit) params.limit = limit;
        if (search) params.search = search;


        const response = await api.get(API.ACCOUNTS, { params });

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
        const response = await api.post(API.ACCOUNT_CONNECT_FACEBOOK, { accessToken });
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
        const response = await api.post(API.ACCOUNT_CONNECT_GOOGLE, { authorizationCode });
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
        const response = await api.post(API.ACCOUNT_CONNECT_TIKTOK, { authorizationCode });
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
        const response = await api.delete(API.ACCOUNT(accountId));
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

        const response = await api.post(API.ACCOUNT_REFRESH(accountId));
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


export const refreshAccountAvatars = async () => {
    try {
        const response = await api.post(API.ACCOUNTS_REFRESH_AVATARS);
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

/**
 * Fetch connected accounts with error handling wrapper.
 * Returns a normalized result: { success, accounts, error }.
 */
export const fetchConnectedAccountsWithAvatars = async () => {
    try {
        const result = await getConnectedAccounts();
        const accounts = result.data || result.accounts || [];
        return { success: true, accounts, error: null };
    } catch (error) {
        logError('[accountService] Failed to fetch accounts', error);
        return { success: false, accounts: [], error };
    }
};
