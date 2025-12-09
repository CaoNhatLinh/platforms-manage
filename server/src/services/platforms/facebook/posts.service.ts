import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';

import { facebookMediaService } from './media.service';
import { facebookReelsService } from './reels.service';

export const facebookPostService = {

    getPosts: async (pageId: string, accessToken: string) => {
        try {
            const fields = [
                'id',
                'message',
                'created_time',
                'updated_time',
                'status_type',
                'permalink_url',
                'full_picture',
                'attachments{media,url,title,description,type}',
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

    getPost: async (postId: string, accessToken: string) => {
        try {
            const fields = [
                'id',
                'message',
                'created_time',
                'updated_time',
                'status_type',
                'permalink_url',
                'full_picture',
                'attachments{media,url,title,description,type}',
                'is_published',
                'is_hidden',
                'is_expired',
                'scheduled_publish_time',
                'shares',
                'reactions.summary(true).limit(0)',
                'comments.summary(true).limit(10){id,message,created_time,from{id,name,picture},like_count}',
                'reactions.type(LIKE).summary(true).limit(0).as(reactions_like)',
                'reactions.type(LOVE).summary(true).limit(0).as(reactions_love)',
                'reactions.type(CARE).summary(true).limit(0).as(reactions_care)',
                'reactions.type(HAHA).summary(true).limit(0).as(reactions_haha)',
                'reactions.type(WOW).summary(true).limit(0).as(reactions_wow)',
                'reactions.type(SAD).summary(true).limit(0).as(reactions_sad)',
                'reactions.type(ANGRY).summary(true).limit(0).as(reactions_angry)',
                'story',
                'admin_creator{id,name}',
                'from{id,name,picture}'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken, fields }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Get Post');
        }
    },

    getPostEngagement: async (postId: string, accessToken: string) => {
        try {
            const fields = 'comments.summary(true),reactions.summary(true),shares,created_time,message,from{id,name,picture},full_picture';

            const response = await axios.get(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken, fields }
            });

            const data = response.data;
            return {
                totalReactions: data.reactions?.summary?.total_count || 0,
                totalComments: data.comments?.summary?.total_count || 0,
                totalShares: data.shares?.count || 0,
                createdAt: data.created_time,
                content: data.message || '',
                thumbnailUrl: data.full_picture,
                author: data.from ? {
                    id: data.from.id,
                    name: data.from.name,
                    picture: data.from.picture?.data?.url
                } : undefined
            };
        } catch (error: any) {
            console.error('[FB Posts] Get Post Engagement Error:', error.response?.data?.error?.message || error.message);
            return { totalReactions: 0, totalComments: 0, totalShares: 0 };
        }
    },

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


    publishFacebookPost: async (pageId: string, message: string, mediaUrls: string[], link: string | undefined, accessToken: string, scheduledPublishTime?: number, isReel?: boolean, reelTitle?: string) => {
        try {
            const getMediaType = (url: string) => {
                const isVideo = url.match(/\.(mp4|mov|avi|mkv|webm)$/i) || url.includes('/video/') || url.includes('resource_type=video');
                return isVideo ? 'VIDEO' : 'IMAGE';
            };

            let videoUrl = mediaUrls.find(url => getMediaType(url) === 'VIDEO');
            if (!videoUrl && link && getMediaType(link) === 'VIDEO') {
                videoUrl = link;
            }

            if (videoUrl) {
                if (isReel) {
                    return await facebookReelsService.publishFromUrl(pageId, videoUrl, message, accessToken, scheduledPublishTime, reelTitle);
                }
                return await facebookMediaService.publishVideoFromUrl(pageId, videoUrl, message, accessToken, scheduledPublishTime);
            }

            if (link && mediaUrls.length > 0) {
                const customPictureUrl = mediaUrls.find(url => getMediaType(url) === 'IMAGE');

                if (customPictureUrl) {
                    return await facebookPostService.createPost(pageId, message, link, undefined, accessToken, scheduledPublishTime, customPictureUrl);
                }
            }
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
            return await facebookPostService.createPost(pageId, message, link, undefined, accessToken, scheduledPublishTime);
        } catch (error: any) {
            handleFacebookError(error, 'Publish Facebook Post');
        }
    },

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

    deletePost: async (postId: string, accessToken: string) => {
        try {
            const response = await axios.delete(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Delete Post');
        }
    },

    getPostInsights: async (postId: string, accessToken: string) => {
        try {
            const metrics = [
                'post_impressions',
                'post_impressions_unique',
                'post_engaged_users',
                'post_clicks',
                'post_reactions_by_type_total'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${postId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics
                }
            });

            const insightsData: any = {};
            for (const item of response.data.data || []) {
                insightsData[item.name] = item.values?.[0]?.value || 0;
            }

            return insightsData;
        } catch (error: any) {
            console.error('[FB Posts] Get Post Insights Error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    getPostComments: async (postId: string, accessToken: string, limit = 50) => {
        try {
            const response = await axios.get(`${BASE_URL}/${postId}/comments`, {
                params: {
                    access_token: accessToken,
                    fields: 'id,message,created_time,from{id,name,picture},like_count,comment_count',
                    limit
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            console.error('[FB Posts] Get Post Comments Error:', error.response?.data?.error?.message || error.message);
            return [];
        }
    },

    getPostReactions: async (postId: string, accessToken: string, limit = 100) => {
        try {
            const response = await axios.get(`${BASE_URL}/${postId}/reactions`, {
                params: {
                    access_token: accessToken,
                    summary: 'total_count',
                    limit
                }
            });
            return {
                data: response.data.data || [],
                total: response.data.summary?.total_count || 0
            };
        } catch (error: any) {
            console.error('[FB Posts] Get Post Reactions Error:', error.response?.data?.error?.message || error.message);
            return { data: [], total: 0 };
        }
    },

    /**
     * Lấy insights cho Facebook Video/Reel
     * @param videoId - ID của video
     * @param accessToken - Access token
     */
    getVideoInsights: async (videoId: string, accessToken: string) => {
        try {
            const metrics = [
                'total_video_views',
                'total_video_views_unique',
                'total_video_avg_time_watched',
                'total_video_complete_views',
                'total_video_10s_views',
                'total_video_60s_excludes_shorter_views'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${videoId}/video_insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics
                }
            });

            // Parse response thành object
            const insightsData: Record<string, any> = {};
            for (const item of response.data.data || []) {
                insightsData[item.name] = item.values?.[0]?.value ?? 0;
            }

            return insightsData;
        } catch (error: any) {
            console.error('[FB Posts] Get Video Insights Error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Lấy chi tiết post với đầy đủ engagement và insights
     * Convenience method kết hợp getPost, getPostEngagement, getPostInsights
     */
    getPostWithInsights: async (postId: string, accessToken: string, isVideo = false) => {
        try {
            // Lấy basic post data với engagement
            const postData = await facebookPostService.getPost(postId, accessToken);
            if (!postData) return null;

            // Lấy insights
            let insights = await facebookPostService.getPostInsights(postId, accessToken);

            // Nếu là video, lấy thêm video insights
            if (isVideo) {
                const videoInsights = await facebookPostService.getVideoInsights(postId, accessToken);
                if (videoInsights) {
                    insights = { ...insights, ...videoInsights };
                }
            }

            // Extract reactions breakdown
            const reactions = {
                like: postData.reactions_like?.summary?.total_count || 0,
                love: postData.reactions_love?.summary?.total_count || 0,
                care: postData.reactions_care?.summary?.total_count || 0,
                haha: postData.reactions_haha?.summary?.total_count || 0,
                wow: postData.reactions_wow?.summary?.total_count || 0,
                sad: postData.reactions_sad?.summary?.total_count || 0,
                angry: postData.reactions_angry?.summary?.total_count || 0
            };

            return {
                ...postData,
                insights: insights ? {
                    ...insights,
                    reactions
                } : null,
                engagement: {
                    likes: postData.reactions?.summary?.total_count || 0,
                    comments: postData.comments?.summary?.total_count || 0,
                    shares: postData.shares?.count || 0
                }
            };
        } catch (error: any) {
            console.error('[FB Posts] Get Post With Insights Error:', error.message);
            return null;
        }
    }
};
