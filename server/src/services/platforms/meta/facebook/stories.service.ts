/**
 * Facebook Stories Service
 * Contains all functions related to Facebook Stories
 */

import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';
import { facebookMediaService } from './media.service';

export const facebookStoriesService = {
    /**
     * Publish photo story to Facebook Page
     * @param pageId - Page ID
     * @param url - Photo URL
     * @param accessToken - Access token
     */
    publishPhotoStory: async (pageId: string, url: string, accessToken: string) => {
        try {
            // Step 1: Upload photo as unpublished
            const uploadResponse = await axios.post(`${BASE_URL}/${pageId}/photos`, null, {
                params: {
                    url: url,
                    published: false,
                    access_token: accessToken
                }
            });
            const photoId = uploadResponse.data.id;

            // Step 2: Publish story with photo_id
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
     * Publish video story to Facebook Page
     * @param pageId - Page ID
     * @param videoUrl - Video URL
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

            // Step 2: Download video and upload to Facebook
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

            // Step 3: Finish upload and publish
            const publishRes = await axios.post(`${BASE_URL}/${pageId}/video_stories`, null, {
                params: {
                    video_id: video_id,
                    upload_phase: 'finish',
                    access_token: accessToken,
                    published: true
                }
            });


            // Step 4: Poll for status
            let attempts = 0;
            // Wait up to 3 minutes (60 attempts * 3 seconds)
            const maxAttempts = 60;

            while (attempts < maxAttempts) {
                try {
                    await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3s
                    const statusRes = await axios.get(`${BASE_URL}/${video_id}`, {
                        params: {
                            fields: 'status',
                            access_token: accessToken
                        }
                    });
                    const status = statusRes.data.status;
                    if (status && status.video_status === 'ready') {
                        return { ...publishRes.data, success: true, message: 'Video story published successfully' };
                    }
                    if (status && status.video_status === 'error') {
                        // Fatal error: Stop polling and throw immediately
                        const errorMessage = status.processing_phase?.errors?.[0]?.message || JSON.stringify(status);
                        throw new Error(`Video processing failed: ${errorMessage}`);
                    }
                    // Continue polling if 'processing'
                } catch (e: any) {
                    // If it's a fatal processing error, re-throw to exit the function
                    if (e.message && e.message.startsWith('Video processing failed')) {
                        throw e;
                    }
                    // For network glitches/timeouts, log and retry
                    console.warn('Error polling video status (retrying):', e.message);
                }
                attempts++;
            }

            // If still processing after 3 minutes, we have to return to avoid connection timeout
            return { ...publishRes.data, message: 'Video is still processing after 3 minutes. It should appear shortly.' };
        } catch (error: any) {
            handleFacebookError(error, 'Publish Video Story');
        }
    },

    /**
     * Get list of stories from Page
     * @param pageId - Page ID
     * @param accessToken - Access token
     * @param options - Optional filters: status (PUBLISHED/ARCHIVED), since, until
     */
    getPageStories: async (
        pageId: string,
        accessToken: string,
        options?: {
            status?: 'PUBLISHED' | 'ARCHIVED' | 'ALL';
            since?: number;
            until?: number;
            limit?: number;
        }
    ) => {
        try {
            const params: Record<string, any> = {
                fields: [
                    'post_id',
                    'status',
                    'creation_time',
                    'media_type',
                    'media_id',
                    'url',
                    'source',
                    'story_insights.metric(page_story_impressions_by_story_id,pages_fb_story_sticker_interactions,pages_fb_story_replies,pages_fb_story_thread_lightweight_reactions,pages_fb_story_shares,page_story_impressions_by_story_id_unique,story_interaction,story_media_view)'
                ].join(','),
                access_token: accessToken,
                limit: options?.limit || 50
            };

            if (options?.since) {
                params.since = options.since;
            }
            if (options?.until) {
                params.until = options.until;
            }

            const url = `${BASE_URL}/${pageId}/stories`;

            const response = await axios.get(url, { params });
            if (response.data.data?.length > 0) {
                const statuses = response.data.data.map((s: any) => s.status);
            }

            let stories = response.data.data || [];

            if (options?.status && options.status !== 'ALL') {
                const beforeFilter = stories.length;
                stories = stories.filter((s: any) => s.status === options.status);
            }

            // Fetch media source từ media_id nếu thiếu source
            for (const story of stories) {
                if (story.media_id && !story.source) {
                    try {
                        const mediaType = story.media_type === 'video' ? 'video' : 'photo';
                        const mediaData = await facebookMediaService.getMediaByMediaId(
                            mediaType,
                            story.media_id,
                            accessToken
                        );
                        if (mediaData) {
                            story.source = mediaType === 'video'
                                ? mediaData.source
                                : mediaData.images?.[0]?.source || mediaData.link;
                            story.thumbnail_url = mediaType === 'video'
                                ? mediaData.picture
                                : mediaData.images?.[0]?.source;
                        }
                    } catch (err: any) {
                        console.warn(`[FB Stories] Failed to fetch media for ${story.media_id}:`, err.message);
                    }
                }
            }

            return stories;
        } catch (error: any) {
            console.error(`[FB Stories] Failed to get stories for page ${pageId}:`, error.response?.data?.error?.message || error.message);
            return [];
        }
    }
};
