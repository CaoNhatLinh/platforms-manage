/**
 * Facebook Controller (Simplified - Phase 6)
 * Uses handlers for cross-platform operations
 */

import { Request, Response } from 'express';
import { metaService } from '../services/platforms/meta';
import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { mediaHandler, insightsHandler } from '../handlers';

export const facebookController = {
    /**
     * Get user's Facebook pages
     */
    getPages: async (req: Request, res: Response) => {
        try {
            const accessToken = req.headers['x-fb-access-token'] as string;
            if (!accessToken) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.FACEBOOK_ACCESS_TOKEN_REQUIRED
                });
            }

            const pages = await metaService.facebook.getPages(accessToken);
            res.json({ success: true, data: pages });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Get posts for a page (FB or IG)
     */
    getPosts: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const pageAccessToken = req.query.pageAccessToken as string;
            const platform = req.query.platform as string;
            const userAccessToken = req.headers['x-fb-access-token'] as string;

            const token = pageAccessToken || userAccessToken;

            if (!token) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.ACCESS_TOKEN_REQUIRED
                });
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

            res.json({ success: true, data: posts });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Create a post
     */
    createPost: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const { message, link, pageAccessToken } = req.body;

            if (!message) return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: ERROR_MESSAGES.MESSAGE_REQUIRED
            });

            if (!pageAccessToken) return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: ERROR_MESSAGES.PAGE_ACCESS_TOKEN_REQUIRED
            });

            const result = await metaService.facebook.createPost(pageId, message, link, undefined, pageAccessToken);
            res.json({ success: true, data: { id: result.id, message: "Post created successfully" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Get page insights
     */
    getInsights: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const pageAccessToken = req.query.pageAccessToken as string;

            if (!pageAccessToken) return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: ERROR_MESSAGES.PAGE_ACCESS_TOKEN_REQUIRED
            });

            const stats = await metaService.facebook.getInsights(pageId, pageAccessToken);
            res.json({ success: true, data: stats });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Upload photo
     */
    uploadPhoto: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const { url, caption, pageAccessToken } = req.body;
            const file = req.file;

            if (!url && !file) return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: ERROR_MESSAGES.IMAGE_URL_OR_FILE_REQUIRED
            });

            if (!pageAccessToken) return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: ERROR_MESSAGES.PAGE_ACCESS_TOKEN_REQUIRED
            });

            const result = await metaService.facebook.uploadPhoto(pageId, file, url, caption, pageAccessToken);
            res.json({ success: true, data: { id: result.id, post_id: result.post_id, message: "Photo uploaded successfully" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Initialize video upload
     */
    initVideoUpload: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const { fileName, fileSize, title, description, pageAccessToken } = req.body;

            if (!fileSize || !pageAccessToken) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.FILE_SIZE_AND_PAGE_ACCESS_TOKEN_REQUIRED
                });
            }

            const result = await metaService.facebook.initVideoUpload(pageId, fileName, fileSize, title, description, pageAccessToken);
            res.json({ success: true, data: { ...result, message: "Upload session initialized" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Upload video chunk
     */
    uploadVideoChunk: async (req: Request, res: Response) => {
        try {
            const { uploadSessionId, chunkIndex, pageAccessToken, pageId } = req.body;
            const chunk = req.file;

            if (!uploadSessionId || !chunk || !pageAccessToken || !pageId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED + " and Page ID"
                });
            }

            const result = await metaService.facebook.uploadVideoChunk(pageId, uploadSessionId, chunk, pageAccessToken);
            res.json({ success: true, data: { ...result, message: "Chunk uploaded successfully" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Finish video upload
     */
    finishVideoUpload: async (req: Request, res: Response) => {
        try {
            const { pageId } = req.params;
            const { uploadSessionId, pageAccessToken, pageId: bodyPageId } = req.body;
            const finalPageId = pageId || bodyPageId;

            if (!uploadSessionId || !pageAccessToken || !finalPageId) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED
                });
            }

            const result = await metaService.facebook.finishVideoUpload(finalPageId, uploadSessionId, pageAccessToken);
            res.json({ success: true, data: { ...result, message: "Video uploaded and published successfully" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    /**
     * Publish to Instagram
     */
    publishToInstagram: async (req: Request, res: Response) => {
        try {
            const { pageId, imageUrl, videoUrl, mediaType, caption, pageAccessToken } = req.body;

            if (!pageId || !pageAccessToken) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.PAGE_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED
                });
            }

            if (!imageUrl && !videoUrl) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: ERROR_MESSAGES.EITHER_IMAGE_OR_VIDEO_URL_REQUIRED
                });
            }

            const result = await metaService.instagram.publishToInstagram(pageId, imageUrl, videoUrl, mediaType, caption, pageAccessToken);
            res.json({ success: true, data: { id: result?.id, message: "Published to Instagram successfully" } });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};