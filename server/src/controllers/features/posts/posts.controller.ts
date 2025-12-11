import { Response } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { postProcessor } from '../../../services/orchestrators/publisher.orchestrator';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../../constants';
import { postMapper } from '../../../mappers/post.mapper';
import { PaginatedResponse } from '../../../types/dtos';
import { socialAccountsService } from '../../../services/socialAccounts.service';
import { postsAggregatorService } from '../../../services/orchestrators/aggregator.orchestrator';
import { postsHandler } from '../../../handlers/posts.handler';
import { postsRepository } from '../../../repositories/posts.repository';
import { BaseController } from '../../base.controller';
import { CreatePostRequestDTO } from '../../../types/dtos/request.dto';
import { facebookPostService } from '../../../services/platforms/meta/facebook/posts.service';
import { facebookInsightsService } from '../../../services/platforms/meta/facebook/insights.service';
import { instagramPostsService } from '../../../services/platforms/meta/instagram/ig.posts';

class PostsController extends BaseController {

    public createPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { message, mediaUrls, link, socialAccountIds = [], scheduleTime, platformSpecific, isReel, reelTitle } = req.body as CreatePostRequestDTO;

            if (socialAccountIds.length === 0) {
                this.sendBadRequest(res, ERROR_MESSAGES.AT_LEAST_ONE_TARGET_REQUIRED);
                return;
            }

            const result = await postProcessor.processPost({
                message,
                mediaUrls: mediaUrls || [],
                link,
                socialAccountIds,
                scheduleTime,
                platformSpecific,
                userId,
                isReel,
                reelTitle
            });

            if (result.success) {
                this.sendSuccess(res, result.results, 'Post published successfully');
            } else {
                // Partial failure or full failure, but returning 200/500 based on previous logic
                // Using sendError if not success
                // Previous logic: return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(response);

                const response = {
                    success: result.success,
                    message: 'Some posts failed to publish',
                    results: result.results
                };
                res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(response);
            }

        } catch (error: any) {
            // Custom error response required here to match legacy structure which includes 'error' field sometimes?
            // BaseController uses standard ApiResponse.
            // Legacy: { success: false, message: ..., error: ... }
            // BaseController: { success: false, message: ... }
            this.sendError(res, error);
        }
    };

    public getPosts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const {
                accountId,
                startDate,
                endDate,
                sortBy = 'createdAt',
                sortOrder = 'desc',
                status
            } = req.query;

            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;
            const skip = (page - 1) * limit;

            let accounts = await socialAccountsService.getUserSocialAccounts(userId);
            let targetPlatform: string | undefined;

            if (accountId) {
                const targetAccount = accounts.find((acc: any) => acc.id === accountId);
                if (!targetAccount) {
                    this.sendNotFound(res, 'Account not found');
                    return;
                }
                accounts = [targetAccount];

                if (targetAccount.provider === 'facebook_page') {
                    targetPlatform = 'facebook';
                } else if (targetAccount.provider === 'instagram_business') {
                    targetPlatform = 'instagram';
                } else if (targetAccount.provider === 'google_business') {
                    targetPlatform = 'google';
                }
            }

            const statusFilter = status ? [status as string] : undefined;
            const platformsFilter = targetPlatform ? [targetPlatform] as any : undefined;

            const allRawPosts = await postsAggregatorService.getAggregatedPosts(accounts, {
                userId,
                status: statusFilter as any,
                platforms: platformsFilter
            });

            let filteredPosts = allRawPosts;
            if (startDate || endDate) {
                filteredPosts = allRawPosts.filter((post: any) => {
                    const postDate = new Date(post.createdAt);
                    if (startDate && endDate) {
                        return postDate >= new Date(startDate as string) &&
                            postDate <= new Date(endDate as string);
                    } else if (startDate) {
                        return postDate >= new Date(startDate as string);
                    } else if (endDate) {
                        return postDate <= new Date(endDate as string);
                    }
                    return true;
                });
            }

            const sortedPosts = filteredPosts.sort((a: any, b: any) => {
                const sortField = sortBy as string;
                const order = sortOrder as string;
                let aVal = a[sortField];
                let bVal = b[sortField];
                if (sortField === 'createdAt' || sortField === 'updatedAt') {
                    aVal = new Date(aVal).getTime();
                    bVal = new Date(bVal).getTime();
                }
                if (typeof aVal === 'number' && typeof bVal === 'number') {
                    return order === 'asc' ? aVal - bVal : bVal - aVal;
                }
                if (aVal < bVal) return order === 'asc' ? -1 : 1;
                if (aVal > bVal) return order === 'asc' ? 1 : -1;
                return 0;
            });

            const total = sortedPosts.length;
            const paginatedRawPosts = sortedPosts.slice(skip, skip + limit);
            const posts = postMapper.toDTOArray(paginatedRawPosts);

            const response: PaginatedResponse<any> = {
                success: true,
                data: posts,
                meta: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                    hasMore: skip + limit < total,
                    timestamp: new Date().toISOString()
                }
            };

            res.json(response);
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    public getPostById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);

            const result = await postsHandler.getPostWithDetails(id, accounts, userId);

            if (!result.found || !result.postData) {
                this.sendNotFound(res, 'Post not found');
                return;
            }

            this.sendSuccess(res, result.postData);
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    public updatePostSchedule = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const { scheduledTime } = req.body;

            if (!scheduledTime) {
                this.sendBadRequest(res, 'Scheduled time is required');
                return;
            }

            const newTime = new Date(scheduledTime);
            const now = new Date();
            const minTime = new Date(now.getTime() + 10 * 60 * 1000);
            const maxTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

            if (newTime < minTime) {
                this.sendBadRequest(res, 'Scheduled time must be at least 10 minutes from now');
                return;
            }

            if (id.startsWith('fb_')) {
                const parts = id.split('_');
                if (parts.length >= 3) {
                    const pageId = parts[1];
                    const postId = parts.slice(1).join('_');

                    if (newTime > maxTime) {
                        this.sendBadRequest(res, 'Facebook scheduled posts must be within 30 days from now');
                        return;
                    }

                    const accounts = await socialAccountsService.getUserSocialAccounts(userId);
                    const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                    if (!account) {
                        this.sendNotFound(res, 'Facebook account not found');
                        return;
                    }

                    const scheduledPublishTime = Math.floor(newTime.getTime() / 1000);
                    await facebookPostService.updateScheduledPost(postId, scheduledPublishTime, account.accessToken);

                    this.sendSuccess(res, { id, scheduledTime: newTime }, 'Facebook post rescheduled successfully');
                    return;
                }
            }

            if (id.startsWith('ig_') || id.startsWith('google_')) {
                this.sendBadRequest(res, 'Rescheduling Instagram/Google posts is not supported. Please use the platform directly.');
                return;
            }

            await postsRepository.updateScheduledTime(id, newTime);

            this.sendSuccess(res, { id, scheduledTime: newTime }, 'Post rescheduled successfully');
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    public getPostComments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const limit = parseInt(req.query.limit as string) || 50;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);

            if (id.startsWith('fb_')) {
                const parts = id.split('_');
                if (parts.length >= 3) {
                    const pageId = parts[1];
                    const postId = parts.slice(1).join('_');
                    const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                    if (account) {
                        const comments = await facebookInsightsService.getPostComments(postId, account.accessToken, limit);

                        this.sendSuccess(res, comments);
                        return;
                    }
                }
            }

            this.sendBadRequest(res, 'Comments are only available for Facebook posts');
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    public getPostEngagement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);

            if (id.startsWith('fb_')) {
                const parts = id.split('_');
                if (parts.length >= 3) {
                    const pageId = parts[1];
                    const postId = parts.slice(1).join('_');
                    const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                    if (account) {
                        const engagement = await facebookInsightsService.getPostEngagement(postId, account.accessToken);

                        this.sendSuccess(res, engagement);
                        return;
                    }
                }
            } else if (id.startsWith('ig_')) {
                const mediaId = id.replace('ig_', '');
                const instagramAccounts = accounts.filter((acc: any) => acc.provider === 'instagram_business');

                for (const account of instagramAccounts) {
                    try {
                        const igPost = await instagramPostsService.getInstagramPost(mediaId, account.accessToken);

                        if (igPost) {
                            this.sendSuccess(res, {
                                totalReactions: igPost.like_count || 0,
                                totalComments: igPost.comments_count || 0,
                                totalShares: 0,
                                createdAt: igPost.timestamp,
                                content: igPost.caption || '',
                                thumbnailUrl: igPost.thumbnail_url || igPost.media_url,
                                author: {
                                    id: account.id,
                                    name: account.name,
                                    picture: account.avatar
                                }
                            });
                            return;
                        }
                    } catch {
                        continue;
                    }
                }
            }

            this.sendSuccess(res, { totalReactions: 0, totalComments: 0, totalShares: 0 });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };
}

export const postsController = new PostsController();