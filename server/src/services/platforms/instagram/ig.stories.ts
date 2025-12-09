/**
 * Instagram Stories Service
 * Chứa các hàm liên quan đến Instagram Stories
 */

import axios from 'axios';
import { BASE_URL, waitForContainer, getIgUserIdFromPage, isLikelyIgUserId } from './ig.common';
import { handleFacebookError } from '../facebook/common';

export const instagramStoriesService = {
    /**
     * Publish story lên Instagram
     */
    publishInstagramStory: async (igUserId: string, mediaUrl: string, accessToken: string, skipPageLookup = false) => {
        try {
            const targetIgUserId = await getIgUserIdFromPage(igUserId, accessToken, skipPageLookup);
            if (!targetIgUserId) {
                throw new Error("No Instagram Business Account linked to this page");
            }

            // Detect media type
            const isVideo = mediaUrl.match(/\.(mp4|mov|avi|mkv|webm)$/i) ||
                mediaUrl.includes('/video/') ||
                mediaUrl.includes('resource_type=video');

            // Create container
            const containerParams: any = {
                access_token: accessToken,
                media_type: 'STORIES'
            };

            if (isVideo) {
                containerParams.video_url = mediaUrl;
            } else {
                containerParams.image_url = mediaUrl;
            }

            const containerRes = await axios.post(`${BASE_URL}/${targetIgUserId}/media`, null, {
                params: containerParams
            });
            const creationId = containerRes.data.id;

            // Wait for container ready
            const maxRetries = isVideo ? 40 : 20;
            await waitForContainer(creationId, accessToken, maxRetries);

            // Publish
            const publishRes = await axios.post(`${BASE_URL}/${targetIgUserId}/media_publish`, null, {
                params: {
                    creation_id: creationId,
                    access_token: accessToken
                }
            });

            return { id: publishRes.data.id };
        } catch (error: any) {
            handleFacebookError(error, 'Publish Instagram Story');
        }
    },

    /**
     * Lấy danh sách stories của IG account
     */
    getInstagramStories: async (pageId: string, accessToken: string) => {
        try {
            const igUserId = await getIgUserIdFromPage(pageId, accessToken, isLikelyIgUserId(pageId));
            if (!igUserId) {
                console.log(`[IG Stories] No Instagram Business Account linked to page ${pageId}`);
                return [];
            }

            const response = await axios.get(`${BASE_URL}/${igUserId}/stories`, {
                params: {
                    fields: 'id,media_type,media_url,thumbnail_url,timestamp,permalink',
                    access_token: accessToken
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            console.error(`[IG Stories] Failed to get stories for page ${pageId}:`, error.response?.data?.error?.message || error.message);
            return [];
        }
    }
};
