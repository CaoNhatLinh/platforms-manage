import { SocialAccountsRepository } from '../repositories/socialAccounts.repository';
import { SocialAccount } from '../types';
import axios from 'axios';
import { config } from '../config/env';
import { META_GRAPH_API, GOOGLE_API } from '../constants/api.constants';

export class SocialAccountsService {
  private repository = new SocialAccountsRepository();

  

  
  async connectFacebookAccountWithCode(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    try {
      const tokenResponse = await axios.get(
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

      const userAccessToken = tokenResponse.data.access_token;
      return await this.connectFacebookAccount(userId, userAccessToken);
    } catch (error: any) {
      console.error('Facebook OAuth error:', error.response?.data || error.message);
      throw new Error(`Failed to exchange Facebook authorization code: ${error.response?.data?.error?.message || error.message}`);
    }
  }

  
  async connectFacebookAccount(
    userId: string,
    userAccessToken: string
  ): Promise<SocialAccount[]> {
    try {
      const pagesResponse = await axios.get(
        `${META_GRAPH_API.BASE_URL}/me/accounts`,
        {
          params: {
            access_token: userAccessToken,
            fields: 'id,name,access_token,category,picture{url},fan_count,instagram_business_account{id,username,profile_picture_url,followers_count}'
          }
        }
      );

      const pages = pagesResponse.data.data || [];
      const createdAccounts: SocialAccount[] = [];

      for (const page of pages) {
        let longLivedToken = page.access_token;

        try {
          const tokenResponse = await axios.get(
            `${META_GRAPH_API.BASE_URL}/oauth/access_token`,
            {
              params: {
                grant_type: 'fb_exchange_token',
                client_id: config.facebookAppId,
                client_secret: config.facebookAppSecret,
                fb_exchange_token: page.access_token
              }
            }
          );
          longLivedToken = tokenResponse.data.access_token;
        } catch (error) {
          console.warn(`Failed to get long-lived token for page ${page.id}, using short-lived token`);
        }

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 60);

        const facebookAccount: Omit<SocialAccount, 'id'> = {
          userId,
          provider: 'facebook_page',
          providerId: page.id,
          name: page.name,
          accessToken: longLivedToken,
          avatar: page.picture?.data?.url,
          expiresAt,
          connectedInstagram: page.instagram_business_account ? {
            instagramId: page.instagram_business_account.id,
            username: page.instagram_business_account.username
          } : undefined
        };

        const savedAccount = await this.repository.createSocialAccount(facebookAccount);
        createdAccounts.push(savedAccount);

        if (page.instagram_business_account) {
          const instagramAccount: Omit<SocialAccount, 'id'> = {
            userId,
            provider: 'instagram_business',
            providerId: page.instagram_business_account.id,
            name: page.instagram_business_account.username,
            accessToken: longLivedToken,
            avatar: page.instagram_business_account.profile_picture_url,
            expiresAt
          };

          const savedIgAccount = await this.repository.createSocialAccount(instagramAccount);
          createdAccounts.push(savedIgAccount);
        }
      }

      return createdAccounts;
    } catch (error: any) {
      throw new Error(`Failed to connect Facebook account: ${error.message || error}`);
    }
  }

  

  
  async connectGoogleAccountWithCode(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    try {
      const tokenResponse = await axios.post(
        `${GOOGLE_API.OAUTH_URL}/token`,
        {
          code: authorizationCode,
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: config.googleRedirectUri,
          grant_type: 'authorization_code'
        }
      );

      const { access_token, refresh_token } = tokenResponse.data;

      if (!refresh_token) {
        throw new Error('No refresh token received from Google. User may need to re-authorize with prompt=consent');
      }

      return await this.fetchAndSaveGoogleAccounts(userId, access_token, refresh_token);
    } catch (error: any) {
      console.error('Google OAuth error:', error.response?.data || error.message);
      throw new Error(`Failed to exchange Google authorization code: ${error.response?.data?.error_description || error.message}`);
    }
  }

  
  async fetchAndSaveGoogleAccounts(
    userId: string,
    accessToken: string,
    refreshToken: string
  ): Promise<SocialAccount[]> {
    try {
      const locationsResponse = await axios.get(
        GOOGLE_API.BUSINESS_ACCOUNT_URL,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      console.log(locationsResponse.data);
      const accounts = locationsResponse.data.accounts || [];
      const createdAccounts: SocialAccount[] = [];

      for (const account of accounts) {
        const locationsListResponse = await axios.get(
          `${GOOGLE_API.BUSINESS_INFO_URL}/${account.name}/locations`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            },
            params: {
              readMask: 'name,title,storefrontAddress,profile'
            }
          }
        );

        const locations = locationsListResponse.data.locations || [];

        for (const location of locations) {
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 1);

          const googleAccount: Omit<SocialAccount, 'id'> = {
            userId,
            provider: 'google_business',
            providerId: `${account.name}/${location.name}`,
            name: location.title,
            accessToken: accessToken,
            refreshToken: refreshToken,
            avatar: location.profile?.profilePhotoUrl,
            expiresAt
          };

          const savedAccount = await this.repository.createSocialAccount(googleAccount);
          createdAccounts.push(savedAccount);
        }
      }

      return createdAccounts;
    } catch (error: any) {
      throw new Error(`Failed to fetch Google Business accounts: ${error.message || error}`);
    }
  }

  
  async connectGoogleAccount(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    try {
      const tokenResponse = await axios.post(
        `${GOOGLE_API.OAUTH_URL}/token`,
        {
          code: authorizationCode,
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: config.googleRedirectUri,
          grant_type: 'authorization_code'
        }
      );

      const { access_token, refresh_token } = tokenResponse.data;

      if (!refresh_token) {
        throw new Error('No refresh token received from Google. User may need to re-authorize with prompt=consent');
      }

      return await this.fetchAndSaveGoogleAccounts(userId, access_token, refresh_token);
    } catch (error: any) {
      throw new Error(`Failed to connect Google account: ${error.message || error}`);
    }
  }

  
  async refreshGoogleToken(accountId: string): Promise<void> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.provider !== 'google_business' || !account.refreshToken) {
      throw new Error('Invalid Google account or no refresh token');
    }

    try {
      const tokenResponse = await axios.post(
        `${GOOGLE_API.OAUTH_URL}/token`,
        {
          refresh_token: account.refreshToken,
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          grant_type: 'refresh_token'
        }
      );

      const { access_token } = tokenResponse.data;
      const newExpiry = new Date();
      newExpiry.setHours(newExpiry.getHours() + 1);

      await this.repository.updateSocialAccount(accountId, {
        accessToken: access_token,
        expiresAt: newExpiry
      });
    } catch (error: any) {
      throw new Error(`Failed to refresh Google token: ${error.message || error}`);
    }
  }

  
  async ensureValidGoogleToken(accountId: string): Promise<string> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.provider !== 'google_business') {
      throw new Error('Invalid Google account');
    }

    const now = new Date();
    const expiryTime = account.expiresAt ? new Date(account.expiresAt) : new Date(0);
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

    if (expiryTime < fiveMinutesFromNow) {
      await this.refreshGoogleToken(accountId);
      const updatedAccount = await this.repository.getSocialAccountById(accountId);
      return updatedAccount!.accessToken;
    }

    return account.accessToken;
  }

  

  
  async getUserSocialAccounts(userId: string): Promise<SocialAccount[]> {
    return this.repository.getSocialAccountsByUserId(userId);
  }

  
  async disconnectSocialAccount(userId: string, accountId: string): Promise<void> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.userId !== userId) {
      throw new Error('Account not found or access denied');
    }

    await this.repository.deleteSocialAccount(accountId);
  }
}

export const socialAccountsService = new SocialAccountsService();