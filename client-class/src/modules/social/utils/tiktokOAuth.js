import { DEFAULT_BACKEND_URL } from '../api/apiConfig';
import { handleOAuthPopup } from './oauthHandler';

import { API } from '../api';

const TIKTOK_AUTH_PATH = API.TIKTOK_AUTH;
const TIKTOK_SUCCESS_EVENT = 'TIKTOK_OAUTH_SUCCESS';
const TIKTOK_ERROR_EVENT = 'TIKTOK_OAUTH_ERROR';

const connectTikTokAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || DEFAULT_BACKEND_URL;
    const authUrl = `${backendUrl}${TIKTOK_AUTH_PATH}?userId=${userId}`;

    return handleOAuthPopup(authUrl, 'TikTok OAuth', TIKTOK_SUCCESS_EVENT, TIKTOK_ERROR_EVENT);
};

export { connectTikTokAccount };
