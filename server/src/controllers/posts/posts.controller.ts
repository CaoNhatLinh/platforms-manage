import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { postProcessor } from '../../services/platforms/publisher.service';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../constants';
import { postMapper } from '../../services/mappers/post.mapper';
import { PaginatedResponse } from '../../types/dtos';
import { socialAccountsService } from '../../services/socialAccounts.service';
import { postsAggregatorService } from '../../services/platforms/postsAggregator.service';
import { singlePostFetcher } from '../../services/helpers/singlePostFetcher';
import { postsRepository } from '../../repositories/posts.repository';

export const postsController = {
    createPost: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { message, mediaUrls, link, socialAccountIds = [], scheduleTime, platformSpecific, isReel, reelTitle } = req.body;

            if (socialAccountIds.length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.AT_LEAST_ONE_TARGET_REQUIRED
                });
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

            const response = {
                success: result.success,
                message: result.success ? 'Post published successfully' : 'Some posts failed to publish',
                results: result.results
            };

            if (result.success) {
                return res.status(HTTP_STATUS.OK).json(response);
            } else {
                return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(response);
            }

        } catch (error: any) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
                error: error.toString()
            });
        }
    },

    getPosts: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: ERROR_MESSAGES.UNAUTHORIZED
            });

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
                    return res.status(HTTP_STATUS.NOT_FOUND).json({
                        success: false,
                        message: 'Account not found'
                    });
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
                    hasMore: skip + limit < total
                }
            };

            res.json(response);
        } catch (error: any) {
            console.error("Get Posts Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    getPostById: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                success: false,
                message: ERROR_MESSAGES.UNAUTHORIZED
            });

            const { id } = req.params;
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);

            let result = { postData: null as any, found: false };

            if (id.startsWith('fb_')) {
                const parts = id.split('_');
                if (parts.length >= 3) {
                    const pageId = parts[1];
                    const postId = parts.slice(1).join('_');
                    const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                    if (account) {
                        result = await singlePostFetcher.fetchFacebookPost(postId, account, userId);
                    }
                }
            } else if (id.startsWith('ig_')) {
                const mediaId = id.replace('ig_', '');
                const instagramAccounts = accounts.filter((acc: any) => acc.provider === 'instagram_business');
                result = await singlePostFetcher.fetchInstagramPost(mediaId, instagramAccounts, userId);
            } else if (id.startsWith('google_')) {
                const name = id.replace('google_', '');
                const locationMatch = name.match(/(accounts\/[^/]+\/locations\/[^/]+)\/localPosts/);

                if (locationMatch) {
                    const locationName = locationMatch[1];
                    const account = accounts.find((acc: any) => acc.providerId === locationName && acc.provider === 'google_business');

                    if (account) {
                        result = await singlePostFetcher.fetchGooglePost(name, account, userId);
                    }
                }
            } else {
                const firebasePost = await postsRepository.getPostById(id);
                if (firebasePost && firebasePost.userId === userId) {
                    result = {
                        postData: {
                            id: firebasePost.id,
                            content: firebasePost.content,
                            message: firebasePost.content,
                            mediaUrl: firebasePost.mediaUrls?.[0],
                            mediaUrls: firebasePost.mediaUrls,
                            thumbnailUrl: firebasePost.mediaUrls?.[0],
                            link: firebasePost.link,
                            platform: firebasePost.platform,
                            status: firebasePost.status,
                            createdAt: firebasePost.createdAt,
                            scheduledTime: firebasePost.scheduledTime,
                            isReel: firebasePost.isReel,
                            reelTitle: firebasePost.reelTitle,
                            socialAccountIds: firebasePost.socialAccountIds
                        },
                        found: true
                    };
                }
            }

            if (!result.found || !result.postData) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Post not found'
                });
            }

            res.json({ success: true, data: result.postData });
        } catch (error: any) {
            console.error("Get Post By ID Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    updatePostSchedule: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { id } = req.params;
            const { scheduledTime } = req.body;

            if (!scheduledTime) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Scheduled time is required'
                });
            }

            const newTime = new Date(scheduledTime);
            const now = new Date();
            const minTime = new Date(now.getTime() + 10 * 60 * 1000);
            const maxTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

            if (newTime < minTime) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Scheduled time must be at least 10 minutes from now'
                });
            }

            if (id.startsWith('fb_')) {
                const parts = id.split('_');
                if (parts.length >= 3) {
                    const pageId = parts[1];
                    const postId = parts.slice(1).join('_');

                    if (newTime > maxTime) {
                        return res.status(HTTP_STATUS.BAD_REQUEST).json({
                            success: false,
                            message: 'Facebook scheduled posts must be within 30 days from now'
                        });
                    }

                    const accounts = await socialAccountsService.getUserSocialAccounts(userId);
                    const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                    if (!account) {
                        return res.status(HTTP_STATUS.NOT_FOUND).json({
                            success: false,
                            message: 'Facebook account not found'
                        });
                    }

                    const { facebookPostService } = await import('../../services/platforms/meta/facebook/posts.service');
                    const scheduledPublishTime = Math.floor(newTime.getTime() / 1000);
                    await facebookPostService.updateScheduledPost(postId, scheduledPublishTime, account.accessToken);

                    return res.json({
                        success: true,
                        message: 'Facebook post rescheduled successfully',
                        data: { id, scheduledTime: newTime }
                    });
                }
            }

            if (id.startsWith('ig_') || id.startsWith('google_')) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Rescheduling Instagram/Google posts is not supported. Please use the platform directly.'
                });
            }

            await postsRepository.updateScheduledTime(id, newTime);

            res.json({
                success: true,
                message: 'Post rescheduled successfully',
                data: { id, scheduledTime: newTime }
            });

        } catch (error: any) {
            console.error("Update Post Schedule Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    getPostComments: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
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
                        const { facebookInsightsService } = await import('../../services/platforms/meta/facebook/insights.service');
                        const comments = await facebookInsightsService.getPostComments(postId, account.accessToken, limit);

                        return res.json({
                            success: true,
                            data: comments
                        });
                    }
                }
            }

            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Comments are only available for Facebook posts'
            });

        } catch (error: any) {
            console.error("Get Post Comments Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    getPostEngagement: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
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
                        const { facebookInsightsService } = await import('../../services/platforms/meta/facebook/insights.service');
                        const engagement = await facebookInsightsService.getPostEngagement(postId, account.accessToken);

                        return res.json({
                            success: true,
                            data: engagement
                        });
                    }
                }
            } else if (id.startsWith('ig_')) {
                const mediaId = id.replace('ig_', '');
                const instagramAccounts = accounts.filter((acc: any) => acc.provider === 'instagram_business');

                for (const account of instagramAccounts) {
                    try {
                        const { instagramPostsService } = await import('../../services/platforms/meta/instagram/ig.posts');
                        const igPost = await instagramPostsService.getInstagramPost(mediaId, account.accessToken);

                        if (igPost) {
                            return res.json({
                                success: true,
                                data: {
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
                                }
                            });
                        }
                    } catch {
                        continue;
                    }
                }
            }

            return res.json({
                success: true,
                data: { totalReactions: 0, totalComments: 0, totalShares: 0 }
            });

        } catch (error: any) {
            console.error("Get Post Engagement Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};