import { handleOAuthPopup } from './oauthHandler';

export const connectFacebookAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const authUrl = `${backendUrl}/api/accounts/auth/facebook?userId=${userId}`;

    return handleOAuthPopup(
        authUrl,
        'Facebook OAuth',
        'FACEBOOK_OAUTH_SUCCESS',
        'FACEBOOK_OAUTH_ERROR'
    );
};
