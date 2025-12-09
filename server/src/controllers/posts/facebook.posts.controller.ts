import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { socialAccountsService } from '../../services/socialAccounts.service';
import { facebookPostService } from '../../services/platforms/facebook/posts.service';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../constants';

export const facebookPostsController = {
    
    updateFacebookPost: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { id } = req.params;
            const { message, is_hidden, is_pinned } = req.body;

            
            if (!id.startsWith('fb_')) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Only Facebook posts can be updated via this endpoint'
                });
            }

            
            const parts = id.split('_');
            if (parts.length < 3) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Invalid post ID format'
                });
            }

            const pageId = parts[1];
            const postId = parts.slice(1).join('_');

            
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

            if (!account) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Facebook account not found'
                });
            }

            await facebookPostService.updatePost(postId, { message, is_hidden, is_pinned }, account.accessToken);

            res.json({
                success: true,
                message: 'Post updated successfully'
            });
        } catch (error: any) {
            console.error("Update Facebook Post Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    
    deleteFacebookPost: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { id } = req.params;

            
            if (!id.startsWith('fb_')) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Only Facebook posts can be deleted via this endpoint'
                });
            }

            
            const parts = id.split('_');
            if (parts.length < 3) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Invalid post ID format'
                });
            }

            const pageId = parts[1];
            const postId = parts.slice(1).join('_');

            
            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

            if (!account) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Facebook account not found'
                });
            }

            await facebookPostService.deletePost(postId, account.accessToken);

            res.json({
                success: true,
                message: 'Post deleted successfully'
            });
        } catch (error: any) {
            console.error("Delete Facebook Post Error:", error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};