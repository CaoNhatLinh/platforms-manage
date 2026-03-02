import { handleOAuthPopup } from './oauthHandler';

export const connectGoogleAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const authUrl = `${backendUrl}/api/accounts/auth/google?userId=${userId}`;

    return handleOAuthPopup(
        authUrl,
        'Google OAuth',
        'GOOGLE_OAUTH_SUCCESS',
        'GOOGLE_OAUTH_ERROR'
    );
};
