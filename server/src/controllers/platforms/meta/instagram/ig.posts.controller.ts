/**
 * Instagram Posts Controller
 * Handles Instagram post publishing endpoints
 */

import { Response } from 'express';
import { AuthenticatedRequest } from '../../../../types';
import { instagramPostsService } from '../../../../services/platforms/meta/instagram/ig.posts';

export const igPostsController = {
    /**
     * Publish content to Instagram
     * POST /api/instagram/publish
     */
    publishToInstagram: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user!.uid;
            const {
                pageId,
                imageUrl,
                videoUrl,
                mediaType,
                message,
                accessToken,
                skipPageLookup
            } = req.body;

            // Validate required fields
            if (!pageId) {
                res.status(400).json({
                    success: false,
                    message: 'pageId is required'
                });
                return;
            }

            if (!accessToken) {
                res.status(400).json({
                    success: false,
                    message: 'accessToken is required'
                });
                return;
            }

            if (!imageUrl && !videoUrl) {
                res.status(400).json({
                    success: false,
                    message: 'Either imageUrl or videoUrl is required'
                });
                return;
            }

            if (!mediaType) {
                res.status(400).json({
                    success: false,
                    message: 'mediaType is required (IMAGE, VIDEO, or REELS)'
                });
                return;
            }

            // Publish to Instagram
            const result = await instagramPostsService.publishToInstagram(
                pageId,
                imageUrl,
                videoUrl,
                mediaType,
                message,
                accessToken,
                skipPageLookup
            );

            res.json({
                success: true,
                data: result,
                message: 'Successfully published to Instagram'
            });
        } catch (error: any) {
            console.error('Error publishing to Instagram:', error);
            res.status(error.status || 500).json({
                success: false,
                message: error.message || 'Failed to publish to Instagram',
                error: error.response?.data || error.message
            });
        }
    }
};
