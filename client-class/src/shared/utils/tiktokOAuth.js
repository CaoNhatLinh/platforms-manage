import { handleOAuthPopup } from './oauthHandler';

export const connectTikTokAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const authUrl = `${backendUrl}/api/accounts/auth/tiktok?userId=${userId}`;

    return handleOAuthPopup(
        authUrl,
        'TikTok OAuth',
        'TIKTOK_OAUTH_SUCCESS',
        'TIKTOK_OAUTH_ERROR'
    );
};
