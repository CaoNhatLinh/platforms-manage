/**
 * Facebook Posts Service
 * CRUD operations cho Facebook posts
 * NOTE: Insights functions đã được move sang insights.service.ts
 */

import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';
import { facebookMediaService } from './media.service';
import { facebookReelsService } from './reels.service';
import { isVideoUrl } from '../../../../utils/mediaUtils';

export const facebookPostService = {

    /**
     * Lấy danh sách posts (published + scheduled)
     */
    getPosts: async (pageId: string, accessToken: string) => {
        try {
            const fields = [
                'id',
                'message',
                'created_time',
                'updated_time',
                'status_type',
                'full_picture',
                'attachments{media,url,type}',
                'is_published',
                'is_hidden',
                'scheduled_publish_time'
            ].join(',');

            const [publishedRes, scheduledRes] = await Promise.all([
                axios.get(`${BASE_URL}/${pageId}/posts`, {
                    params: { access_token: accessToken, fields, limit: 100 }
                }),
                axios.get(`${BASE_URL}/${pageId}/scheduled_posts`, {
                    params: { access_token: accessToken, fields, limit: 100 }
                })
            ]);

            const publishedPosts = publishedRes.data.data || [];
            const scheduledPosts = scheduledRes.data.data || [];
            return [
                ...publishedPosts,
                ...scheduledPosts.map((p: any) => ({ ...p, is_scheduled: true }))
            ];
        } catch (error: any) {
            handleFacebookError(error, 'Get Posts');
        }
    },

    /**
     * Lấy single post với engagement data (v24)
     * NOTE: Insights được fetch riêng trong handler để tránh lỗi với post không hỗ trợ
     */
    getPost: async (postId: string, accessToken: string) => {
        try {
            const fields = [
                'id',
                'message',
                'created_time',
                'updated_time',
                'status_type',
                'permalink_url',
                'attachments{media,url,type}',
                'is_published',
                'is_hidden',
                'is_expired',
                'scheduled_publish_time',
                'story',
                'full_picture',
                'from{id,name,picture}',
                'admin_creator{id,name}',
                'shares',
                'reactions.summary(true).limit(0)',
                'comments.summary(true).limit(10){id,message,created_time,from{id,name,picture},like_count}',
                'reactions.type(LIKE).summary(true).limit(0).as(reactions_like)',
                'reactions.type(LOVE).summary(true).limit(0).as(reactions_love)',
                'reactions.type(CARE).summary(true).limit(0).as(reactions_care)',
                'reactions.type(HAHA).summary(true).limit(0).as(reactions_haha)',
                'reactions.type(WOW).summary(true).limit(0).as(reactions_wow)',
                'reactions.type(SAD).summary(true).limit(0).as(reactions_sad)',
                'reactions.type(ANGRY).summary(true).limit(0).as(reactions_angry)'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken, fields }
            });

            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Get Post');
        }
    },

    /**
     * Tạo post (text/link/photo)
     */
    createPost: async (pageId: string, message: string, link: string | undefined, attachedMediaIds: string[] | undefined, accessToken: string, scheduledPublishTime?: number, picture?: string) => {
        try {
            let finalMessage = message;
            const payload: any = {
                access_token: accessToken
            };

            if (attachedMediaIds && attachedMediaIds.length > 0) {
                if (link) {
                    finalMessage = finalMessage ? `${finalMessage}\n\n${link}` : link;
                }
                payload.attached_media = attachedMediaIds.map(id => ({ media_fbid: id }));
            } else {
                if (link) {
                    payload.link = link;
                    if (picture) {
                        payload.picture = picture;
                    }
                }
            }

            payload.message = finalMessage;

            if (scheduledPublishTime) {
                payload.published = false;
                payload.scheduled_publish_time = scheduledPublishTime;
            }
            const response = await axios.post(`${BASE_URL}/${pageId}/feed`, payload);
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Create Post');
        }
    },

    /**
     * Unified publish - handles text/photo/video/reel
     */
    publishFacebookPost: async (pageId: string, message: string, mediaUrls: string[], link: string | undefined, accessToken: string, scheduledPublishTime?: number, isReel?: boolean, reelTitle?: string) => {
        try {
            // Tìm video URL
            let videoUrl = mediaUrls.find(url => isVideoUrl(url));
            if (!videoUrl && link && isVideoUrl(link)) {
                videoUrl = link;
            }

            // Publish video/reel
            if (videoUrl) {
                if (isReel) {
                    return await facebookReelsService.publishFromUrl(pageId, videoUrl, message, accessToken, scheduledPublishTime, reelTitle);
                }
                return await facebookMediaService.publishVideoFromUrl(pageId, videoUrl, message, accessToken, scheduledPublishTime);
            }

            // Link với custom picture
            if (link && mediaUrls.length > 0) {
                const customPictureUrl = mediaUrls.find(url => !isVideoUrl(url));
                if (customPictureUrl) {
                    return await facebookPostService.createPost(pageId, message, link, undefined, accessToken, scheduledPublishTime, customPictureUrl);
                }
            }

            // Multiple photos
            if (mediaUrls.length > 0) {
                const attachedMediaIds: string[] = [];
                for (const url of mediaUrls) {
                    const id = await facebookMediaService.uploadUnpublishedPhoto(pageId, undefined, url, accessToken);
                    if (id) attachedMediaIds.push(id);
                }

                if (attachedMediaIds.length > 0) {
                    return await facebookPostService.createPost(pageId, message, link, attachedMediaIds, accessToken, scheduledPublishTime);
                }
            }

            // Text-only post
            return await facebookPostService.createPost(pageId, message, link, undefined, accessToken, scheduledPublishTime);
        } catch (error: any) {
            handleFacebookError(error, 'Publish Facebook Post');
        }
    },

    /**
     * Update scheduled publish time
     */
    updateScheduledPost: async (postId: string, scheduledPublishTime: number, accessToken: string) => {
        try {
            const response = await axios.post(`${BASE_URL}/${postId}`, null, {
                params: {
                    scheduled_publish_time: scheduledPublishTime,
                    access_token: accessToken
                }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Update Scheduled Post');
        }
    },

    /**
     * Update post message/hidden/pinned
     */
    updatePost: async (postId: string, updates: { message?: string; is_hidden?: boolean; is_pinned?: boolean }, accessToken: string) => {
        try {
            const params: any = { access_token: accessToken };

            if (updates.message !== undefined) {
                params.message = updates.message;
            }
            if (updates.is_hidden !== undefined) {
                params.is_hidden = updates.is_hidden;
            }
            if (updates.is_pinned !== undefined) {
                params.is_pinned = updates.is_pinned;
            }

            const response = await axios.post(`${BASE_URL}/${postId}`, null, { params });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Update Post');
        }
    },

    /**
     * Delete post
     */
    deletePost: async (postId: string, accessToken: string) => {
        try {
            const response = await axios.delete(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Delete Post');
        }
    }
};
