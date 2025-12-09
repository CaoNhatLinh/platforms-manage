import { SocialAccountsRepository } from '../../repositories/socialAccounts.repository';
import axios from 'axios';
import { META_GRAPH_API, GOOGLE_API } from '../../constants/api.constants';

export class TokenManagerService {
    private repository: SocialAccountsRepository;

    constructor() {
        this.repository = new SocialAccountsRepository();
    }

    
    async ensureValidToken(accountId: string): Promise<string> {
        const account = await this.repository.getSocialAccountById(accountId);

        if (!account) {
            throw new Error('Social account not found');
        }

        if (!account.expiresAt) {
            return account.accessToken;
        }

        const now = new Date();
        const expiryTime = new Date(account.expiresAt);
        const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

        if (expiryTime < fiveMinutesFromNow) {
            return await this.refreshToken(account);
        }

        return account.accessToken;
    }

    
    async ensureValidTokens(accountIds: string[]): Promise<Map<string, string>> {
        const tokenMap = new Map<string, string>();

        await Promise.all(
            accountIds.map(async (id) => {
                try {
                    const token = await this.ensureValidToken(id);
                    tokenMap.set(id, token);
                } catch (error) {
                    console.error(`Failed to get valid token for ${id}:`, error);
                }
            })
        );

        return tokenMap;
    }

    
    private async refreshToken(account: any): Promise<string> {
        switch (account.provider) {
            case 'google_business':
                return await this.refreshGoogleToken(account);
            case 'facebook_page':
            case 'instagram_business':
                return await this.extendFacebookToken(account);
            default:
                throw new Error(`Token refresh not implemented for provider: ${account.provider}`);
        }
    }

    
    private async refreshGoogleToken(account: any): Promise<string> {
        if (!account.refreshToken) {
            throw new Error('No refresh token available for Google account');
        }

        try {
            const response = await axios.post(
                `${GOOGLE_API.OAUTH_URL}/token`,
                {
                    refresh_token: account.refreshToken,
                    client_id: process.env.GOOGLE_CLIENT_ID,
                    client_secret: process.env.GOOGLE_CLIENT_SECRET,
                    grant_type: 'refresh_token'
                }
            );

            const { access_token } = response.data;
            const newExpiry = new Date();
            newExpiry.setHours(newExpiry.getHours() + 1);

            await this.repository.updateSocialAccount(account.id, {
                accessToken: access_token,
                expiresAt: newExpiry
            });

            return access_token;
        } catch (error: any) {
            throw new Error(`Failed to refresh Google token: ${error.message}`);
        }
    }

    
    private async extendFacebookToken(account: any): Promise<string> {
        try {
            const response = await axios.get(
                `${META_GRAPH_API.BASE_URL}/oauth/access_token`,
                {
                    params: {
                        grant_type: 'fb_exchange_token',
                        client_id: process.env.FACEBOOK_APP_ID,
                        client_secret: process.env.FACEBOOK_APP_SECRET,
                        fb_exchange_token: account.accessToken
                    }
                }
            );

            const newToken = response.data.access_token;
            const newExpiry = new Date();
            newExpiry.setDate(newExpiry.getDate() + 60);

            await this.repository.updateSocialAccount(account.id, {
                accessToken: newToken,
                expiresAt: newExpiry
            });

            return newToken;
        } catch (error: any) {
            console.warn(`Failed to extend Facebook token for ${account.id}, using existing token`);
            return account.accessToken;
        }
    }
}

export const tokenManagerService = new TokenManagerService();