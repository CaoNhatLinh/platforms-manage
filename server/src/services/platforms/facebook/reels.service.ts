import axios from 'axios';
import { BASE_URL } from './common';
export const reelsService = {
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
            console.error('Error initializing reel upload:', error.response?.data || error.message);
            throw new Error('Failed to initialize reel upload');
        }
    },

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
            console.error('Error uploading reel video:', error.response?.data || error.message);
            throw new Error('Failed to upload reel video');
        }
    },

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
            console.error('Error publishing reel:', error.response?.data || error.message);
            throw new Error('Failed to publish reel');
        }
    }
};
