/**
 * Platform Health Validators
 *
 * Infrastructure Layer - Validate account access cho từng platform
 */

import { ILogger } from '@domain/ports/ILogger';
import { META_GRAPH_API, GOOGLE_API, TIKTOK_API } from '@constants';
import { IPlatformHealthValidator } from '@domain/services/AccountHealthChecker';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

/**
 * Facebook/Instagram Health Validator
 */
export class FacebookHealthValidator implements IPlatformHealthValidator {
  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl = META_GRAPH_API.BASE_URL
  ) { }

  public async validateAccess(
    accessToken: string,
    pageId: string
  ): Promise<{
    valid: boolean;
    error?: unknown;
  }> {
    try {
      const response = await this.httpClient(
        `${this.baseUrl}/${pageId}?fields=id,name&access_token=${accessToken}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const data = await response.json();
        return { valid: false, error: data };
      }

      return { valid: true };
    } catch (error) {
      this.logger.warn('Facebook health check failed', { accountId: pageId, metadata: { error } });
      return { valid: false, error };
    }
  }

  public async checkPermissions(
    accessToken: string,
    requiredPermissions: string[]
  ): Promise<{
    hasAll: boolean;
    missing: string[];
  }> {
    try {
      const response = await this.httpClient(
        `${this.baseUrl}/me/permissions?access_token=${accessToken}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        return { hasAll: false, missing: requiredPermissions };
      }

      const data = (await response.json()) as { data: { permission: string; status: string }[] };
      const grantedPermissions = data.data
        .filter((p) => p.status === 'granted')
        .map((p) => p.permission);

      const missing = requiredPermissions.filter((p) => !grantedPermissions.includes(p));

      return {
        hasAll: missing.length === 0,
        missing,
      };
    } catch (error) {
      this.logger.warn('Facebook permission check failed', { metadata: { error } });
      return { hasAll: false, missing: requiredPermissions };
    }
  }
}

/**
 * Google Health Validator (YouTube, Business Profile)
 */
export class GoogleHealthValidator implements IPlatformHealthValidator {
  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger
  ) { }

  public async validateAccess(
    accessToken: string,
    accountId: string
  ): Promise<{
    valid: boolean;
    error?: unknown;
  }> {
    try {
      // Check if it's YouTube or Business Profile based on accountId format
      const isYouTube = accountId.startsWith('UC') || accountId.includes('channel');

      const url = isYouTube
        ? `https://www.googleapis.com/youtube/v3/channels?part=id&mine=true`
        : `${GOOGLE_API.BUSINESS_INFO_URL}/${accountId}`;

      const response = await this.httpClient(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        return { valid: false, error: data };
      }

      return { valid: true };
    } catch (error) {
      this.logger.warn('Google health check failed', { accountId, metadata: { error } });
      return { valid: false, error };
    }
  }

  public async checkPermissions(
    accessToken: string,
    requiredScopes: string[]
  ): Promise<{
    hasAll: boolean;
    missing: string[];
  }> {
    try {
      // Check token info to get scopes
      const url = `${GOOGLE_API.TOKENINFO_URL}?access_token=${accessToken}`;
      const response = await this.httpClient(url, { method: 'GET' });

      if (!response.ok) {
        return { hasAll: false, missing: requiredScopes };
      }

      const data = (await response.json()) as { scope: string };
      const grantedScopes = data.scope?.split(' ') || [];

      const missing = requiredScopes.filter((scope) => !grantedScopes.includes(scope));

      return {
        hasAll: missing.length === 0,
        missing,
      };
    } catch (error) {
      this.logger.warn('Google scope check failed', { metadata: { error } });
      return { hasAll: false, missing: requiredScopes };
    }
  }
}

/**
 * TikTok Health Validator
 */
export class TikTokHealthValidator implements IPlatformHealthValidator {
  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl = `${TIKTOK_API.BASE_URL}/v2`
  ) { }

  public async validateAccess(
    accessToken: string,
    openId: string
  ): Promise<{
    valid: boolean;
    error?: unknown;
  }> {
    try {
      const response = await this.httpClient(
        `${this.baseUrl}/user/info/?fields=open_id,union_id,avatar_url,display_name`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json();
        return { valid: false, error: data };
      }

      const data = (await response.json()) as {
        data: { user: { open_id: string } };
        error?: { code: number };
      };

      // Check error in response body (TikTok returns 200 with error in body)
      if (data.error?.code) {
        return { valid: false, error: data };
      }

      // Verify open_id matches
      if (data.data?.user?.open_id !== openId) {
        return { valid: false, error: { message: 'Open ID mismatch' } };
      }

      return { valid: true };
    } catch (error) {
      this.logger.warn('TikTok health check failed', { accountId: openId, metadata: { error } });
      return { valid: false, error };
    }
  }

  public async checkPermissions(
    accessToken: string,
    requiredScopes: string[]
  ): Promise<{
    hasAll: boolean;
    missing: string[];
  }> {
    // TikTok doesn't have a direct scope check API
    // We can only verify by trying to access resources
    // For now, return success and let actual operations fail if missing
    return { hasAll: true, missing: [] };
  }
}

/**
 * Instagram Health Validator (Business via Facebook)
 */
export class InstagramHealthValidator implements IPlatformHealthValidator {
  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl = META_GRAPH_API.BASE_URL
  ) { }

  public async validateAccess(
    accessToken: string,
    igAccountId: string
  ): Promise<{
    valid: boolean;
    error?: unknown;
  }> {
    try {
      const response = await this.httpClient(
        `${this.baseUrl}/${igAccountId}?fields=id,username,profile_picture_url&access_token=${accessToken}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const data = await response.json();
        return { valid: false, error: data };
      }

      return { valid: true };
    } catch (error) {
      this.logger.warn('Instagram health check failed', {
        accountId: igAccountId,
        metadata: { error },
      });
      return { valid: false, error };
    }
  }

  public async checkPermissions(
    accessToken: string,
    requiredPermissions: string[]
  ): Promise<{
    hasAll: boolean;
    missing: string[];
  }> {
    // Instagram uses Facebook permissions
    // Required: instagram_basic, instagram_content_publish
    const facebookValidator = new FacebookHealthValidator(this.httpClient, this.logger);
    return facebookValidator.checkPermissions(accessToken, requiredPermissions);
  }
}

/**
 * Factory để tạo validator theo platform
 */
export class PlatformHealthValidatorFactory {
  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger
  ) { }

  public create(platform: string): IPlatformHealthValidator {
    switch (platform.toLowerCase()) {
      case 'facebook':
      case 'facebook_page':
        return new FacebookHealthValidator(this.httpClient, this.logger);

      case 'instagram':
      case 'instagram_business':
        return new InstagramHealthValidator(this.httpClient, this.logger);

      case 'google':
      case 'google_business':
      case 'youtube':
        return new GoogleHealthValidator(this.httpClient, this.logger);

      case 'tiktok':
      case 'tiktok_business':
        return new TikTokHealthValidator(this.httpClient, this.logger);

      default:
        throw new ValidationError(
          {
            requestId: '',
            businessId: '',
            platform: 'system',
            action: 'create_health_validator',
            metadata: { platform, supportedPlatforms: ['facebook', 'instagram', 'google', 'tiktok', 'tiktok_business'] },
          },
          `Unknown platform: ${platform}`
        );
    }
  }

  public createAll(): Map<string, IPlatformHealthValidator> {
    const validators = new Map<string, IPlatformHealthValidator>();

    const facebook = new FacebookHealthValidator(this.httpClient, this.logger);
    const instagram = new InstagramHealthValidator(this.httpClient, this.logger);
    const google = new GoogleHealthValidator(this.httpClient, this.logger);
    const tiktok = new TikTokHealthValidator(this.httpClient, this.logger);

    validators.set('facebook', facebook);
    validators.set('facebook_page', facebook);
    validators.set('instagram', instagram);
    validators.set('instagram_business', instagram);
    validators.set('google', google);
    validators.set('google_business', google);
    validators.set('youtube', google);
    validators.set('tiktok', tiktok);
    validators.set('tiktok_business', tiktok);

    return validators;
  }
}
