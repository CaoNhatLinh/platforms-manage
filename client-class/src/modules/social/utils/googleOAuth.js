import { DEFAULT_BACKEND_URL } from '../api/apiConfig';
import { handleOAuthPopup } from './oauthHandler';
import { API } from '../api';

const connectGoogleAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || DEFAULT_BACKEND_URL;
    const authUrl = `${backendUrl}${API.ACCOUNTS_AUTH_GOOGLE}?userId=${userId}`;

    return handleOAuthPopup(
        authUrl,
        'Google OAuth',
        'GOOGLE_OAUTH_SUCCESS',
        'GOOGLE_OAUTH_ERROR'
    );
};

export { connectGoogleAccount };
