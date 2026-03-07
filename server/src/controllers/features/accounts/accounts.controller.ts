
import crypto from 'crypto';

import { Response, Request } from 'express';

import { config } from '@config/app.config';
import { HTTP_STATUS, FACEBOOK_OAUTH, GOOGLE_API, TIKTOK_API } from '@constants';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';
interface IAccountsUseCase {
  getAccounts(userId: string, options?: { page?: number; limit?: number }): Promise<AccountsResult>;
  connectAccount(userId: string, code: string, platform: string): Promise<ConnectResult>;
  disconnectAccount(userId: string, accountId: string): Promise<void>;
  refreshToken(accountId: string): Promise<void>;
  refreshAvatars(userId: string): Promise<{ updated: number; accounts: any[] }>;
  checkHealth(userId: string, accountId?: string): Promise<HealthResult[]>;
}

interface AccountsResult {
  data: any[];
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

interface ConnectResult {
  accounts: any[];
  newCount: number;
}

interface HealthResult {
  accountId: string;
  status: 'healthy' | 'warning' | 'error';
  message: string;
}

export class SocialAccountsController extends BaseController {
  private accountsUseCase?: IAccountsUseCase;

  setUseCase(useCase: IAccountsUseCase): void {
    this.accountsUseCase = useCase;
  }
  public getAccounts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!this.accountsUseCase) {
        this.sendPaginated(res, [], { page, limit, total: 0, totalPages: 0 });
        return;
      }

      const result = await this.accountsUseCase.getAccounts(userId, { page, limit });
      if (result.meta) {
        this.sendPaginated(res, result.data, result.meta);
      } else {
        this.sendSuccess(res, result.data);
      }
    });
  };
  public initiateFacebookAuth = async (req: Request, res: Response): Promise<void> => {
    const { userId, state } = req.query;
    if (!userId) {
      res.status(HTTP_STATUS.BAD_REQUEST).send('User ID required');
      return;
    }
    res.redirect(this.buildOAuthUrl('facebook', userId as string, state as string));
  };
  public initiateGoogleAuth = async (req: Request, res: Response): Promise<void> => {
    const { userId, state } = req.query;
    if (!userId) {
      res.status(HTTP_STATUS.BAD_REQUEST).send('User ID required');
      return;
    }
    res.redirect(this.buildOAuthUrl('google', userId as string, state as string));
  };
  public initiateTikTokAuth = async (req: Request, res: Response): Promise<void> => {
    const { userId, state } = req.query;
    if (!userId) {
      res.status(HTTP_STATUS.BAD_REQUEST).send('User ID required');
      return;
    }
    res.redirect(this.buildOAuthUrl('tiktok', userId as string, state as string));
  };
  public handleFacebookCallback = async (req: Request, res: Response): Promise<void> => {
    await this.handleOAuthCallback(req, res, 'facebook');
  };
  public handleGoogleCallback = async (req: Request, res: Response): Promise<void> => {
    await this.handleOAuthCallback(req, res, 'google');
  };
  public handleTikTokCallback = async (req: Request, res: Response): Promise<void> => {
    await this.handleOAuthCallback(req, res, 'tiktok');
  };
  public connectFacebook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.connectWithToken(req, res, 'facebook');
  };
  public connectGoogle = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.connectWithToken(req, res, 'google');
  };
  public connectTikTok = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.connectWithToken(req, res, 'tiktok');
  };
  public disconnectAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (this.accountsUseCase) {
        await this.accountsUseCase.disconnectAccount(userId, req.params.accountId as string);
      }
      this.sendSuccess(res, null, 'Disconnected');
    });
  };
  public refreshGoogleToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.refreshAccountToken(req, res);
  };
  public refreshTikTokToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.refreshAccountToken(req, res);
  };
  public refreshAvatars = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.accountsUseCase) {
        this.sendSuccess(res, { updated: 0, accounts: [] });
        return;
      }
      const result = await this.accountsUseCase.refreshAvatars(userId);
      this.sendSuccess(res, result);
    });
  };
  public checkAllAccountsHealth = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.accountsUseCase) {
        this.sendSuccess(res, []);
        return;
      }

      const results = await this.accountsUseCase.checkHealth(userId);
      this.sendSuccess(res, results);
    });
  };
  public checkAccountHealth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.accountsUseCase) {
        this.sendSuccess(res, { status: 'healthy' });
        return;
      }

      const results = await this.accountsUseCase.checkHealth(userId, req.params.accountId as string | undefined);
      this.sendSuccess(res, results[0] || { status: 'unknown' });
    });
  };
  public validateAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.checkAccountHealth(req, res);
  };

  private async handleOAuthCallback(req: Request, res: Response, platform: string): Promise<void> {
    try {
      const { code, state, error } = req.query;
      const redirectBase = `${config.clientUrl}/auth/${platform}/callback`;

      if (error) {
        res.redirect(`${redirectBase}?error=${encodeURIComponent(error as string)}`);
        return;
      }

      if (!code || !state) {
        res.redirect(`${redirectBase}?error=Missing authorization code`);
        return;
      }

      const { userId } = this.decodeState(state as string);
      if (!userId) {
        res.redirect(`${redirectBase}?error=Invalid state`);
        return;
      }

      if (!this.accountsUseCase) {
        res.redirect(`${redirectBase}?success=${platform}&count=0`);
        return;
      }

      const result = await this.accountsUseCase.connectAccount(userId, code as string, platform);
      res.redirect(`${redirectBase}?success=${platform}&count=${result.newCount}`);
    } catch (error: any) {
      res.redirect(
        `${config.clientUrl}/auth/${platform}/callback?error=${encodeURIComponent(error.message)}`
      );
    }
  }

  private async connectWithToken(
    req: AuthenticatedRequest,
    res: Response,
    platform: string
  ): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { accessToken, code } = req.body;
      const token = accessToken || code;
      if (!token) {
        this.sendBadRequest(res, 'Token or code required');
        return;
      }

      if (!this.accountsUseCase) {
        this.sendSuccess(res, { accounts: [], newCount: 0 });
        return;
      }

      const result = await this.accountsUseCase.connectAccount(userId, token, platform);
      this.sendSuccess(res, result);
    });
  }

  private async refreshAccountToken(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      if (this.accountsUseCase) {
        await this.accountsUseCase.refreshToken(req.params.accountId as string);
      }
      this.sendSuccess(res, { refreshed: true });
    });
  }

  private buildOAuthUrl(platform: string, userId: string, state?: string): string {
    const stateData = Buffer.from(JSON.stringify({ userId, state })).toString('base64');
    const fbPermissions = [
      'email',
      'public_profile',
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_posts',
      'instagram_basic',
      'instagram_content_publish',
    ];

    switch (platform) {
      case 'facebook':
        return (
          `${FACEBOOK_OAUTH.DIALOG_URL}?` +
          `client_id=${config.facebookAppId}` +
          `&redirect_uri=${encodeURIComponent(config.facebookRedirectUri)}` +
          `&scope=${encodeURIComponent(fbPermissions.join(','))}` +
          `&state=${stateData}`
        );

      case 'google':
        return (
          `${GOOGLE_API.AUTH_URL}?` +
          `client_id=${config.googleClientId}` +
          `&redirect_uri=${encodeURIComponent(config.googleRedirectUri)}` +
          `&response_type=code&access_type=offline&prompt=consent` +
          `&scope=${encodeURIComponent(GOOGLE_API.SCOPES.BUSINESS_MANAGE)}` +
          `&state=${stateData}`
        );

      case 'tiktok':
        const codeVerifier = crypto.randomBytes(32).toString('base64url');
        const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
        return (
          `${TIKTOK_API.AUTH_URL}?` +
          `client_key=${config.tiktokClientKey}` +
          `&scope=user.info.basic,video.list,video.publish` +
          `&response_type=code` +
          `&redirect_uri=${encodeURIComponent(config.tiktokRedirectUri)}` +
          `&state=${stateData}` +
          `&code_challenge=${codeChallenge}&code_challenge_method=S256`
        );

      default:
        throw new ValidationError(
          {
            requestId: '',
            businessId: '',
            platform: 'system',
            action: 'generate_oauth_url',
            metadata: { platform, supportedPlatforms: ['facebook', 'instagram', 'tiktok', 'google'] },
          },
          `Unknown platform: ${platform}`
        );
    }
  }

  private decodeState(state: string): { userId?: string; state?: string } {
    try {
      return JSON.parse(Buffer.from(state, 'base64').toString());
    } catch {
      return {};
    }
  }
}

export const socialAccountsController = new SocialAccountsController();
