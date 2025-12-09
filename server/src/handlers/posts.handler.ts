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

export interface AggregatedPostsOptions {
    userId: string; // Required for fetching scheduled posts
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
    parsePostId(postId: string): { platform: string; realId: string } {
        if (postId.startsWith('fb_')) return { platform: 'facebook', realId: postId.replace('fb_', '') };
        if (postId.startsWith('ig_')) return { platform: 'instagram', realId: postId.replace('ig_', '') };
        if (postId.startsWith('google_')) return { platform: 'google', realId: postId.replace('google_', '') };
        if (postId.startsWith('scheduled_')) return { platform: 'scheduled', realId: postId.replace('scheduled_', '') };

        // Fallback for raw IDs if needed, or throw
        throw new Error(`Unknown post ID format: ${postId}`);
    }

    /**
     * Get a single post by ID details
     */
    async getPost(postId: string, accounts: SocialAccount[]): Promise<PostDTO | null> {
        const { platform, realId } = this.parsePostId(postId);

        // Handle Scheduled Post explicitly
        if (platform === 'scheduled') {
            const scheduledPost = await postsRepository.getPostById(realId);
            // TODO: Map scheduledPost to PostDTO better if needed, currently returning likely DB shape
            // But we need PostDTO. Mappers for DB entity -> DTO might be needed.
            // For now, assuming scheduledPost fits PostDTO roughly or needs manual mapping
            // Simulating mapping for now as placeholder or using simple cast if compatible
            if (!scheduledPost) return null;
            // Manual map for scheduled post (simple)
            return {
                id: postMapperKey(scheduledPost.id, 'scheduled'),
                content: scheduledPost.content,
                platform: scheduledPost.platform as any,
                status: scheduledPost.status as any,
                userId: scheduledPost.userId,
                accountId: scheduledPost.socialAccountIds?.[0] || '',
                accountName: 'Unknown', // Need to look up account
                createdAt: scheduledPost.createdAt || new Date(),
                updatedAt: scheduledPost.updatedAt || new Date(),
                scheduledTime: scheduledPost.scheduledTime,
                mediaUrls: scheduledPost.mediaUrls,
                mediaType: 'image' // simplify
            } as PostDTO;
        }

        // Find account for the post
        // We iterate accounts to find one that can fetch this post? 
        // Or we assume the caller knows the account? 
        // Usually we need to find the account that owns the post. 
        // For public posts we might need page token. 
        // Let's assume we search match in accounts list if possible, or try first valid account for platform.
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
                // Merge raw post with account info for mapper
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
                        mediaType: p.mediaUrls && p.mediaUrls.length > 0 ? (p.isReel ? 'video' : 'image') : 'text',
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
            const { platform, realId } = this.parsePostId(postId);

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
                            link: firebasePost.link,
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
     */
    private async fetchFacebookPostDetails(postId: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        const account = accounts.find(acc => acc.provider === 'facebook_page');
        if (!account) return { postData: null, found: false };

        try {
            const fbPost = await metaService.facebook.getPost(postId, account.accessToken);
            if (!fbPost) return { postData: null, found: false };

            const postData = {
                id: `fb_${fbPost.id}`,
                userId,
                content: fbPost.message || fbPost.story || '',
                mediaUrl: fbPost.full_picture,
                mediaUrls: fbPost.attachments?.data?.[0]?.media?.image?.src
                    ? [fbPost.attachments.data[0].media.image.src]
                    : (fbPost.full_picture ? [fbPost.full_picture] : []),
                link: fbPost.permalink_url,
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
                videoUrl: fbPost.source,
                thumbnailUrl: fbPost.full_picture,
                mediaType: fbPost.source || fbPost.status_type === 'added_video' ? 'video' : 'image',
                author: fbPost.from ? {
                    id: fbPost.from.id,
                    name: fbPost.from.name,
                    picture: fbPost.from.picture?.data?.url
                } : undefined
            };

            return { postData, found: true };
        } catch (error: any) {
            console.error(`[PostsHandler] fetchFacebookPostDetails error:`, error.message);
            return { postData: null, found: false };
        }
    }

    /**
     * Fetch Instagram post with engagement details
     */
    private async fetchInstagramPostDetails(mediaId: string, accounts: SocialAccount[], userId: string): Promise<{ postData: any; found: boolean }> {
        const instagramAccounts = accounts.filter(acc => acc.provider === 'instagram_business');

        for (const account of instagramAccounts) {
            try {
                const igMedia = await metaService.instagram.getInstagramPost(mediaId, account.accessToken);

                if (igMedia) {
                    const postData = {
                        id: `ig_${igMedia.id}`,
                        userId,
                        content: igMedia.caption || '',
                        mediaUrl: igMedia.media_url || igMedia.thumbnail_url,
                        mediaUrls: igMedia.children?.data?.map((child: any) =>
                            child.media_url || child.thumbnail_url
                        ) || (igMedia.media_url ? [igMedia.media_url] : []),
                        link: igMedia.permalink,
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
                        isReel: igMedia.media_type === 'VIDEO' || igMedia.media_product_type === 'REELS',
                        thumbnailUrl: igMedia.thumbnail_url,
                        mediaType: (igMedia.media_type === 'VIDEO' || igMedia.media_product_type === 'REELS') ? 'video' : 'image'
                    };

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

            const postData = {
                id: `google_${googlePost.name}`,
                userId,
                content: googlePost.summary || '',
                mediaUrl: googlePost.media?.[0]?.sourceUrl,
                mediaUrls: googlePost.media?.map((m: any) => m.sourceUrl) || [],
                link: googlePost.callToAction?.url,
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
}

export const postsHandler = new PostsHandler();

function postMapperKey(id: string | undefined, arg1: string): string {
    return `${arg1}_${id}`;
}

