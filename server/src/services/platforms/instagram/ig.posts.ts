/**
 * Instagram Posts Service
 * Chứa các hàm liên quan đến Instagram Posts (publish, get)
 */

import axios from 'axios';
import { BASE_URL, waitForContainer, getIgUserIdFromPage, isLikelyIgUserId } from './ig.common';
import { instagramMediaService } from './ig.media';
import { handleFacebookError } from '../facebook/common';
import { RawPost } from '../postsAggregator.service';

export const instagramPostsService = {
    /**
     * Fetch và map Instagram posts từ account
     */
    fetchInstagramPosts: async (account: any): Promise<RawPost[]> => {
        const igMedia = await instagramMediaService.getInstagramMedia(account.providerId, account.accessToken, true);
        if (!igMedia || igMedia.length === 0) return [];

        console.log('[IG Posts] Account avatar debug:', {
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

    /**
     * Lấy single Instagram post
     */
    getInstagramPost: async (mediaId: string, accessToken: string) => {
        try {
            const fields = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count,children{media_url,thumbnail_url,media_type}";
            const response = await axios.get(`${BASE_URL}/${mediaId}`, {
                params: { access_token: accessToken, fields }
            });
            return response.data;
        } catch (error: any) {
            console.error(`[IG Posts] Failed to get post ${mediaId}:`, error.message);
            throw error;
        }
    },

    /**
     * Publish single media (image or reel) to Instagram
     */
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
            const igUserId = await getIgUserIdFromPage(pageId, accessToken, skipPageLookup || isLikelyIgUserId(pageId));
            if (!igUserId) {
                throw new Error("No Instagram Business Account linked to this page");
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

            await waitForContainer(creationId, accessToken, maxRetries);

            try {
                const publishRes = await axios.post(`${BASE_URL}/${igUserId}/media_publish`, null, {
                    params: {
                        creation_id: creationId,
                        access_token: accessToken
                    }
                });
                return { id: publishRes.data.id };
            } catch (publishError: any) {
                console.error(`[IG Posts] Publish failed:`, publishError.response?.data || publishError.message);
                throw publishError;
            }
        } catch (error: any) {
            console.error(`[IG Posts] Error:`, error.response?.data || error.message);
            handleFacebookError(error, 'Publish to Instagram');
        }
    },

    /**
     * Publish carousel (stub - chưa implement)
     */
    publishInstagramCarousel: async (pageId: string, mediaItems: any[], caption: string, accessToken: string) => {
        // TODO: Implement carousel
        return null;
    },

    /**
     * Unified publish function cho Instagram posts
     */
    publishInstagramPost: async (pageId: string, message: string, mediaUrls: string[], accessToken: string) => {
        try {
            if (!mediaUrls || mediaUrls.length === 0) {
                throw new Error("Instagram requires at least one media item.");
            }

            const getMediaType = (url: string) => {
                const isVideo = url.match(/\.(mp4|mov|avi|mkv|webm)$/i) || url.includes('/video/') || url.includes('resource_type=video');
                return isVideo ? 'VIDEO' : 'IMAGE';
            };

            const skipPageLookup = isLikelyIgUserId(pageId);

            // Single media
            if (mediaUrls.length === 1) {
                const url = mediaUrls[0];
                const type = getMediaType(url);
                if (type === 'VIDEO') {
                    return await instagramPostsService.publishToInstagram(pageId, undefined, url, 'REELS', message, accessToken, skipPageLookup);
                } else {
                    return await instagramPostsService.publishToInstagram(pageId, url, undefined, 'IMAGE', message, accessToken, skipPageLookup);
                }
            }

            // Carousel (multiple media)
            const igUserId = await getIgUserIdFromPage(pageId, accessToken, skipPageLookup);
            if (!igUserId) {
                throw new Error("No Instagram Business Account linked");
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
                await waitForContainer(itemId, accessToken, maxRetries);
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
            await waitForContainer(creationId, accessToken);

            const publishRes = await axios.post(`${BASE_URL}/${igUserId}/media_publish`, null, {
                params: {
                    creation_id: creationId,
                    access_token: accessToken
                }
            });
            return { id: publishRes.data.id };

        } catch (error: any) {
            handleFacebookError(error, 'Publish Instagram Post');
        }
    }
};
