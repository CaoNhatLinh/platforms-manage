import { Request, Response } from 'express';
import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { socialAccountsService } from '../services/socialAccounts.service';
import { facebookStoriesService } from '../services/platforms/meta/facebook/stories.service';
import { instagramStoriesService } from '../services/platforms/meta/instagram';
import { storiesRepository } from '../repositories/stories.repository';
import { AuthenticatedRequest } from '../types';

export const storiesController = {
    publishStories: async (req: Request, res: Response) => {
        try {
            const userId = (req as any).user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }
            const { mediaUrls, socialAccountIds, scheduleTime, thumbnailUrl } = req.body;
            if (!mediaUrls || mediaUrls.length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'At least one media URL is required for stories'
                });
            }
            if (mediaUrls.length > 10) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Maximum 10 media items allowed per story batch'
                });
            }

            if (!socialAccountIds || socialAccountIds.length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'At least one account must be selected'
                });
            }


            const accounts = await socialAccountsService.getUserSocialAccounts(userId);


            const selectedAccounts = accounts.filter((acc: any) => socialAccountIds.includes(acc.id));


            const facebookTargets: Array<{ pageId: string; accessToken: string }> = [];
            const instagramTargets: Array<{ igUserId: string; accessToken: string; skipPageLookup: boolean }> = [];

            selectedAccounts.forEach((account: any) => {
                if (account.provider === 'facebook_page') {

                    facebookTargets.push({
                        pageId: account.providerId,
                        accessToken: account.accessToken
                    });


                    if (account.connectedInstagram?.instagramId) {
                        instagramTargets.push({
                            igUserId: account.connectedInstagram.instagramId,
                            accessToken: account.accessToken,
                            skipPageLookup: true
                        });
                    }
                } else if (account.provider === 'instagram_business') {

                    instagramTargets.push({
                        igUserId: account.providerId,
                        accessToken: account.accessToken,
                        skipPageLookup: true
                    });
                }
            });


            if (scheduleTime) {
                const scheduledDate = new Date(scheduleTime);
                const now = new Date();
                const minTime = new Date(now.getTime() + 20 * 60 * 1000);

                if (scheduledDate < minTime) {
                    return res.status(HTTP_STATUS.BAD_REQUEST).json({
                        success: false,
                        message: 'Story must be scheduled at least 20 minutes in the future'
                    });
                }

                const story = await storiesRepository.createStory({
                    userId,
                    mediaUrls,
                    thumbnailUrl,
                    socialAccountIds,
                    status: 'scheduled',
                    scheduledTime: scheduledDate
                });

                return res.status(HTTP_STATUS.CREATED).json({
                    success: true,
                    message: 'Story scheduled successfully',
                    data: story
                });
            }
            const results: any[] = [];
            const errors: any[] = [];

            for (const target of facebookTargets) {
                for (let i = 0; i < mediaUrls.length; i++) {
                    const url = mediaUrls[i];
                    try {
                        const isVideo = url.match(/\.(mp4|mov|avi|mkv|webm)$/i) ||
                            url.includes('/video/') ||
                            url.includes('resource_type=video');

                        let result;
                        if (isVideo) {
                            result = await facebookStoriesService.publishVideoStory(target.pageId, url, target.accessToken);
                        } else {
                            result = await facebookStoriesService.publishPhotoStory(target.pageId, url, target.accessToken);
                        }
                        results.push({ platform: 'facebook', pageId: target.pageId, order: i, ...result });
                    } catch (err: any) {
                        errors.push({ platform: 'facebook', pageId: target.pageId, order: i, error: err.message });
                    }
                }
            }


            for (const target of instagramTargets) {
                for (let i = 0; i < mediaUrls.length; i++) {
                    const url = mediaUrls[i];
                    try {
                        const result = await instagramStoriesService.publishInstagramStory(
                            target.igUserId,
                            url,
                            target.accessToken,
                            target.skipPageLookup
                        );
                        results.push({ platform: 'instagram', igUserId: target.igUserId, order: i, ...result });
                    } catch (err: any) {
                        errors.push({ platform: 'instagram', igUserId: target.igUserId, order: i, error: err.message });
                    }
                }
            }


            res.json({
                success: errors.length === 0,
                message: errors.length === 0 ? 'Stories published successfully' : 'Some stories failed to publish',
                data: { results, errors }
            });

        } catch (error: any) {
            console.error("Publish Stories Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },




    getScheduledStories: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const stories = await storiesRepository.getScheduledStories(userId);
            res.json({ success: true, data: stories });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },


    updateStorySchedule: async (req: AuthenticatedRequest, res: Response) => {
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

            const story = await storiesRepository.getStoryById(id);
            if (!story || story.userId !== userId) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Story not found'
                });
            }

            if (story.status !== 'scheduled') {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Can only update schedule for scheduled stories'
                });
            }


            const scheduledDate = new Date(scheduledTime);
            const now = new Date();
            const minTime = new Date(now.getTime() + 20 * 60 * 1000);
            const maxTime = new Date(now.getTime() + 29 * 24 * 60 * 60 * 1000);

            if (scheduledDate < minTime) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Story must be scheduled at least 20 minutes in the future'
                });
            }

            if (scheduledDate > maxTime) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Story cannot be scheduled more than 29 days in advance'
                });
            }

            const updatedStory = await storiesRepository.updateStorySchedule(id, scheduledDate);
            res.json({ success: true, data: updatedStory, message: 'Schedule updated successfully' });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },


    deleteScheduledStory: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { id } = req.params;
            const story = await storiesRepository.getStoryById(id);

            if (!story || story.userId !== userId) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Story not found'
                });
            }

            if (story.status !== 'scheduled') {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Can only delete scheduled stories'
                });
            }

            await storiesRepository.deleteStory(id);
            res.json({ success: true, message: 'Scheduled story deleted successfully' });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};