/**
 * FacebookAuthProvider
 *
 * Infrastructure Layer - Facebook OAuth implementation
 */

import { config } from '@config/app.config';
import {
  IAuthProviderPort,
  TokenResult,
  ProviderUserInfo as UserInfo,
  PageInfo,
  BusinessAccount,
  LocationInfo,
} from '@domain/ports/IAuthProviderPort';
import { ILogger } from '@domain/ports/ILogger';
import axios from 'axios';

import { META_GRAPH_API } from '../../../constants';

export class FacebookAuthProvider implements IAuthProviderPort {
  private readonly refreshPromises: Map<string, Promise<TokenResult>> = new Map();

  constructor(private readonly logger: ILogger) { }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string): Promise<TokenResult> {
    try {
      const response = await axios.get(`${META_GRAPH_API.BASE_URL}/oauth/access_token`, {
        params: {
          client_id: config.facebookAppId,
          client_secret: config.facebookAppSecret,
          redirect_uri: config.facebookRedirectUri,
          code,
        },
        timeout: 10000,
      });

      const { access_token, expires_in } = response.data;
      const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000);

      this.logger.info('Facebook code exchanged for token', {
        action: 'facebook_oauth',
        platform: 'facebook',
      });

      return {
        accessToken: access_token,
        expiresAt,
      };
    } catch (error) {
      this.logger.error('Facebook token exchange failed', {
        action: 'facebook_oauth',
        platform: 'facebook',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Exchange short-lived token for long-lived token (60 days)
   */
  public async exchangeLongLivedToken(shortLivedToken: string): Promise<string> {
    try {
      const response = await axios.get(`${META_GRAPH_API.BASE_URL}/oauth/access_token`, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: config.facebookAppId,
          client_secret: config.facebookAppSecret,
          fb_exchange_token: shortLivedToken,
        },
        timeout: 10000,
      });

      return response.data.access_token;
    } catch (error) {
      this.logger.error('Facebook long-lived token exchange failed', {
        action: 'facebook_long_token',
        platform: 'facebook',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Refresh token - Facebook uses long-lived tokens, this re-exchanges
   */
  public async refreshToken(token: string): Promise<TokenResult> {
    // Coalesce multiple refresh requests for the same token
    const existingPromise = this.refreshPromises.get(token);
    if (existingPromise) {
      this.logger.info('Coalescing Facebook token refresh request', {
        action: 'facebook_refresh_coalesce',
        platform: 'facebook',
      });
      return existingPromise;
    }

    const refreshPromise = (async () => {
      try {
        // Facebook doesn't have traditional refresh tokens
        // Re-exchange the current token for a new long-lived one
        const newToken = await this.exchangeLongLivedToken(token);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 60);

        return {
          accessToken: newToken,
          refreshToken: newToken,
          expiresAt,
        };
      } finally {
        this.refreshPromises.delete(token);
      }
    })();

    this.refreshPromises.set(token, refreshPromise);
    return refreshPromise;
  }

  /**
   * Get user info from Facebook
   */
  public async getUserInfo(accessToken: string): Promise<UserInfo> {
    try {
      const response = await axios.get(`${META_GRAPH_API.BASE_URL}/me`, {
        params: {
          fields: 'id,name,picture.type(large)',
          access_token: accessToken,
        },
        timeout: 10000,
      });

      return {
        id: response.data.id,
        displayName: response.data.name,
        avatarUrl: response.data.picture?.data?.url,
      };
    } catch (error) {
      this.logger.error('Failed to get Facebook user info', {
        action: 'facebook_user_info',
        platform: 'facebook',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Get Facebook Pages managed by user
   */
  public async getPages(accessToken: string): Promise<PageInfo[]> {
    try {
      const response = await axios.get(`${META_GRAPH_API.BASE_URL}/me/accounts`, {
        params: {
          fields:
            'id,name,access_token,picture{url},instagram_business_account{id,username,profile_picture_url}',
          access_token: accessToken,
        },
        timeout: 10000,
      });

      const pages = (response.data.data || []).map((page: any) => ({
        id: page.id,
        name: page.name,
        accessToken: page.access_token,
        avatarUrl: page.picture?.data?.url,
        instagramBusinessAccount: page.instagram_business_account
          ? {
            id: page.instagram_business_account.id,
            username: page.instagram_business_account.username,
            avatar: page.instagram_business_account.profile_picture_url,
          }
          : undefined,
      }));

      this.logger.info('Facebook pages fetched', {
        action: 'facebook_get_pages',
        platform: 'facebook',
        metadata: { count: pages.length },
      });

      return pages;
    } catch (error) {
      this.logger.error('Failed to get Facebook pages', {
        action: 'facebook_get_pages',
        platform: 'facebook',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Not applicable for Facebook
   */
  public async getBusinessAccounts(_accessToken: string): Promise<BusinessAccount[]> {
    return [];
  }

  /**
   * Not applicable for Facebook
   */
  public async getLocations(_accessToken: string, _accountName: string): Promise<LocationInfo[]> {
    return [];
  }
}
