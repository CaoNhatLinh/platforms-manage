/**
 * Instagram Media Service
 * Chứa các hàm lấy media từ Instagram
 */

import axios from 'axios';
import { BASE_URL, getIgUserIdFromPage } from './ig.common';

export const instagramMediaService = {
    /**
     * Lấy danh sách media của IG account
     */
    getInstagramMedia: async (pageId: string, accessToken: string, skipPageLookup = false) => {
        try {
            const igUserId = await getIgUserIdFromPage(pageId, accessToken, skipPageLookup);
            if (!igUserId) {
                console.log(`[IG Media] No Instagram Business Account linked to page ${pageId}`);
                return [];
            }

            const response = await axios.get(`${BASE_URL}/${igUserId}/media`, {
                params: {
                    access_token: accessToken,
                    fields: "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_url,thumbnail_url,media_type}",
                    limit: 100
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            const errorMsg = error.response?.data?.error?.message || error.message;
            console.error(`[IG Media] Failed to get media for ${pageId}:`, errorMsg);
            return [];
        }
    }
};
