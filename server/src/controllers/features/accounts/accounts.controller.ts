import { Response, Request } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { socialAccountsService } from '../../../services/socialAccounts.service';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../../constants';
import { config } from '../../../config/app.config';
import { accountHealthService } from '../../../services/health/accountHealth.service';
import { AccountHealthDTO, ApiResponse } from '../../../types/dtos';
import { FACEBOOK_OAUTH, GOOGLE_API } from '../../../constants/api.constants';
import { metaService } from '../../../services/platforms/meta';

export const socialAccountsController = {

    /**
     * Get user's Facebook pages
     */
    getFacebookPages: async (req: Request, res: Response) => {
        try {
            const accessToken = req.headers['x-fb-access-token'] as string;
            if (!accessToken) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Facebook access token is required'
                });
            }

            const pages = await metaService.facebook.getPages(accessToken);
            res.json({ success: true, data: pages });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },



    initiateFacebookAuth: async (req: Request, res: Response) => {
        try {
            const { userId, state } = req.query;

            if (!userId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).send('User ID is required');
            }

            const stateData = JSON.stringify({ userId, state: state || '' });
            const encodedState = Buffer.from(stateData).toString('base64');

            const scopes = [
                'pages_show_list',
                'pages_read_engagement',
                'pages_manage_posts',
                'instagram_basic',
                'instagram_content_publish',
                'pages_read_user_content',
                'business_management'
            ].join(',');

            const authUrl = `${FACEBOOK_OAUTH.DIALOG_URL}?` +
                `client_id=${config.facebookAppId}` +
                `&redirect_uri=${encodeURIComponent(config.facebookRedirectUri)}` +
                `&scope=${encodeURIComponent(scopes)}` +
                `&state=${encodedState}` +
                `&response_type=code`;

            res.redirect(authUrl);
        } catch (error: any) {
            console.error('Facebook auth initiation error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send('Failed to initiate Facebook authentication');
        }
    },


    handleFacebookCallback: async (req: Request, res: Response) => {
        try {
            const { code, state, error, error_description } = req.query;

            if (error) {
                console.error('Facebook OAuth error:', error, error_description);
                return res.redirect(`${config.clientUrl}/auth/facebook/callback?error=${encodeURIComponent(error_description as string || 'Facebook authorization failed')}`);
            }

            if (!code || !state) {
                return res.redirect(`${config.clientUrl}/auth/facebook/callback?error=Missing authorization code`);
            }

            const stateData = JSON.parse(Buffer.from(state as string, 'base64').toString());
            const userId = stateData.userId;

            if (!userId) {
                return res.redirect(`${config.clientUrl}/auth/facebook/callback?error=Invalid state parameter`);
            }

            const accounts = await socialAccountsService.connectFacebookAccountWithCode(userId, code as string);
            res.redirect(`${config.clientUrl}/auth/facebook/callback?success=facebook&count=${accounts.length}`);
        } catch (error: any) {
            console.error('Facebook callback error:', error);
            res.redirect(`${config.clientUrl}/auth/facebook/callback?error=${encodeURIComponent(error.message || 'Failed to connect Facebook')}`);
        }
    },


    connectFacebook: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { accessToken } = req.body;
            if (!accessToken) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Facebook access token is required'
                });
            }

            const accounts = await socialAccountsService.connectFacebookAccount(userId, accessToken);
            res.json({
                success: true,
                data: accounts,
                message: 'Facebook accounts connected successfully'
            });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },




    initiateGoogleAuth: async (req: Request, res: Response) => {
        try {
            const { userId, state } = req.query;

            if (!userId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).send('User ID is required');
            }

            const stateData = JSON.stringify({ userId, state: state || '' });
            const encodedState = Buffer.from(stateData).toString('base64');

            const scopes = [
                GOOGLE_API.SCOPES.BUSINESS_MANAGE,
                GOOGLE_API.SCOPES.USER_EMAIL,
                GOOGLE_API.SCOPES.USER_PROFILE
            ].join(' ');

            const authUrl = `${GOOGLE_API.AUTH_URL}?` +
                `client_id=${config.googleClientId}` +
                `&redirect_uri=${encodeURIComponent(config.googleRedirectUri)}` +
                `&response_type=code` +
                `&scope=${encodeURIComponent(scopes)}` +
                `&access_type=offline` +
                `&prompt=consent` +
                `&state=${encodedState}`;

            res.redirect(authUrl);
        } catch (error: any) {
            console.error('Google auth initiation error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send('Failed to initiate Google authentication');
        }
    },


    handleGoogleCallback: async (req: Request, res: Response) => {
        try {
            const { code, state, error } = req.query;

            if (error) {
                console.error('Google OAuth error:', error);
                return res.redirect(`${config.clientUrl}/auth/google/callback?error=${encodeURIComponent(error as string || 'Google authorization failed')}`);
            }

            if (!code || !state) {
                return res.redirect(`${config.clientUrl}/auth/google/callback?error=Missing authorization code`);
            }

            const stateData = JSON.parse(Buffer.from(state as string, 'base64').toString());
            const userId = stateData.userId;

            if (!userId) {
                return res.redirect(`${config.clientUrl}/auth/google/callback?error=Invalid state parameter`);
            }

            const accounts = await socialAccountsService.connectGoogleAccountWithCode(userId, code as string);
            res.redirect(`${config.clientUrl}/auth/google/callback?success=google&count=${accounts.length}`);
        } catch (error: any) {
            console.error('Google callback error:', error);
            res.redirect(`${config.clientUrl}/auth/google/callback?error=${encodeURIComponent(error.message || 'Failed to connect Google')}`);
        }
    },


    connectGoogle: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { authorizationCode } = req.body;
            if (!authorizationCode) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Google authorization code is required'
                });
            }

            const accounts = await socialAccountsService.connectGoogleAccount(userId, authorizationCode);
            res.json({
                success: true,
                data: accounts,
                message: 'Google Business accounts connected successfully'
            });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },


    refreshGoogleToken: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { accountId } = req.params;
            if (!accountId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Account ID is required'
                });
            }

            await socialAccountsService.refreshGoogleToken(accountId);
            res.json({
                success: true,
                message: 'Google token refreshed successfully'
            });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },




    getAccounts: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            res.json({ success: true, data: accounts });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },


    disconnectAccount: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { accountId } = req.params;
            if (!accountId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Account ID is required'
                });
            }

            await socialAccountsService.disconnectSocialAccount(userId, accountId);
            res.json({
                success: true,
                message: 'Account disconnected successfully'
            });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },




    checkAllAccountsHealth: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const healthChecks = await accountHealthService.checkMultipleAccounts(accounts as any);

            const response: ApiResponse<AccountHealthDTO[]> = {
                success: true,
                data: healthChecks,
                meta: {
                    total: healthChecks.length,
                    timestamp: new Date().toISOString()
                }
            };

            res.json(response);
        } catch (error: any) {
            console.error('Check all accounts health error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
            });
        }
    },


    checkAccountHealth: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { accountId } = req.params;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((a: any) => a.id === accountId);

            if (!account) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Account not found'
                });
            }

            const health = await accountHealthService.checkAccountHealth(account as any);

            const response: ApiResponse<AccountHealthDTO> = {
                success: true,
                data: health
            };

            res.json(response);
        } catch (error: any) {
            console.error('Check account health error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
            });
        }
    },


    validateAccount: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { accountId } = req.params;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((a: any) => a.id === accountId);

            if (!account) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Account not found'
                });
            }

            const health = await accountHealthService.checkAccountHealth(account as any);

            const response: ApiResponse<AccountHealthDTO> = {
                success: health.status !== 'error',
                data: health,
                message: health.status === 'error'
                    ? 'Account validation failed - please reconnect'
                    : 'Account validated successfully'
            };

            res.json(response);
        } catch (error: any) {
            console.error('Validate account error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
            });
        }
    }
};