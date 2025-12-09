/**
 * Facebook Media Service
 * Upload photos và videos
 * NOTE: Reel functions đã được move sang reels.service.ts
 */

import axios from 'axios';
import FormData from 'form-data';
import { BASE_URL, handleFacebookError } from './common';

export const facebookMediaService = {
    /**
     * Upload photo to Page
     */
    uploadPhoto: async (pageId: string, file: Express.Multer.File | undefined, url: string | undefined, caption: string | undefined, accessToken: string) => {
        try {
            const formData = new FormData();
            formData.append('access_token', accessToken);
            if (caption) formData.append('caption', caption);

            if (file) {
                formData.append('source', file.buffer, { filename: file.originalname });
            } else if (url) {
                formData.append('url', url);
            } else {
                throw new Error('Either file or url must be provided');
            }

            const response = await axios.post(`${BASE_URL}/${pageId}/photos`, formData, {
                headers: { ...formData.getHeaders() }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Upload Photo');
        }
    },

    /**
     * Upload unpublished photo (for use in posts/stories)
     */
    uploadUnpublishedPhoto: async (pageId: string, file: Express.Multer.File | undefined, url: string | undefined, accessToken: string) => {
        try {
            const formData = new FormData();
            formData.append('access_token', accessToken);
            formData.append('published', 'false');

            if (file) {
                formData.append('source', file.buffer, { filename: file.originalname });
            } else if (url) {
                formData.append('url', url);
            } else {
                throw new Error('Either file or url must be provided');
            }

            const response = await axios.post(`${BASE_URL}/${pageId}/photos`, formData, {
                headers: { ...formData.getHeaders() }
            });
            return response.data.id;
        } catch (error: any) {
            console.error('Upload Unpublished Photo Error:', error.message);
            return null;
        }
    },

    /**
     * Initialize resumable video upload
     */
    initVideoUpload: async (pageId: string, fileName: string, fileSize: number, title: string | undefined, description: string | undefined, accessToken: string) => {
        try {
            const params: any = {
                upload_phase: 'start',
                file_size: fileSize,
                access_token: accessToken
            };
            if (title) params.title = title;
            if (description) params.description = description;

            const response = await axios.post(`${BASE_URL}/${pageId}/videos`, null, { params });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Init Video Upload');
        }
    },

    /**
     * Upload video chunk
     */
    uploadVideoChunk: async (pageId: string, uploadSessionId: string, chunk: Express.Multer.File, accessToken: string) => {
        try {
            const formData = new FormData();
            formData.append('access_token', accessToken);
            formData.append('upload_phase', 'transfer');
            formData.append('start_offset', '0');
            formData.append('upload_session_id', uploadSessionId);
            formData.append('video_file_chunk', chunk.buffer, { filename: 'chunk' });

            const response = await axios.post(`${BASE_URL}/${pageId}/videos`, formData, {
                headers: { ...formData.getHeaders() }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Upload Video Chunk');
        }
    },

    /**
     * Finish video upload
     */
    finishVideoUpload: async (pageId: string, uploadSessionId: string, accessToken: string) => {
        try {
            const response = await axios.post(`${BASE_URL}/${pageId}/videos`, null, {
                params: {
                    access_token: accessToken,
                    upload_phase: 'finish',
                    upload_session_id: uploadSessionId
                }
            });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Finish Video Upload');
        }
    },

    /**
     * Publish video from URL
     */
    publishVideoFromUrl: async (pageId: string, videoUrl: string, description: string, accessToken: string, scheduledPublishTime?: number) => {
        try {
            const params: any = {
                file_url: videoUrl,
                description: description,
                access_token: accessToken
            };
            if (scheduledPublishTime) {
                params.published = false;
                params.scheduled_publish_time = scheduledPublishTime;
            }

            const response = await axios.post(`${BASE_URL}/${pageId}/videos`, null, { params });
            return response.data;
        } catch (error: any) {
            handleFacebookError(error, 'Publish Video URL');
        }
    }
};