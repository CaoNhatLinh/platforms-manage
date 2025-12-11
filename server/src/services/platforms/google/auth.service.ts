import axios from 'axios';
import { config } from '../../../config/app.config';
import { GOOGLE_API } from '../../../constants/api.constants';

export class GoogleAuthService {

    async exchangeCodeForTokens(authorizationCode: string): Promise<{ access_token: string, refresh_token: string }> {
        try {
            const response = await axios.post(
                `${GOOGLE_API.OAUTH_URL}/token`,
                {
                    code: authorizationCode,
                    client_id: config.googleClientId,
                    client_secret: config.googleClientSecret,
                    redirect_uri: config.googleRedirectUri,
                    grant_type: 'authorization_code'
                }
            );

            const { access_token, refresh_token } = response.data;
            return { access_token, refresh_token };
        } catch (error: any) {
            console.error('Google OAuth error:', error.response?.data || error.message);
            throw new Error(`Failed to exchange Google authorization code: ${error.response?.data?.error_description || error.message}`);
        }
    }

    async refreshAccessToken(refreshToken: string): Promise<string> {
        try {
            const response = await axios.post(
                `${GOOGLE_API.OAUTH_URL}/token`,
                {
                    refresh_token: refreshToken,
                    client_id: config.googleClientId,
                    client_secret: config.googleClientSecret,
                    grant_type: 'refresh_token'
                }
            );
            return response.data.access_token;
        } catch (error: any) {
            throw new Error(`Failed to refresh Google token: ${error.message || error}`);
        }
    }

    async getBusinessAccounts(accessToken: string): Promise<any[]> {
        try {
            const locationsResponse = await axios.get(
                GOOGLE_API.BUSINESS_ACCOUNT_URL,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                }
            );
            return locationsResponse.data.accounts || [];
        } catch (error: any) {
            throw new Error(`Failed to fetch Google Business accounts: ${error.message || error}`);
        }
    }

    async getLocations(accessToken: string, accountName: string): Promise<any[]> {
        try {
            const response = await axios.get(
                `${GOOGLE_API.BUSINESS_INFO_URL}/${accountName}/locations`,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    },
                    params: {
                        readMask: 'name,title,storefrontAddress,profile'
                    }
                }
            );
            return response.data.locations || [];
        } catch (error: any) {
            throw new Error(`Failed to fetch locations for ${accountName}: ${error.message}`);
        }
    }
}

export const googleAuthService = new GoogleAuthService();
