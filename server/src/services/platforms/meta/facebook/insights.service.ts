/**
 * Facebook Insights Service
 * Chứa tất cả hàm liên quan đến insights, engagement, comments, reactions
 */

import axios from 'axios';
import { BASE_URL } from './common';

// Forward reference - sẽ import từ posts service cho getPostWithInsights
// Tạm thời giữ reference để tránh circular dependency
let _getPost: any = null;
let _getPostInsights: any = null;
let _getVideoInsights: any = null;

export const setPostServiceRef = (getPost: any, getPostInsights: any, getVideoInsights: any) => {
    _getPost = getPost;
    _getPostInsights = getPostInsights;
    _getVideoInsights = getVideoInsights;
};

export const facebookInsightsService = {
    /**
     * Lấy engagement metrics của post
     */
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
            console.error('[FB Insights] Get Post Engagement Error:', error.response?.data?.error?.message || error.message);
            return { totalReactions: 0, totalComments: 0, totalShares: 0 };
        }
    },

    /**
     * Lấy insights của post (impressions, clicks, etc.)
     */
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
            console.error('[FB Insights] Get Post Insights Error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Lấy comments của post
     */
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
            console.error('[FB Insights] Get Post Comments Error:', error.response?.data?.error?.message || error.message);
            return [];
        }
    },

    /**
     * Lấy reactions của post
     */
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
            console.error('[FB Insights] Get Post Reactions Error:', error.response?.data?.error?.message || error.message);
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
            console.error('[FB Insights] Get Video Insights Error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Lấy chi tiết post với đầy đủ engagement và insights
     * Convenience method kết hợp getPost, getPostEngagement, getPostInsights
     */
    getPostWithInsights: async (postId: string, accessToken: string, isVideo = false, getPostFn?: any) => {
        try {
            // Import động để tránh circular dependency
            const { facebookPostService } = await import('./posts.service');

            // Lấy basic post data với engagement
            const postData = await facebookPostService.getPost(postId, accessToken);
            if (!postData) return null;

            // Lấy insights
            let insights = await facebookInsightsService.getPostInsights(postId, accessToken);

            // Nếu là video, lấy thêm video insights
            if (isVideo) {
                const videoInsights = await facebookInsightsService.getVideoInsights(postId, accessToken);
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
            console.error('[FB Insights] Get Post With Insights Error:', error.message);
            return null;
        }
    }
};
