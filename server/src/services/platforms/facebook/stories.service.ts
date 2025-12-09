/**
 * Facebook Stories Service
 * Chứa tất cả hàm liên quan đến Facebook Stories
 */

import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';

export const facebookStoriesService = {
    /**
     * Publish photo story lên Facebook Page
     * @param pageId - ID của Page
     * @param url - URL của ảnh
     * @param accessToken - Access token
     */
    publishPhotoStory: async (pageId: string, url: string, accessToken: string) => {
        try {
            // Step 1: Upload ảnh dưới dạng unpublished
            const uploadResponse = await axios.post(`${BASE_URL}/${pageId}/photos`, null, {
                params: {
                    url: url,
                    published: false,
                    access_token: accessToken
                }
            });
            const photoId = uploadResponse.data.id;

            // Step 2: Publish story với photo_id
            const storyResponse = await axios.post(`${BASE_URL}/${pageId}/photo_stories`, {
                photo_id: photoId,
                access_token: accessToken
            });
            return storyResponse.data;
        } catch (error: any) {
            handleFacebookError(error, 'Publish Photo Story');
        }
    },

    /**
     * Publish video story lên Facebook Page
     * @param pageId - ID của Page
     * @param videoUrl - URL của video
     * @param accessToken - Access token
     */
    publishVideoStory: async (pageId: string, videoUrl: string, accessToken: string) => {
        try {
            // Step 1: Initialize video story upload session
            const initRes = await axios.post(`${BASE_URL}/${pageId}/video_stories`, null, {
                params: {
                    upload_phase: 'start',
                    access_token: accessToken
                }
            });
            const { video_id, upload_url } = initRes.data;

            if (!video_id || !upload_url) {
                throw new Error('Failed to initialize video story upload session');
            }

            // Step 2: Download video và upload lên Facebook
            const videoStream = await axios.get(videoUrl, {
                responseType: 'arraybuffer',
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            });

            await axios.post(upload_url, videoStream.data, {
                headers: {
                    'Authorization': `OAuth ${accessToken}`,
                    'offset': '0',
                    'file_size': String(videoStream.data.length),
                    'Content-Type': 'application/octet-stream'
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            });

            // Step 3: Finish upload và publish
            const publishRes = await axios.post(`${BASE_URL}/${pageId}/video_stories`, null, {
                params: {
                    video_id: video_id,
                    upload_phase: 'finish',
                    access_token: accessToken
                }
            });

            return publishRes.data;
        } catch (error: any) {
            handleFacebookError(error, 'Publish Video Story');
        }
    },

    /**
     * Lấy danh sách stories của Page
     * @param pageId - ID của Page
     * @param accessToken - Access token
     */
    getPageStories: async (pageId: string, accessToken: string) => {
        try {
            const response = await axios.get(`${BASE_URL}/${pageId}/stories`, {
                params: {
                    fields: 'post_id,status,creation_time,media_type,media_id,url,source',
                    access_token: accessToken,
                    limit: 50
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            console.error(`[FB Stories] Failed to get stories for page ${pageId}:`, error.response?.data?.error?.message || error.message);
            return [];
        }
    }
};
