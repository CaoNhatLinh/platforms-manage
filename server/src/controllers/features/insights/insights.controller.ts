import { Response } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { insightsHandler } from '../../../handlers/insights.handler';
import { socialAccountsRepository } from '../../../repositories/socialAccounts.repository';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../../constants';
import { BaseController } from '../../base.controller';

class InsightsController extends BaseController {

    /**
     * GET /api/insights/page/:accountId?period=day|week|days_28
     * Get page insights with configurable period (supports Facebook and Instagram)
     */
    public getPageInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { accountId } = req.params;
            const period = (req.query.period as 'day' | 'week' | 'days_28') || 'days_28';
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            let insights;

            // Route to appropriate handler based on provider
            if (account.provider === 'instagram_business') {
                insights = await insightsHandler.getInstagramAccountInsights(account, period);
            } else if (account.provider === 'facebook_page') {
                insights = await insightsHandler.getPageInsights(account, period);
            } else {
                this.sendError(res, new Error('Unsupported platform for insights'));
                return;
            }

            if (!insights) {
                this.sendNotFound(res, 'Could not fetch insights for this account');
                return;
            }

            this.sendSuccess(res, { period, ...insights });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/page/:accountId/overview
     * Get full page overview with insights for dashboard (supports Facebook and Instagram)
     */
    public getPageOverview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { accountId } = req.params;
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            let overview;

            // Route based on provider
            if (account.provider === 'instagram_business') {
                overview = await insightsHandler.getInstagramAccountOverview(account);
            } else if (account.provider === 'facebook_page') {
                overview = await insightsHandler.getPageOverview(account);
            } else {
                this.sendError(res, new Error('Unsupported platform for insights'));
                return;
            }

            if (!overview) {
                this.sendNotFound(res, 'Could not fetch page overview');
                return;
            }

            this.sendSuccess(res, {
                account: {
                    id: account.id,
                    name: account.name,
                    provider: account.provider,
                    avatarUrl: account.avatar
                },
                ...overview
            });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/page/:accountId/video-analytics?period=day|week|days_28
     * Get video analytics for a page
     */
    public getVideoAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { accountId } = req.params;
            const period = (req.query.period as 'day' | 'week' | 'days_28') || 'days_28';
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            const analytics = await insightsHandler.getVideoAnalytics(account, period);
            if (!analytics) {
                this.sendSuccess(res, {
                    totalViews: 0,
                    uniqueViewers: 0,
                    views30s: 0,
                    completionRate: 0,
                    message: 'No video data available'
                });
                return;
            }

            this.sendSuccess(res, { period, ...analytics });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/page/:accountId/audience-growth?period=day|week|days_28
     * Get audience/follower growth data
     */
    public getAudienceGrowth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { accountId } = req.params;
            const period = (req.query.period as 'day' | 'week' | 'days_28') || 'days_28';
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            const growth = await insightsHandler.getAudienceGrowth(account, period);
            if (!growth) {
                this.sendSuccess(res, {
                    newFollowers: 0,
                    unfollows: 0,
                    netGrowth: 0,
                    dailyData: [],
                    message: 'No audience data available'
                });
                return;
            }

            this.sendSuccess(res, { period, ...growth });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/page/:accountId/post-distribution
     * Get posts grouped by media type for pie chart
     */
    public getPostDistribution = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { accountId } = req.params;
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            const distribution = await insightsHandler.getPostDistribution(account);
            this.sendSuccess(res, {
                distribution: distribution || [],
                total: distribution?.reduce((sum: number, item: any) => sum + item.value, 0) || 0
            });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/post/:postId?accountId=xxx
     * Get extended insights for a specific post (supports Facebook and Instagram media)
     */
    public getPostInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const { postId } = req.params;
            const { accountId } = req.query;
            const userId = req.user?.uid;

            if (!postId) {
                this.sendBadRequest(res, 'Post ID is required');
                return;
            }

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            // Get account for access token
            const account = await socialAccountsRepository.findByIdAndUser(accountId as string, userId);
            if (!account) {
                this.sendNotFound(res, 'Account not found');
                return;
            }

            let insights;

            // Route based on provider
            if (account.provider === 'instagram_business') {
                insights = await insightsHandler.getInstagramMediaInsights(postId, account);
                this.sendSuccess(res, {
                    postId,
                    insights: insights || {
                        reach: 0,
                        impressions: 0,
                        engagement: 0,
                        saves: 0,
                        likes: 0,
                        comments: 0
                    }
                });
            } else {
                // Facebook
                insights = await insightsHandler.getPostInsightsExtended(postId, account.accessToken);
                this.sendSuccess(res, {
                    postId,
                    insights: insights || {
                        views: 0,
                        clicks: 0,
                        clicksBreakdown: {},
                        reactions: { like: 0, love: 0, wow: 0, haha: 0, sad: 0, angry: 0, total: 0 }
                    }
                });
            }
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * GET /api/insights/instagram/:accountId/audience
     * Get Instagram audience demographics (requires 100+ followers)
     */
    public getInstagramAudienceDemographics = async (
        req: AuthenticatedRequest,
        res: Response
    ): Promise<void> => {
        try {
            const { accountId } = req.params;
            const userId = req.user?.uid;

            if (!userId) {
                this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
                return;
            }

            const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
            if (!account || account.provider !== 'instagram_business') {
                this.sendNotFound(res, 'Instagram account not found');
                return;
            }

            const demographics = await insightsHandler.getInstagramAccountInsights(account, 'days_28');

            if (!demographics?.demographics) {
                this.sendNotFound(res, 'Could not fetch audience demographics. Account may need 100+ followers.');
                return;
            }

            this.sendSuccess(res, demographics.demographics);
        } catch (error: any) {
            this.sendError(res, error);
        }
    };
}

export const insightsController = new InsightsController();


