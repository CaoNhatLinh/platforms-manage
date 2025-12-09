/**
 * Instagram Insights Service
 * Chứa các hàm lấy insights và metrics từ Instagram
 */

import axios from 'axios';
import { BASE_URL } from './ig.common';

export const instagramInsightsService = {
    /**
     * Lấy insights cho Instagram media
     * @param mediaId - ID của media
     * @param accessToken - Access token
     * @param mediaType - Loại media (IMAGE, VIDEO, CAROUSEL_ALBUM, REELS, STORY)
     */
    getMediaInsights: async (mediaId: string, accessToken: string, mediaType: string) => {
        try {
            // Xác định metrics dựa trên loại media
            let metrics: string[];

            if (mediaType === 'REELS') {
                // Reel-specific metrics
                metrics = ['plays', 'reach', 'saved', 'shares', 'comments', 'likes', 'total_interactions'];
            } else if (mediaType === 'STORY') {
                // Story-specific metrics (chỉ có 24h)
                metrics = ['reach', 'impressions', 'exits', 'replies', 'taps_forward', 'taps_back'];
            } else {
                // Standard post metrics (IMAGE, VIDEO, CAROUSEL_ALBUM)
                metrics = ['reach', 'impressions', 'engagement', 'saved'];
            }

            const response = await axios.get(`${BASE_URL}/${mediaId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics.join(',')
                }
            });

            // Parse response thành object
            const insightsData: Record<string, any> = {};
            for (const item of response.data.data || []) {
                insightsData[item.name] = item.values?.[0]?.value ?? 0;
            }

            return insightsData;
        } catch (error: any) {
            // Story insights có thể fail nếu hết 24h
            const errorMsg = error.response?.data?.error?.message || error.message;
            console.error(`[IG Insights] Failed to get insights for media ${mediaId}:`, errorMsg);

            // Return null thay vì throw để caller có thể handle
            return null;
        }
    },

    /**
     * Lấy chi tiết story với insights (nếu còn trong 24h)
     */
    getStoryWithInsights: async (storyId: string, accessToken: string) => {
        try {
            // Lấy basic story data
            const storyData = await axios.get(`${BASE_URL}/${storyId}`, {
                params: {
                    access_token: accessToken,
                    fields: 'id,media_type,media_url,thumbnail_url,timestamp,permalink'
                }
            });

            // Thử lấy insights (có thể fail nếu quá 24h)
            let insights = null;
            try {
                insights = await instagramInsightsService.getMediaInsights(storyId, accessToken, 'STORY');
            } catch (e) {
                // Insights không có sẵn - story đã quá 24h
                console.log(`[IG Insights] Story insights not available for ${storyId}`);
            }

            return {
                ...storyData.data,
                insights
            };
        } catch (error: any) {
            console.error(`[IG Insights] Failed to get story ${storyId}:`, error.message);
            throw error;
        }
    }
};
