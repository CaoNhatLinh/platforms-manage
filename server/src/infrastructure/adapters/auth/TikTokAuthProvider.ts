/**
 * TikTokAuthProvider
 *
 * Infrastructure Layer - TikTok OAuth implementation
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
import { TIKTOK_API } from '@constants';
import axios from 'axios';

const TIKTOK_TOKEN_URL = TIKTOK_API.OAUTH_URL;
const TIKTOK_USER_URL = TIKTOK_API.USER_INFO_URL;

export class TikTokAuthProvider implements IAuthProviderPort {
  private readonly refreshPromises: Map<string, Promise<TokenResult>> = new Map();

  constructor(private readonly logger: ILogger) { }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string, codeVerifier?: string): Promise<TokenResult> {
    try {
      const params: Record<string, string> = {
        client_key: config.tiktokClientKey,
        client_secret: config.tiktokClientSecret,
        grant_type: 'authorization_code',
        redirect_uri: config.tiktokRedirectUri,
        code,
      };

      if (codeVerifier) {
        params.code_verifier = codeVerifier;
      }

      const response = await axios.post(TIKTOK_TOKEN_URL, new URLSearchParams(params), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10000,
      });

      const { access_token, refresh_token, expires_in, open_id } = response.data;
      const expiresAt = new Date(Date.now() + (expires_in || 86400) * 1000);

      this.logger.info('TikTok code exchanged for token', {
        action: 'tiktok_oauth',
        platform: 'tiktok',
      });

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt,
        openId: open_id,
      };
    } catch (error) {
      this.logger.error('TikTok token exchange failed', {
        action: 'tiktok_oauth',
        platform: 'tiktok',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Not applicable for TikTok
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
      this.logger.info('Coalescing TikTok token refresh request', {
        action: 'tiktok_refresh_coalesce',
        platform: 'tiktok',
      });
      return existingPromise;
    }

    const refreshPromise = (async () => {
      try {
        const response = await axios.post(
          TIKTOK_TOKEN_URL,
          new URLSearchParams({
            client_key: config.tiktokClientKey,
            client_secret: config.tiktokClientSecret,
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
          }),
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 10000,
          }
        );

        const {
          access_token,
          refresh_token: new_refresh_token,
          expires_in,
          open_id,
        } = response.data;
        const expiresAt = new Date(Date.now() + (expires_in || 86400) * 1000);

        return {
          accessToken: access_token,
          refreshToken: new_refresh_token || refreshToken,
          expiresAt,
          openId: open_id,
        };
      } catch (error) {
        this.logger.error('TikTok token refresh failed', {
          action: 'tiktok_refresh',
          platform: 'tiktok',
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
   * Get user info from TikTok
   */
  public async getUserInfo(accessToken: string): Promise<UserInfo> {
    try {
      const response = await axios.get(TIKTOK_USER_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { fields: 'open_id,display_name,avatar_url' },
        timeout: 10000,
      });

      const userData = response.data.data?.user || {};

      return {
        id: userData.open_id,
        displayName: userData.display_name,
        avatarUrl: userData.avatar_url,
      };
    } catch (error) {
      this.logger.error('Failed to get TikTok user info', {
        action: 'tiktok_user_info',
        platform: 'tiktok',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Not applicable for TikTok
   */
  public async getPages(_accessToken: string): Promise<PageInfo[]> {
    return [];
  }

  /**
   * Not applicable for TikTok
   */
  public async getBusinessAccounts(_accessToken: string): Promise<BusinessAccount[]> {
    return [];
  }

  /**
   * Not applicable for TikTok
   */
  public async getLocations(_accessToken: string, _accountName: string): Promise<LocationInfo[]> {
    return [];
  }
}
