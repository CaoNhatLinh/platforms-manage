import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { postsRepository } from '../../repositories/posts.repository';
import { socialAccountsService } from '../../services/socialAccounts.service';
import { facebookPostService } from '../../services/platforms/facebook/posts.service';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../constants';

export const scheduledPostsController = {
    
    getScheduledPosts: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const posts = await postsRepository.getScheduledPosts(userId);
            res.json({ success: true, data: posts });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    
    updateScheduledPost: async (req: AuthenticatedRequest, res: Response) => {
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

            
            const post = await postsRepository.getPostById(id);
            if (!post) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Scheduled post not found'
                });
            }

            if (post.userId !== userId) {
                return res.status(HTTP_STATUS.FORBIDDEN).json({
                    success: false,
                    message: 'You do not have permission to update this post'
                });
            }

            
            if (scheduledTime) {
                await postsRepository.updateScheduledTime(id, new Date(scheduledTime));
            }

            res.json({
                success: true,
                message: 'Scheduled post updated successfully'
            });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    
    deleteScheduledPost: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { id } = req.params;

            
            
            
            

            if (id.startsWith('fb_')) {
                
                
                const parts = id.replace('fb_', '').split('_');
                if (parts.length < 2) {
                    return res.status(HTTP_STATUS.BAD_REQUEST).json({
                        success: false,
                        message: 'Invalid Facebook post ID format'
                    });
                }

                const pageId = parts[0];
                const postId = parts.slice(1).join('_'); 
                const fullPostId = `${pageId}_${postId}`;

                
                const accounts = await socialAccountsService.getUserSocialAccounts(userId);
                const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

                if (!account) {
                    return res.status(HTTP_STATUS.NOT_FOUND).json({
                        success: false,
                        message: 'Facebook account not found for this post'
                    });
                }

                
                await facebookPostService.deletePost(fullPostId, account.accessToken);

                return res.json({
                    success: true,
                    message: 'Facebook post deleted successfully'
                });

            } else if (id.startsWith('ig_')) {
                
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Instagram posts cannot be deleted via API. Please delete manually on Instagram.'
                });

            } else {
                
                const post = await postsRepository.getPostById(id);
                if (!post) {
                    return res.status(HTTP_STATUS.NOT_FOUND).json({
                        success: false,
                        message: 'Scheduled post not found'
                    });
                }

                if (post.userId !== userId) {
                    return res.status(HTTP_STATUS.FORBIDDEN).json({
                        success: false,
                        message: 'You do not have permission to delete this post'
                    });
                }

                await postsRepository.deleteScheduledPost(id);

                return res.json({
                    success: true,
                    message: 'Scheduled post deleted successfully'
                });
            }
        } catch (error: any) {
            console.error('Delete post error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};