import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { geminiService } from '../services/ai/gemini.service';
import { HTTP_STATUS } from '../constants';

export const aiController = {
    enhanceText: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: 'Unauthorized'
                });
            }

            const { text, platform, options } = req.body;

            if (!text || typeof text !== 'string' || text.trim().length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Text is required and must be a non-empty string'
                });
            }

            if (text.length > 5000) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Text exceeds maximum length of 5000 characters'
                });
            }

            const validPlatforms = ['facebook', 'instagram', 'google', 'original'];
            if (!platform || !validPlatforms.includes(platform)) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: `Platform must be one of: ${validPlatforms.join(', ')}`
                });
            }

            const enhancedText = await geminiService.enhancePostText({
                text,
                platform,
                userId,
                options
            });

            return res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    originalText: text,
                    enhancedText
                }
            });
        } catch (error: any) {
            console.error('[AI Controller] Enhance text error:', error);
            const isQuotaError = error?.status === 429 || String(error?.message || '').includes('Quota exceeded') || String(error?.message || '').includes('RESOURCE_EXHAUSTED');
            const statusCode = isQuotaError ? 429 : HTTP_STATUS.INTERNAL_SERVER_ERROR;
            return res.status(statusCode).json({
                success: false,
                message: error.message || 'Failed to enhance text'
            });
        }
    },

    generateHashtags: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: 'Unauthorized'
                });
            }

            const { text, platform, count } = req.body;

            if (!text || typeof text !== 'string' || text.trim().length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Text is required'
                });
            }

            if (!platform) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Platform is required'
                });
            }

            const hashtagCount = count ? parseInt(count) : 10;
            if (isNaN(hashtagCount) || hashtagCount < 1 || hashtagCount > 30) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Count must be between 1 and 30'
                });
            }

            const hashtags = await geminiService.generateHashtags({
                text,
                platform,
                userId,
                count: hashtagCount
            });

            return res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    hashtags
                }
            });
        } catch (error: any) {
            console.error('[AI Controller] Generate hashtags error:', error);

            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || 'Failed to generate hashtags'
            });
        }
    },

    suggestCaptions: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: 'Unauthorized'
                });
            }

            const { topic, platform } = req.body;

            if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Topic is required'
                });
            }

            if (!platform) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Platform is required'
                });
            }

            const captions = await geminiService.suggestCaptions({
                topic,
                platform,
                userId
            });

            return res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    captions
                }
            });
        } catch (error: any) {
            console.error('[AI Controller] Suggest captions error:', error);

            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || 'Failed to suggest captions'
            });
        }
    },

    getConfig: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: 'Unauthorized'
                });
            }

            const { UserSettingsRepository } = await import('../repositories/userSettings.repository');
            const userSettingsRepo = new UserSettingsRepository();
            const settings = await userSettingsRepo.getAISettings(userId);

            return res.status(HTTP_STATUS.OK).json({
                success: true,
                data: settings || {}
            });
        } catch (error: any) {
            console.error('[AI Controller] Get config error:', error);
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: 'Failed to retrieve AI settings'
            });
        }
    },

    saveConfig: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: 'Unauthorized'
                });
            }

            const { defaultOptions } = req.body;

            const { UserSettingsRepository } = await import('../repositories/userSettings.repository');
            const userSettingsRepo = new UserSettingsRepository();
            await userSettingsRepo.saveAISettings(userId, { defaultOptions });

            return res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'AI settings saved successfully'
            });
        } catch (error: any) {
            console.error('[AI Controller] Save config error:', error);
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: 'Failed to save AI settings'
            });
        }
    }
};
