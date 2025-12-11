import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { socialAccountsService } from '../../../services/socialAccounts.service';
import { facebookPostService } from '../../../services/platforms/meta/facebook/posts.service';
import { metaService } from '../../../services/platforms/meta';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../../constants';
import { BaseController } from '../../base.controller';
import { PlatformCreatePostRequestDTO, UpdatePostRequestDTO } from '../../../types/dtos/request.dto';

class FacebookPostsController extends BaseController {

    /**
     * Get posts for a page (FB or IG)
     */
    public getPosts = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId } = req.params;
            const pageAccessToken = req.query.pageAccessToken as string;
            const platform = req.query.platform as string;
            const userAccessToken = req.headers['x-fb-access-token'] as string;

            const token = pageAccessToken || userAccessToken;

            if (!token) {
                this.sendBadRequest(res, ERROR_MESSAGES.ACCESS_TOKEN_REQUIRED);
                return;
            }

            let posts;
            if (platform === 'instagram') {
                const igMedia = await metaService.instagram.getInstagramMedia(pageId, token);
                posts = (igMedia || []).map((m: any) => {
                    const type = m.media_type?.toLowerCase();
                    let displayUrl = m.media_url;
                    if (type === 'video' && m.thumbnail_url) {
                        displayUrl = m.thumbnail_url;
                    }
                    return {
                        id: m.id,
                        message: m.caption,
                        created_time: m.timestamp,
                        full_picture: displayUrl,
                        status_type: type === 'video' ? 'added_video' : 'added_photos',
                        permalink_url: m.permalink,
                        platform: 'instagram',
                        media_type: m.media_type,
                        media_product_type: m.media_product_type,
                        children: m.children?.data
                    };
                });
            } else {
                posts = await metaService.facebook.getPosts(pageId, token);
            }

            this.sendSuccess(res, posts);
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * Create a post
     */
    public createPost = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId } = req.params;
            const { message, link, pageAccessToken } = req.body as PlatformCreatePostRequestDTO;

            if (!message) {
                this.sendBadRequest(res, ERROR_MESSAGES.MESSAGE_REQUIRED);
                return;
            }

            if (!pageAccessToken) {
                this.sendBadRequest(res, ERROR_MESSAGES.PAGE_ACCESS_TOKEN_REQUIRED);
                return;
            }

            const result = await metaService.facebook.createPost(pageId, message, link, undefined, pageAccessToken);
            this.sendCreated(res, { id: result.id, message: "Post created successfully" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    public updateFacebookPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const { message, is_hidden, is_pinned } = req.body as UpdatePostRequestDTO;


            if (!id.startsWith('fb_')) {
                this.sendBadRequest(res, 'Only Facebook posts can be updated via this endpoint');
                return;
            }


            const parts = id.split('_');
            if (parts.length < 3) {
                this.sendBadRequest(res, 'Invalid post ID format');
                return;
            }

            const pageId = parts[1];
            const postId = parts.slice(1).join('_');


            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

            if (!account) {
                this.sendNotFound(res, 'Facebook account not found');
                return;
            }

            await facebookPostService.updatePost(postId, { message, is_hidden, is_pinned }, account.accessToken);

            this.sendSuccess(res, null, 'Post updated successfully');
        } catch (error: any) {
            console.error("Update Facebook Post Error:", error);
            this.sendError(res, error);
        }
    };


    public deleteFacebookPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;


            if (!id.startsWith('fb_')) {
                this.sendBadRequest(res, 'Only Facebook posts can be deleted via this endpoint');
                return;
            }


            const parts = id.split('_');
            if (parts.length < 3) {
                this.sendBadRequest(res, 'Invalid post ID format');
                return;
            }

            const pageId = parts[1];
            const postId = parts.slice(1).join('_');


            const accounts = await socialAccountsService.getUserSocialAccounts(userId);
            const account = accounts.find((acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page');

            if (!account) {
                this.sendNotFound(res, 'Facebook account not found');
                return;
            }

            await facebookPostService.deletePost(postId, account.accessToken);

            this.sendSuccess(res, null, 'Post deleted successfully');
        } catch (error: any) {
            console.error("Delete Facebook Post Error:", error);
            this.sendError(res, error);
        }
    };
}

export const facebookPostsController = new FacebookPostsController();