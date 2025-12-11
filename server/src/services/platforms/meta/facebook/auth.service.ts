import axios from 'axios';
import { config } from '../../../../config/app.config';
import { META_GRAPH_API } from '../../../../constants/api.constants';

export class FacebookAuthService {

    async exchangeCodeForToken(authorizationCode: string): Promise<string> {
        try {
            const response = await axios.get(
                `${META_GRAPH_API.BASE_URL}/oauth/access_token`,
                {
                    params: {
                        client_id: config.facebookAppId,
                        client_secret: config.facebookAppSecret,
                        redirect_uri: config.facebookRedirectUri,
                        code: authorizationCode
                    }
                }
            );
            return response.data.access_token;
        } catch (error: any) {
            console.error('Facebook OAuth error:', error.response?.data || error.message);
            throw new Error(`Failed to exchange Facebook authorization code: ${error.response?.data?.error?.message || error.message}`);
        }
    }

    async getExchangeToken(shortLivedToken: string): Promise<string> {
        try {
            const response = await axios.get(
                `${META_GRAPH_API.BASE_URL}/oauth/access_token`,
                {
                    params: {
                        grant_type: 'fb_exchange_token',
                        client_id: config.facebookAppId,
                        client_secret: config.facebookAppSecret,
                        fb_exchange_token: shortLivedToken
                    }
                }
            );
            return response.data.access_token;
        } catch (error: any) {
            console.warn(`Failed to get long-lived token: ${error.message}`);
            // Fallback to short lived token or re-throw?
            // Original code just warned and used short lived.
            return shortLivedToken;
        }
    }

    async getPages(userAccessToken: string): Promise<any[]> {
        try {
            const response = await axios.get(
                `${META_GRAPH_API.BASE_URL}/me/accounts`,
                {
                    params: {
                        access_token: userAccessToken,
                        fields: 'id,name,access_token,category,picture{url},fan_count,instagram_business_account{id,username,profile_picture_url,followers_count}'
                    }
                }
            );
            return response.data.data || [];
        } catch (error: any) {
            throw new Error(`Failed to fetch Facebook pages: ${error.message}`);
        }
    }
}

export const facebookAuthService = new FacebookAuthService();
