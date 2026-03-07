/**
 * GoogleAuthProvider
 *
 * Infrastructure Layer - Google OAuth implementation for Google Business Profile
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
import { GOOGLE_API } from '@constants';
import axios from 'axios';

const GOOGLE_TOKEN_URL = GOOGLE_API.OAUTH_URL;
const GOOGLE_USERINFO_URL = GOOGLE_API.USERINFO_URL;
const GBP_ACCOUNT_URL = GOOGLE_API.BUSINESS_ACCOUNT_URL;
const GBP_INFO_URL = GOOGLE_API.BUSINESS_INFO_URL;

export class GoogleAuthProvider implements IAuthProviderPort {
  private readonly refreshPromises: Map<string, Promise<TokenResult>> = new Map();

  constructor(private readonly logger: ILogger) { }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string): Promise<TokenResult> {
    try {
      const response = await axios.post(GOOGLE_TOKEN_URL, null, {
        params: {
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: config.googleRedirectUri,
          grant_type: 'authorization_code',
          code,
        },
        timeout: 10000,
      });

      const { access_token, refresh_token, expires_in } = response.data;
      const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000);

      this.logger.info('Google code exchanged for token', {
        action: 'google_oauth',
        platform: 'google',
      });

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt,
      };
    } catch (error) {
      this.logger.error('Google token exchange failed', {
        action: 'google_oauth',
        platform: 'google',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Not applicable for Google - they use refresh tokens
   */
  public async exchangeLongLivedToken(shortLivedToken: string): Promise<string> {
    return shortLivedToken;
  }

  /**
   * Refresh access token using refresh token
   */
  public async refreshToken(refreshToken: string): Promise<TokenResult> {
    const existingPromise = this.refreshPromises.get(refreshToken);
    if (existingPromise) {
      this.logger.info('Coalescing Google token refresh request', {
        action: 'google_refresh_coalesce',
        platform: 'google',
      });
      return existingPromise;
    }

    const refreshPromise = (async () => {
      try {
        const response = await axios.post(GOOGLE_TOKEN_URL, null, {
          params: {
            client_id: config.googleClientId,
            client_secret: config.googleClientSecret,
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
          },
          timeout: 10000,
        });

        const { access_token, expires_in } = response.data;
        const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000);

        return {
          accessToken: access_token,
          refreshToken, // Keep same refresh token
          expiresAt,
        };
      } catch (error) {
        this.logger.error('Google token refresh failed', {
          action: 'google_refresh',
          platform: 'google',
          metadata: { error: error instanceof Error ? error.message : 'Unknown' },
        });
        throw error;
      } finally {
        this.refreshPromises.delete(refreshToken);
      }
    })();

    this.refreshPromises.set(refreshToken, refreshPromise);
    return refreshPromise;
  }

  /**
   * Get user info from Google
   */
  public async getUserInfo(accessToken: string): Promise<UserInfo> {
    try {
      const response = await axios.get(GOOGLE_USERINFO_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10000,
      });

      return {
        id: response.data.id,
        displayName: response.data.name,
        avatarUrl: response.data.picture,
      };
    } catch (error) {
      this.logger.error('Failed to get Google user info', {
        action: 'google_user_info',
        platform: 'google',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Not applicable for Google Business
   */
  public async getPages(_accessToken: string): Promise<PageInfo[]> {
    return [];
  }

  /**
   * Get Google Business Profile accounts
   */
  public async getBusinessAccounts(accessToken: string): Promise<BusinessAccount[]> {
    try {
      const response = await axios.get(`${GBP_ACCOUNT_URL}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10000,
      });

      const accounts = (response.data.accounts || []).map((account: any) => ({
        name: account.name,
      }));

      this.logger.info('Google Business accounts fetched', {
        action: 'google_get_accounts',
        platform: 'google',
        metadata: { count: accounts.length },
      });

      return accounts;
    } catch (error) {
      this.logger.error('Failed to get Google Business accounts', {
        action: 'google_get_accounts',
        platform: 'google',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Get locations for a Google Business account
   */
  public async getLocations(accessToken: string, accountName: string): Promise<LocationInfo[]> {
    try {
      const response = await axios.get(`${GBP_INFO_URL}/${accountName}/locations`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { readMask: 'name,title,profile' },
        timeout: 10000,
      });

      return (response.data.locations || []).map((location: any) => ({
        name: location.name,
        title: location.title || location.name,
        profilePhotoUrl: location.profile?.logoUrl,
      }));
    } catch (error) {
      this.logger.error('Failed to get Google Business locations', {
        action: 'google_get_locations',
        platform: 'google',
        metadata: { accountName, error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }
}
