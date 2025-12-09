import axios from 'axios';
import FormData from 'form-data';
import { BASE_URL, handleFacebookError } from './common';

export const facebookMediaService = {
    publishPhotoStory: async (pageId: string, url: string, accessToken: string) => {
        try {
            const uploadResponse = await axios.post(`${BASE_URL}/${pageId}/photos`, null, {
                params: {
                    url: url,
                    published: false,
                    access_token: accessToken
                }
            });
            const photoId = uploadResponse.data.id;

            const storyResponse = await axios.post(`${BASE_URL}/${pageId}/photo_stories`, {
                photo_id: photoId,
                access_token: accessToken
            });
            return storyResponse.data;
        } catch (error: any) {
            handleFacebookError(error, 'Publish Photo Story');
        }
    },

    publishVideoStory: async (pageId: string, videoUrl: string, accessToken: string) => {
        try {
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
    },

    publishFacebookReel: async (pageId: string, videoUrl: string, caption: string, accessToken: string, scheduledPublishTime?: number, title?: string) => {
        try {
            const initRes = await axios.post(`${BASE_URL}/${pageId}/video_reels`, null, {
                params: {
                    upload_phase: 'start',
                    access_token: accessToken
                }
            });
            const { video_id, upload_url } = initRes.data;

            const videoStream = await axios.get(videoUrl, { responseType: 'stream' });
            await axios.post(upload_url, videoStream.data, {
                headers: {
                    'Authorization': `OAuth ${accessToken}`,
                    'file_url': videoUrl
                }
            });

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
    },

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
            console.error(`[FB Media] Failed to get stories for page ${pageId}:`, error.response?.data?.error?.message || error.message);
            return [];
        }
    }
};