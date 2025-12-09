import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';

export const facebookReelsService = {
    /**
     * Initialize reel upload session
     */
    initializeUpload: async (pageId: string, accessToken: string) => {
        try {
            const response = await axios.post(`${BASE_URL}/${pageId}/video_reels`, null, {
                params: {
                    upload_phase: 'start',
                    access_token: accessToken
                }
            });
            return response.data;
        } catch (error: any) {
            console.error('[FB Reels] Error initializing reel upload:', error.response?.data || error.message);
            throw new Error('Failed to initialize reel upload');
        }
    },

    /**
     * Upload video buffer to Facebook
     */
    uploadVideo: async (uploadUrl: string, fileBuffer: Buffer, accessToken: string) => {
        try {
            const response = await axios.post(uploadUrl, fileBuffer, {
                headers: {
                    'Authorization': `OAuth ${accessToken}`,
                    'offset': 0,
                    'file_size': fileBuffer.length,
                    'Content-Type': 'application/octet-stream'
                }
            });
            return response.data;
        } catch (error: any) {
            console.error('[FB Reels] Error uploading reel video:', error.response?.data || error.message);
            throw new Error('Failed to upload reel video');
        }
    },

    /**
     * Finish upload and publish reel
     */
    publishReel: async (pageId: string, videoId: string, description: string, accessToken: string, scheduledPublishTime?: number, title?: string) => {
        try {
            const params: any = {
                upload_phase: 'finish',
                video_id: videoId,
                video_state: scheduledPublishTime ? 'SCHEDULED' : 'PUBLISHED',
                description: title || description,
                access_token: accessToken
            };

            if (scheduledPublishTime) {
                params.scheduled_publish_time = scheduledPublishTime;
            }

            const response = await axios.post(`${BASE_URL}/${pageId}/video_reels`, null, {
                params: params
            });
            return response.data;
        } catch (error: any) {
            console.error('[FB Reels] Error publishing reel:', error.response?.data || error.message);
            throw new Error('Failed to publish reel');
        }
    },

    /**
     * All-in-one: Publish reel từ video URL
     * Kết hợp init -> upload -> publish trong 1 hàm
     */
    publishFromUrl: async (pageId: string, videoUrl: string, caption: string, accessToken: string, scheduledPublishTime?: number, title?: string) => {
        try {
            // Step 1: Initialize upload session
            const initRes = await axios.post(`${BASE_URL}/${pageId}/video_reels`, null, {
                params: {
                    upload_phase: 'start',
                    access_token: accessToken
                }
            });
            const { video_id, upload_url } = initRes.data;

            // Step 2: Stream video từ URL lên Facebook
            const videoStream = await axios.get(videoUrl, { responseType: 'stream' });
            await axios.post(upload_url, videoStream.data, {
                headers: {
                    'Authorization': `OAuth ${accessToken}`,
                    'file_url': videoUrl
                }
            });

            // Step 3: Finish và publish
            const publishParams: any = {
                access_token: accessToken,
                video_id: video_id,
                upload_phase: 'finish',
                video_state: 'PUBLISHED',
                description: caption,
            };
            if (scheduledPublishTime) {
                publishParams.video_state = 'SCHEDULED';
                publishParams.scheduled_publish_time = scheduledPublishTime;
            }
            if (title) publishParams.title = title;

            const publishRes = await axios.post(`${BASE_URL}/${pageId}/video_reels`, null, { params: publishParams });
            return publishRes.data;

        } catch (error: any) {
            handleFacebookError(error, 'Publish Facebook Reel');
        }
    }
};

// Backward compatibility - export cũ
export const reelsService = facebookReelsService;
