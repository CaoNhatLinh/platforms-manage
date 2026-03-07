import { apiPath } from './apiPath';

export const authApi = {
    AUTH_VERIFY: apiPath('auth', 'verify'),
    OAUTH_FACEBOOK: apiPath('auth', 'facebook'),
    OAUTH_GOOGLE: apiPath('auth', 'google'),
    OAUTH_TIKTOK: apiPath('auth', 'tiktok'),
    USER: apiPath('user'),
    LOGOUT: apiPath('logout'),
};
