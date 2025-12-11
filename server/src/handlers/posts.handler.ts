/**
 * Posts Handler (Clean Architecture)
 * Orchestrates fetching posts from different platforms and mapping them to DTOs.
 */

import { metaService } from '../services/platforms/meta';
import { googleService } from '../services/platforms/google/google.service';
import { postMapper } from '../mappers/post.mapper';
import { postsRepository } from '../repositories/posts.repository';
import { PostDTO } from '../types/dtos';
import { SocialAccount } from '../types';
import { buildMediaFromUrls, buildMediaFromFacebookPost, determineMediaType, isVideoUrl } from '../utils/mediaUtils';

export interface AggregatedPostsOptions {
    userId: string;
    accountIds?: string[];
    startDate?: Date;
    endDate?: Date;
    platforms?: ('facebook' | 'instagram' | 'google')[];
    status?: ('published' | 'scheduled' | 'draft' | 'failed')[];
    limit?: number;
    page?: number;
}

export class PostsHandler {

    /**
     * Parse post ID to determine platform and extract real ID
     */
    parsePostId(postId: string): { platform: string; realId: string; isStory?: boolean } {
        if (postId.startsWith('fb_story_')) return { platform: 'facebook', realId: postId.replace('fb_story_', ''), isStory: true };
        if (postId.startsWith('ig_story_')) return { platform: 'instagram', realId: postId.replace('ig_story_', ''), isStory: true };
        if (postId.startsWith('fb_')) return { platform: 'facebook', realId: postId.replace('fb_', '') };
        if (postId.startsWith('ig_')) return { platform: 'instagram', realId: postId.replace('ig_', '') };
        if (postId.startsWith('google_')) return { platform: 'google', realId: postId.replace('google_', '') };
        if (postId.startsWith('scheduled_')) return { platform: 'scheduled', realId: postId.replace('scheduled_', '') };
        throw new Error(`Unknown post ID format: ${postId}`);
    }

    async getPost(postId: string, accounts: SocialAccount[]): Promise<PostDTO | null> {
        const { platform, realId } = this.parsePostId(postId);

        if (platform === 'scheduled') {
            const scheduledPost = await postsRepository.getPostById(realId);
            if (!scheduledPost) return null;

            // Sử dụng centralized helper functions
            const media = buildMediaFromUrls(scheduledPost.mediaUrls, scheduledPost.thumbnailUrl);

            return {
                id: postMapperKey(scheduledPost.id, 'scheduled'),
                content: scheduledPost.content,
                platform: scheduledPost.platform as any,
                status: scheduledPost.status as any,
                visibility: 'private',
                userId: scheduledPost.userId,
                accountId: scheduledPost.socialAccountIds?.[0] || '',
                accountName: 'Unknown',
                createdAt: scheduledPost.createdAt || new Date(),
                updatedAt: scheduledPost.updatedAt || new Date(),
                scheduledTime: scheduledPost.scheduledTime,
                media: media.length > 0 ? media : undefined,
                mediaType: determineMediaType(media, { isReel: scheduledPost.isReel })
            } as PostDTO;
        }

        const account = accounts.find(acc => {
            if (platform === 'facebook' && acc.provider === 'facebook_page') return true;
            if (platform === 'instagram' && acc.provider === 'instagram_business') return true;
            if (platform === 'google' && acc.provider === 'google_business') return true;
            return false;
        });

        if (!account) {
            console.error(`No suitable account found for platform ${platform} to fetch post ${realId}`);
            return null;
        }

        try {
            let rawPost = null;
            if (platform === 'facebook') {
                rawPost = await metaService.facebook.getPost(realId, account.accessToken);
            } else if (platform === 'instagram') {
                rawPost = await metaService.instagram.getInstagramPost(realId, account.accessToken);
            } else if (platform === 'google') {
                rawPost = await googleService.getPost(realId, account.accessToken);
            }

            if (rawPost) {
                const enrichedPost = {
                    ...rawPost,
                    platform,
                    accountId: account.id,
                    accountName: account.name,
                    account: {
                        id: account.id,
                        name: account.name,
                        avatarUrl: account.avatar,
                        providerId: account.providerId
                    },
                    userId: account.userId || '',
                    socialAccountIds: [account.id]
                };
                return postMapper.toDTO(enrichedPost);
            }
        } catch (error) {
            console.error(`Error fetching post ${postId}:`, error);
        }

        return null;
    }

    /**
     * Get aggregated posts from all connected platforms
     */
    async getAggregatedPosts(accounts: SocialAccount[], options: AggregatedPostsOptions): Promise<PostDTO[]> {
        const { userId, accountIds, platforms, status, startDate, endDate } = options;
        const results: PostDTO[] = [];

        // 1. Filter accounts based on options
        let targetAccounts = accounts;
        if (accountIds && accountIds.length > 0) {
            targetAccounts = targetAccounts.filter(acc => accountIds.includes(acc.id as string));
        }
        if (platforms && platforms.length > 0) {
            targetAccounts = targetAccounts.filter(acc => {
                const plat = this.getPlatformFromProvider(acc.provider);
                return platforms.includes(plat as any);
            });
        }

        // 2. Fetch from Platforms (Parallel)
        const promises = targetAccounts.map(async (account) => {
            try {
                const rawPosts = await this.fetchPlatformPosts(account);
                const platform = this.getPlatformFromProvider(account.provider);
                return rawPosts.map(post => {
                    const enrichedPost = {
                        ...post,
                        platform,
                        accountId: account.id,
                        accountName: account.name,
                        account: {
                            id: account.id,
                            name: account.name,
                            avatarUrl: account.avatar,
                            providerId: account.providerId
                        },
                        userId: account.userId || '',
                        socialAccountIds: [account.id]
                    };
                    return postMapper.toDTO(enrichedPost);
                });
            } catch (error) {
                console.error(`Failed to fetch posts for account ${account.name}:`, error);
                return [];
            }
        });

        const platformPostsResults = await Promise.all(promises);
        results.push(...platformPostsResults.flat());

        // 3. Fetch Scheduled/Failed Posts from DB
        const shouldFetchDB = !status || status.includes('scheduled') || status.includes('failed');
        if (shouldFetchDB) {
            try {
                const dbPosts = await postsRepository.getScheduledPosts(userId);
                // Filter DB posts manually strictly
                const filteredDBPosts = dbPosts.filter(p => {
                    if (startDate && new Date(p.scheduledTime || p.createdAt || 0) < startDate) return false;
                    if (endDate && new Date(p.scheduledTime || p.createdAt || 0) > endDate) return false;
                    if (platforms && !platforms.includes(p.platform as any)) return false;
                    if (status && !status.includes(p.status as any)) return false;
                    if (accountIds && !p.socialAccountIds?.some((id: string) => accountIds.includes(id))) return false;
                    return true;
                });

                // Map DB posts to PostDTO (Simple mapping)
                const mappedDBPosts = filteredDBPosts.map(p => {
                    const acc = accounts.find(a => a.id === p.socialAccountIds?.[0]);
                    return {
                        id: `scheduled_${p.id}`,
                        userId: p.userId,
                        content: p.content,
                        platform: p.platform as any,
                        accountId: acc?.id || '',
                        accountName: acc?.name || 'Unknown',
                        account: acc ? { id: acc.id, name: acc.name, avatarUrl: acc.avatar, providerId: acc.providerId } : undefined,
                        status: p.status as any,
                        visibility: 'private',
                        mediaType: determineMediaType(buildMediaFromUrls(p.mediaUrls), { isReel: p.isReel }),
                        mediaUrls: p.mediaUrls,
                        thumbnailUrl: p.mediaUrls?.[0],
                        scheduledTime: p.scheduledTime,
                        createdAt: p.createdAt,
                        updatedAt: p.updatedAt
                    } as PostDTO;
                });
                results.push(...mappedDBPosts);
            } catch (err) {
                console.error('Error fetching DB posts:', err);
            }
        }

        // 4. Apply general status filter to results (for platform posts which are mostly 'published')
        let finalPosts = results;
        if (status && status.length > 0) {
            finalPosts = finalPosts.filter(p => status.includes(p.status));
        }

        // 5. Apply Date Filter (again for safety)
        if (startDate || endDate) {
            finalPosts = finalPosts.filter(p => {
                const date = new Date(p.scheduledTime || p.createdAt);
                if (startDate && date < startDate) return false;
                if (endDate && date > endDate) return false;
                return true;
            });
        }

        // 6. Sort by Date DESC
        finalPosts.sort((a, b) => {
            const dateA = new Date(a.scheduledTime || a.createdAt).getTime();
            const dateB = new Date(b.scheduledTime || b.createdAt).getTime();
            return dateB - dateA; // Newest first
        });

        // 7. Pagination (Memory Pagination for aggregated lists)
        if (options.page !== undefined && options.limit !== undefined) {
            const start = (options.page - 1) * options.limit;
            return finalPosts.slice(start, start + options.limit);
        }

        return finalPosts;
    }

    private getPlatformFromProvider(provider: string): string {
        if (provider === 'facebook_page') return 'facebook';
        if (provider === 'instagram_business') return 'instagram';
        if (provider === 'google_business') return 'google';
        return provider;
    }

    private async fetchPlatformPosts(account: SocialAccount): Promise<any[]> {
        const platform = this.getPlatformFromProvider(account.provider);
        if (platform === 'facebook') {
            return await metaService.facebook.getPosts(account.providerId, account.accessToken) || [];
        }
        if (platform === 'instagram') {
            // Use getInstagramMedia for raw data
            return await metaService.instagram.getInstagramMedia(account.providerId, account.accessToken, true);
        }
        if (platform === 'google') {
            return await googleService.getPosts(account.providerId, account.accessToken);
        }
        return [];
    }

    /**
     * Get post with full details (engagement, comments, reactions breakdown)
     * Replaces singlePostFetcher functionality
     */
    async getPostWithDetails(postId: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        try {
            const { platform, realId, isStory } = this.parsePostId(postId);

            if (isStory) {
                return await this.fetchStoryDetails(postId, platform, realId, accounts, userId);
            }

            if (platform === 'facebook') {
                return await this.fetchFacebookPostDetails(realId, accounts, userId);
            }

            if (platform === 'instagram') {
                return await this.fetchInstagramPostDetails(realId, accounts, userId);
            }

            if (platform === 'google') {
                return await this.fetchGooglePostDetails(realId, accounts, userId);
            }

            // Check local DB
            if (platform === 'scheduled' || !['facebook', 'instagram', 'google'].includes(platform)) {
                const firebasePost = await postsRepository.getPostById(postId);
                if (firebasePost && firebasePost.userId === userId) {
                    return {
                        postData: {
                            id: firebasePost.id,
                            content: firebasePost.content,
                            message: firebasePost.content,
                            mediaUrl: firebasePost.mediaUrls?.[0],
                            mediaUrls: firebasePost.mediaUrls,
                            thumbnailUrl: firebasePost.mediaUrls?.[0],
                            permaLink: firebasePost.link,
                            platform: firebasePost.platform,
                            status: firebasePost.status,
                            createdAt: firebasePost.createdAt,
                            updatedAt: firebasePost.updatedAt,
                            scheduledTime: firebasePost.scheduledTime
                        },
                        found: true
                    };
                }
            }

            return { postData: null, found: false };
        } catch (error: any) {
            console.error(`[PostsHandler] getPostWithDetails error:`, error.message);
            return { postData: null, found: false };
        }
    }

    /**
     * Fetch Facebook post with full engagement details
     * Nếu post là video, sẽ lấy thêm embed_html để frontend có thể hiển thị player nhúng
     */
    private async fetchFacebookPostDetails(postId: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        const fbAccounts = accounts.filter(acc => acc.provider === 'facebook_page');
        if (fbAccounts.length === 0) return { postData: null, found: false };

        let targetAccount = fbAccounts.find(acc => postId.startsWith(`${acc.providerId}_`));
        let accountsToTry = targetAccount ? [targetAccount] : fbAccounts;

        let lastError: any = null;
        for (const account of accountsToTry) {
            try {
                const fbPost = await metaService.facebook.getPost(postId, account.accessToken);
                if (!fbPost) continue;

                // Sử dụng centralized helper
                const { media, sharedLink } = buildMediaFromFacebookPost(fbPost);
                const attachType = fbPost.attachments?.data?.[0]?.type?.toLowerCase() || '';
                const isVideoPost = fbPost.status_type === 'added_video' || attachType === 'video_inline' || attachType === 'video';
                const isLinkPost = attachType === 'share';

                const postData = {
                    id: `fb_${fbPost.id}`,
                    userId,
                    content: fbPost.message || fbPost.story || '',
                    media: media.length > 0 ? media : undefined,
                    mediaType: determineMediaType(media, { isReel: isVideoPost, hasSharedLink: !!sharedLink }),
                    permaLink: fbPost.permalink_url,
                    sharedLink, // Link mà user share (nếu có)
                    scheduledTime: fbPost.scheduled_publish_time ? new Date(fbPost.scheduled_publish_time * 1000) : undefined,
                    status: fbPost.is_published ? 'PUBLISHED' : 'SCHEDULED',
                    platform: 'facebook',
                    socialAccountIds: [account.id],
                    createdAt: new Date(fbPost.created_time),
                    updatedAt: fbPost.updated_time ? new Date(fbPost.updated_time) : new Date(fbPost.created_time),
                    account: {
                        id: account.id,
                        name: account.name,
                        avatar: account.avatar
                    },
                    engagement: {
                        totalReactions: fbPost.reactions?.summary?.total_count || 0,
                        totalLikes: fbPost.likes?.summary?.total_count || 0,
                        totalComments: fbPost.comments?.summary?.total_count || 0,
                        totalShares: fbPost.shares?.count || 0,
                        reactionsBreakdown: {
                            like: fbPost.reactions_like?.summary?.total_count || 0,
                            love: fbPost.reactions_love?.summary?.total_count || 0,
                            care: fbPost.reactions_care?.summary?.total_count || 0,
                            haha: fbPost.reactions_haha?.summary?.total_count || 0,
                            wow: fbPost.reactions_wow?.summary?.total_count || 0,
                            sad: fbPost.reactions_sad?.summary?.total_count || 0,
                            angry: fbPost.reactions_angry?.summary?.total_count || 0
                        }
                    },
                    comments: fbPost.comments?.data?.map((c: any) => ({
                        id: c.id,
                        message: c.message,
                        createdAt: c.created_time,
                        likeCount: c.like_count || 0,
                        from: c.from ? {
                            id: c.from.id,
                            name: c.from.name,
                            picture: c.from.picture?.data?.url
                        } : undefined
                    })) || [],
                    isHidden: fbPost.is_hidden || false,
                    author: fbPost.from ? {
                        id: fbPost.from.id,
                        name: fbPost.from.name,
                        picture: fbPost.from.picture?.data?.url
                    } : undefined,
                    insights: null as any  // Sẽ được populate từ API calls bên dưới
                };

                // Tính interactions từ engagement data (luôn có sẵn)
                const interactions = (fbPost.reactions?.summary?.total_count || 0) +
                    (fbPost.comments?.summary?.total_count || 0) +
                    (fbPost.shares?.count || 0);

                // Fetch post insights từ Edge endpoint (gọi riêng)
                try {
                    const postInsights = await metaService.facebook.getPostInsights(postId, account.accessToken);
                    if (postInsights) {
                        postData.insights = {
                            // Sử dụng field views từ getPostInsights (đã structured)
                            views: postInsights.views || 0,
                            interactions: interactions,
                            clicks: postInsights.post_clicks || 0
                        };
                    } else {
                        postData.insights = { views: 0, interactions, clicks: 0 };
                    }
                } catch (insightError: any) {
                    console.log(`[PostsHandler] Post insights not available for ${postId}`);
                    postData.insights = { views: 0, interactions, clicks: 0 };
                }

                // Nếu là video, lấy thêm video insights
                if (isVideoPost && fbPost.object_id) {
                    try {
                        const videoInsights = await metaService.facebook.getVideoInsights(fbPost.object_id, account.accessToken);
                        if (videoInsights) {
                            postData.insights = {
                                ...postData.insights,
                                views: videoInsights.total_video_views || postData.insights?.views || 0,
                                avgWatchTime: videoInsights.total_video_avg_time_watched || 0,
                                completeViews: videoInsights.total_video_complete_views || 0
                            };
                        }
                    } catch (videoError: any) {
                        console.log(`[PostsHandler] Video Insights not available for ${fbPost.object_id}`);
                    }
                }

                return { postData, found: true };
            } catch (error: any) {
                console.error(`[PostsHandler] Error with account ${account.name}:`, error.message);
                lastError = error;
                continue;
            }
        }
        if (lastError) {
            console.error(`[PostsHandler] fetchFacebookPostDetails failed for all accounts:`, lastError.message);
        }
        return { postData: null, found: false };
    }

    /**
     * Fetch Instagram post with engagement details
     */
    private async fetchInstagramPostDetails(mediaId: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        const instagramAccounts = accounts.filter(acc => acc.provider === 'instagram_business');

        // Skip story IDs - stories có API riêng
        if (mediaId.startsWith('story_') || mediaId.includes('story')) {
            console.log(`[PostsHandler] Skipping story ID: ${mediaId}`);
            return { postData: null, found: false };
        }

        for (const account of instagramAccounts) {
            try {
                const igMedia = await metaService.instagram.getInstagramPost(mediaId, account.accessToken);

                if (igMedia) {
                    // Build media array
                    const isVideo = igMedia.media_type === 'VIDEO' || igMedia.media_product_type === 'REELS';
                    const media: { type: 'image' | 'video'; url: string; thumbnailUrl?: string }[] = [];

                    // Carousel có children
                    if (igMedia.children?.data) {
                        igMedia.children.data.forEach((child: any) => {
                            media.push({
                                type: child.media_type === 'VIDEO' ? 'video' : 'image',
                                url: child.media_url || child.thumbnail_url,
                                thumbnailUrl: child.thumbnail_url || child.media_url
                            });
                        });
                    } else if (igMedia.media_url) {
                        media.push({
                            type: isVideo ? 'video' : 'image',
                            url: igMedia.media_url,
                            thumbnailUrl: igMedia.thumbnail_url || igMedia.media_url
                        });
                    }

                    const postData = {
                        id: `ig_${igMedia.id}`,
                        userId,
                        content: igMedia.caption || '',
                        media: media.length > 0 ? media : undefined,
                        mediaType: determineMediaType(media, { isReel: isVideo }),
                        permaLink: igMedia.permalink,
                        status: 'PUBLISHED',
                        platform: 'instagram',
                        socialAccountIds: [account.id],
                        createdAt: new Date(igMedia.timestamp),
                        updatedAt: new Date(igMedia.timestamp),
                        account: {
                            id: account.id,
                            name: account.name,
                            avatar: account.avatar,
                            username: (account as any).username
                        },
                        engagement: {
                            totalReactions: igMedia.like_count || 0,
                            totalLikes: igMedia.like_count || 0,
                            totalComments: igMedia.comments_count || 0,
                            totalShares: 0
                        },
                        isReel: isVideo,
                        insights: null as any  // Sẽ được populate từ API call bên dưới
                    };

                    // Fetch thêm IG insights (optional)
                    try {
                        const insights = await metaService.instagram.getMediaInsights(
                            mediaId,
                            account.accessToken,
                            igMedia.media_product_type === 'REELS' ? 'REELS' : (igMedia.media_product_type === 'STORY' ? 'STORY' : igMedia.media_type)
                        );
                        if (insights) {
                            postData.insights = {
                                reach: insights.reach || 0,
                                impressions: insights.impressions || 0,
                                engagement: insights.engagement || 0,
                                saves: insights.saved || 0,
                                plays: insights.plays || 0,  // Cho video/reels
                                shares: insights.shares || 0,
                                totalInteractions: insights.total_interactions || 0
                            };
                        }
                    } catch (insightError: any) {
                        console.log(`[PostsHandler] IG Insights not available for media ${mediaId}:`, insightError.message);
                        if (insightError.response) {
                            console.log('[PostsHandler] IG Insight Error Details:', JSON.stringify(insightError.response.data, null, 2));
                        }
                    }

                    return { postData, found: true };
                }
            } catch (error) {
                continue;
            }
        }

        return { postData: null, found: false };
    }

    /**
     * Fetch Google post with details
     */
    private async fetchGooglePostDetails(name: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        const account = accounts.find(acc => acc.provider === 'google_business');
        if (!account) return { postData: null, found: false };

        try {
            const googlePost = await googleService.getPost(name, account.accessToken);
            if (!googlePost) return { postData: null, found: false };

            // Build media array từ Google post
            const media: { type: 'image' | 'video'; url: string; thumbnailUrl?: string }[] = [];
            if (googlePost.media) {
                googlePost.media.forEach((m: any) => {
                    media.push({
                        type: m.mediaFormat === 'VIDEO' ? 'video' : 'image',
                        url: m.sourceUrl,
                        thumbnailUrl: m.sourceUrl
                    });
                });
            }

            const postData = {
                id: `google_${googlePost.name}`,
                userId,
                content: googlePost.summary || '',
                media: media.length > 0 ? media : undefined,
                mediaType: determineMediaType(media),
                permaLink: googlePost.callToAction?.url,
                status: 'PUBLISHED',
                platform: 'google',
                socialAccountIds: [account.id],
                createdAt: new Date(googlePost.createTime),
                updatedAt: new Date(googlePost.updateTime),
                account: {
                    id: account.id,
                    name: account.name
                }
            };

            return { postData, found: true };
        } catch (error: any) {
            console.error(`[PostsHandler] fetchGooglePostDetails error:`, error.message);
            return { postData: null, found: false };
        }
    }

    /**
     * Fetch Story details from Facebook or Instagram
     */
    private async fetchStoryDetails(
        postId: string,
        platform: string,
        realId: string,
        accounts: SocialAccount[],
        userId: string
    ): Promise<{ postData: any; found: boolean }> {
        try {
            if (platform === 'facebook') {
                const fbAccounts = accounts.filter(acc => acc.provider === 'facebook_page');
                for (const account of fbAccounts) {
                    try {
                        const stories = await metaService.facebook.getPageStories(account.providerId, account.accessToken);
                        // realId có thể là post_id hoặc media_id
                        const story = stories.find((s: any) =>
                            s.post_id === realId ||
                            s.media_id === realId ||
                            String(s.post_id) === realId ||
                            String(s.media_id) === realId
                        );

                        if (story) {
                            // Lấy thêm media details nếu có media_id
                            let mediaDetails: any = null;
                            if (story.media_id && story.media_type) {
                                try {
                                    mediaDetails = await metaService.facebook.getMediaByMediaId(
                                        story.media_type.toLowerCase() as 'video' | 'photo',
                                        story.media_id,
                                        account.accessToken
                                    );
                                } catch (e) {
                                    // Ignore error, use available data
                                }
                            }

                            const createdAt = story.creation_time
                                ? new Date(story.creation_time)
                                : (mediaDetails?.created_time ? new Date(mediaDetails.created_time) : new Date());

                            const isVideo = story.media_type?.toLowerCase() === 'video';
                            const mediaUrl = story.source || mediaDetails?.source || (isVideo ? undefined : story.url);
                            const thumbnailUrl = mediaDetails?.picture || story.url;

                            // Map Insights
                            let insights = undefined;
                            if (story.story_insights?.data) {
                                const metrics = story.story_insights.data.reduce((acc: any, curr: any) => {
                                    acc[curr.name] = curr.values?.[0]?.value || 0;
                                    return acc;
                                }, {});

                                insights = {
                                    views: metrics.impressions || 0,
                                    reach: metrics.reach || 0,
                                    interactions: (metrics.replies || 0) + (metrics.taps_forward || 0) + (metrics.taps_back || 0),
                                    clicks: metrics.taps_forward || 0,
                                    generated_time: new Date()
                                };
                            }

                            return {
                                postData: {
                                    id: postId,
                                    platform: 'facebook',
                                    type: 'story',
                                    status: 'PUBLISHED',
                                    content: 'Facebook Story',
                                    isStory: true,
                                    createdAt,
                                    media: mediaUrl ? [{ type: isVideo ? 'video' as const : 'image' as const, url: mediaUrl, thumbnailUrl }] : undefined,
                                    mediaType: isVideo ? 'video' as const : 'image' as const,
                                    permaLink: story.url,
                                    account: {
                                        id: account.id,
                                        name: account.name,
                                        avatar: account.avatar
                                    },
                                    insights
                                },
                                found: true
                            };
                        }
                    } catch (e) {
                        continue;
                    }
                }
            }

            if (platform === 'instagram') {
                const igAccounts = accounts.filter(acc => acc.provider === 'instagram_business');
                for (const account of igAccounts) {
                    try {
                        const stories = await metaService.instagram.getInstagramStories(account.providerId, account.accessToken);
                        const story = stories.find((s: any) => s.id === realId || String(s.id) === realId);

                        if (story) {
                            const isVideo = story.media_type === 'VIDEO';
                            const mediaUrl = story.media_url;
                            const thumbnailUrl = story.thumbnail_url || story.media_url;

                            return {
                                postData: {
                                    id: postId,
                                    platform: 'instagram',
                                    type: 'story',
                                    status: 'PUBLISHED',
                                    content: 'Instagram Story',
                                    isStory: true,
                                    createdAt: story.timestamp ? new Date(story.timestamp) : new Date(),
                                    media: mediaUrl ? [{ type: isVideo ? 'video' as const : 'image' as const, url: mediaUrl, thumbnailUrl }] : undefined,
                                    mediaType: isVideo ? 'video' as const : 'image' as const,
                                    permaLink: story.permalink,
                                    account: {
                                        id: account.id,
                                        name: account.name,
                                        avatar: account.avatar
                                    }
                                },
                                found: true
                            };
                        }
                    } catch (e) {
                        continue;
                    }
                }
            }

            // Fallback nếu không tìm thấy story
            return {
                postData: {
                    id: postId,
                    platform,
                    type: 'story',
                    status: 'PUBLISHED',
                    content: 'Story',
                    isStory: true,
                    createdAt: new Date(),
                    message: 'Story details not available or story has expired'
                },
                found: true
            };
        } catch (error: any) {
            console.error(`[PostsHandler] fetchStoryDetails error:`, error.message);
            return {
                postData: {
                    id: postId,
                    platform,
                    type: 'story',
                    status: 'PUBLISHED',
                    content: 'Story',
                    isStory: true,
                    createdAt: new Date()
                },
                found: true
            };
        }
    }
}

export const postsHandler = new PostsHandler();

function postMapperKey(id: string | undefined, arg1: string): string {
    return `${arg1}_${id}`;
}

