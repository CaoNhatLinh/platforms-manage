import axios from 'axios';
import { BASE_URL, handleFacebookError } from '../facebook/common';
import { INSTAGRAM_PATTERNS } from '../../../constants/api.constants';
import { RawPost } from '../postsAggregator.service';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const instagramService = {
    async fetchInstagramPosts(account: any): Promise<RawPost[]> {
        const igMedia = await instagramService.getInstagramMedia(account.providerId, account.accessToken, true);
        if (!igMedia || igMedia.length === 0) return [];


        console.log('🔍 [Instagram] Account avatar debug:', {
            accountId: account.id,
            accountName: account.name,
            providerId: account.providerId,
            avatarValue: account.avatar,
            avatarExists: !!account.avatar
        });

        return igMedia.map((m: any) => ({
            id: `ig_${m.id}`,
            userId: account.userId,
            content: m.caption || '',
            mediaUrl: m.media_url || m.thumbnail_url,
            mediaUrls: m.children?.data?.map((child: any) => child.media_url || child.thumbnail_url)
                || (m.media_url ? [m.media_url] : []),
            link: m.permalink,
            status: 'PUBLISHED',
            platform: 'instagram',
            socialAccountIds: [account.id],
            createdAt: new Date(m.timestamp),
            updatedAt: new Date(m.timestamp),
            isReel: m.media_type === 'VIDEO' || m.media_product_type === 'REELS',
            accountName: account.name,
            accountId: account.id,
            account: {
                id: account.id,
                name: account.name,
                avatarUrl: account.avatar || `https://graph.facebook.com/${account.providerId}/picture?type=square`,
                providerId: account.providerId
            },
            like_count: m.like_count || 0,
            comments_count: m.comments_count || 0,
            thumbnailUrl: m.thumbnail_url
        }));
    },
    waitForContainer: async (containerId: string, accessToken: string, maxRetries = 40, interval = 3000) => {
        for (let i = 0; i < maxRetries; i++) {
            try {
                const res = await axios.get(`${BASE_URL}/${containerId}`, {
                    params: {
                        fields: 'status_code,status',
                        access_token: accessToken
                    }
                });
                const status = res.data.status_code;
                if (status === 'FINISHED') {
                    return true;
                }
                if (status === 'ERROR') {
                    throw new Error(`Container creation failed with status: ${status}`);
                }
                await delay(interval);
            } catch (error) {
                console.error(`[IG Service] Error checking status:`, error);
                await delay(interval);
            }
        }
        throw new Error(`Container ${containerId} did not become ready in time.`);
    },

    getInstagramMedia: async (pageId: string, accessToken: string, skipPageLookup = false) => {
        try {
            let igUserId = pageId;
            if (!skipPageLookup) {

                const pageRes = await axios.get(`${BASE_URL}/${pageId}`, {
                    params: {
                        fields: "instagram_business_account",
                        access_token: accessToken
                    }
                });
                igUserId = pageRes.data.instagram_business_account?.id;
                if (!igUserId) {
                    console.log(`[IG Service] No Instagram Business Account linked to page ${pageId}`);
                    return [];
                }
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
            console.error(`[IG Service] Failed to get media for ${pageId}:`, errorMsg);
            return [];
        }
    },

    getInstagramPost: async (mediaId: string, accessToken: string) => {
        try {
            const fields = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_url,thumbnail_url,media_type}";
            const response = await axios.get(`${BASE_URL}/${mediaId}`, {
                params: { access_token: accessToken, fields }
            });
            return response.data;
        } catch (error: any) {
            console.error(`[IG Service] Failed to get post ${mediaId}:`, error.message);
            throw error;
        }
    },

    publishToInstagram: async (
        pageId: string,
        imageUrl: string | undefined,
        videoUrl: string | undefined,
        mediaType: 'IMAGE' | 'REELS' | 'VIDEO' | 'STORIES',
        caption: string,
        accessToken: string,
        skipPageLookup = false
    ) => {
        try {
            let igUserId = pageId;



            const isLikelyIgUserId = INSTAGRAM_PATTERNS.isLikelyIgUserId(pageId);

            if (!skipPageLookup && !isLikelyIgUserId) {

                const pageRes = await axios.get(`${BASE_URL}/${pageId}`, {
                    params: {
                        fields: "instagram_business_account",
                        access_token: accessToken
                    }
                });
                igUserId = pageRes.data.instagram_business_account?.id;
                if (!igUserId) {
                    throw new Error("No Instagram Business Account linked to this page");
                }
            }

            const containerParams: any = {
                access_token: accessToken,
                caption: caption
            };
            if (mediaType === "REELS" && videoUrl) {
                containerParams.media_type = "REELS";
                containerParams.video_url = videoUrl;
            } else {
                containerParams.image_url = imageUrl;
            }

            const containerRes = await axios.post(`${BASE_URL}/${igUserId}/media`, null, {
                params: containerParams
            });
            const creationId = containerRes.data.id;

            const isVideo = mediaType === 'REELS' || (videoUrl && !imageUrl);
            const maxRetries = isVideo ? 40 : 20;

            await instagramService.waitForContainer(creationId, accessToken, maxRetries);

            try {
                const publishRes = await axios.post(`${BASE_URL}/${igUserId}/media_publish`, null, {
                    params: {
                        creation_id: creationId,
                        access_token: accessToken
                    }
                });
                return { id: publishRes.data.id };
            } catch (publishError: any) {
                console.error(`[IG Service] Publish failed:`, publishError.response?.data || publishError.message);
                throw publishError;
            }
        } catch (error: any) {
            console.error(`[IG Service] Error:`, error.response?.data || error.message);
            handleFacebookError(error, 'Publish to Instagram');
        }
    },

    publishInstagramCarousel: async (pageId: string, mediaItems: any[], caption: string, accessToken: string) => {


        return null;
    },

    publishInstagramPost: async (pageId: string, message: string, mediaUrls: string[], accessToken: string) => {
        try {
            if (!mediaUrls || mediaUrls.length === 0) {
                throw new Error("Instagram requires at least one media item.");
            }

            const getMediaType = (url: string) => {
                const isVideo = url.match(/\.(mp4|mov|avi|mkv|webm)$/i) || url.includes('/video/') || url.includes('resource_type=video');
                return isVideo ? 'VIDEO' : 'IMAGE';
            };


            const isLikelyIgUserId = INSTAGRAM_PATTERNS.isLikelyIgUserId(pageId);

            if (mediaUrls.length === 1) {
                const url = mediaUrls[0];
                const type = getMediaType(url);
                if (type === 'VIDEO') {
                    return await instagramService.publishToInstagram(pageId, undefined, url, 'REELS', message, accessToken, isLikelyIgUserId);
                } else {
                    return await instagramService.publishToInstagram(pageId, url, undefined, 'IMAGE', message, accessToken, isLikelyIgUserId);
                }
            } else {

                let igUserId = pageId;

                if (!isLikelyIgUserId) {

                    const pageRes = await axios.get(`${BASE_URL}/${pageId}`, {
                        params: { fields: "instagram_business_account", access_token: accessToken }
                    });
                    igUserId = pageRes.data.instagram_business_account?.id;
                    if (!igUserId) {
                        throw new Error("No Instagram Business Account linked");
                    }
                }

                const itemPromises = mediaUrls.map(async (url) => {
                    const type = getMediaType(url);
                    const params: any = {
                        access_token: accessToken,
                        is_carousel_item: true
                    };
                    if (type === 'VIDEO') {
                        params.media_type = 'VIDEO';
                        params.video_url = url;
                    } else {
                        params.image_url = url;
                    }

                    const res = await axios.post(`${BASE_URL}/${igUserId}/media`, null, { params });
                    const itemId = res.data.id;
                    const maxRetries = type === 'VIDEO' ? 40 : 20;
                    await instagramService.waitForContainer(itemId, accessToken, maxRetries);
                    return itemId;
                });

                const itemIds = await Promise.all(itemPromises);

                const carouselRes = await axios.post(`${BASE_URL}/${igUserId}/media`, null, {
                    params: {
                        access_token: accessToken,
                        media_type: 'CAROUSEL',
                        caption: message,
                        children: itemIds.join(',')
                    }
                });
                const creationId = carouselRes.data.id;
                await instagramService.waitForContainer(creationId, accessToken);

                const publishRes = await axios.post(`${BASE_URL}/${igUserId}/media_publish`, null, {
                    params: {
                        creation_id: creationId,
                        access_token: accessToken
                    }
                });
                return { id: publishRes.data.id };
            }
        } catch (error: any) {
            handleFacebookError(error, 'Publish Instagram Post');
        }
    },




    publishInstagramStory: async (igUserId: string, mediaUrl: string, accessToken: string, skipPageLookup = false) => {
        try {
            let targetIgUserId = igUserId;


            if (!skipPageLookup) {
                const pageRes = await axios.get(`${BASE_URL}/${igUserId}`, {
                    params: {
                        fields: "instagram_business_account",
                        access_token: accessToken
                    }
                });
                targetIgUserId = pageRes.data.instagram_business_account?.id;
                if (!targetIgUserId) {
                    throw new Error("No Instagram Business Account linked to this page");
                }
            }


            const isVideo = mediaUrl.match(/\.(mp4|mov|avi|mkv|webm)$/i) ||
                mediaUrl.includes('/video/') ||
                mediaUrl.includes('resource_type=video');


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


            const maxRetries = isVideo ? 40 : 20;
            await instagramService.waitForContainer(creationId, accessToken, maxRetries);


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



    getInstagramStories: async (pageId: string, accessToken: string) => {
        try {
            let igUserId = pageId;


            const isLikelyIgUserId = INSTAGRAM_PATTERNS.isLikelyIgUserId(pageId);

            if (!isLikelyIgUserId) {

                const pageRes = await axios.get(`${BASE_URL}/${pageId}`, {
                    params: {
                        fields: 'instagram_business_account',
                        access_token: accessToken
                    }
                });
                igUserId = pageRes.data.instagram_business_account?.id;
                if (!igUserId) {
                    console.log(`[IG Service] No Instagram Business Account linked to page ${pageId}`);
                    return [];
                }
            }


            const response = await axios.get(`${BASE_URL}/${igUserId}/stories`, {
                params: {
                    fields: 'id,media_type,media_url,thumbnail_url,timestamp,permalink',
                    access_token: accessToken
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            console.error(`[IG Service] Failed to get stories for page ${pageId}:`, error.response?.data?.error?.message || error.message);
            return [];
        }
    },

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
            console.error(`[IG Service] Failed to get insights for media ${mediaId}:`, errorMsg);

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
                insights = await instagramService.getMediaInsights(storyId, accessToken, 'STORY');
            } catch (e) {
                // Insights không có sẵn - story đã quá 24h
                console.log(`[IG Service] Story insights not available for ${storyId}`);
            }

            return {
                ...storyData.data,
                insights
            };
        } catch (error: any) {
            console.error(`[IG Service] Failed to get story ${storyId}:`, error.message);
            throw error;
        }
    }
};