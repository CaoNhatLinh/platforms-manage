/**
 * Stories Controller (Simplified - Phase 6)
 * Uses StoriesHandler for platform routing
 */

import { Request, Response } from 'express';
import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { socialAccountsService } from '../services/socialAccounts.service';
import { storiesHandler } from '../handlers';
import { storiesRepository } from '../repositories/stories.repository';
import { AuthenticatedRequest } from '../types';

export const storiesController = {
    /**
     * Publish stories to selected accounts
     */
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

            // Validation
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

            // Get accounts
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const selectedAccounts = accounts.filter((acc: any) => socialAccountIds.includes(acc.id));

            // Handle scheduling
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

            // Publish immediately using handler
            const results: any[] = [];
            const errors: any[] = [];

            for (const account of selectedAccounts) {
                const platform = account.provider === 'facebook_page' ? 'facebook' :
                    account.provider === 'instagram_business' ? 'instagram' : null;

                if (!platform) continue;

                for (let i = 0; i < mediaUrls.length; i++) {
                    try {
                        const result = await storiesHandler.publishStory({
                            mediaUrl: mediaUrls[i],
                            pageId: account.providerId,
                            accessToken: account.accessToken,
                            platform: platform as 'facebook' | 'instagram',
                            skipPageLookup: true
                        });
                        results.push({ platform, accountId: account.id, order: i, ...result });
                    } catch (err: any) {
                        errors.push({ platform, accountId: account.id, order: i, error: err.message });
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

    /**
     * Get scheduled stories
     */
    getScheduledStories: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const stories = await storiesHandler.getScheduledStories(userId);
            res.json({ success: true, data: stories });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Update story schedule
     */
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

            // Validate schedule time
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

    /**
     * Delete scheduled story
     */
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