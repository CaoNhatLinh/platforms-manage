import { DEFAULT_BACKEND_URL } from '../api/apiConfig';
import { handleOAuthPopup } from './oauthHandler';
import { API } from '../api';

const connectFacebookAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || DEFAULT_BACKEND_URL;
    const authUrl = `${backendUrl}${API.ACCOUNTS_AUTH_FACEBOOK}?userId=${userId}`;

    return handleOAuthPopup(
        authUrl,
        'Facebook OAuth',
        'FACEBOOK_OAUTH_SUCCESS',
        'FACEBOOK_OAUTH_ERROR'
    );
};

export { connectFacebookAccount };
