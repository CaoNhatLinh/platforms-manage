/**
 * Insights Handler (Clean Architecture)
 * Orchestrates insights/analytics operations across platforms
 */

import { metaService } from '../services/platforms/meta';
import { SocialAccount } from '../types';

export interface PostInsightsDTO {
    reach?: number;
    impressions?: number;
    engagement?: number;
    saves?: number;
    shares?: number;
    likes?: number;
    comments?: number;
    plays?: number;  // Video-specific
    totalInteractions?: number;
}

export interface PageInsightsDTO {
    followers?: number;
    followersGrowth?: number;
    reach?: number;
    engagement?: number;
    videoViews?: number;
    impressions?: number;
    engagementRate?: number;
    period?: string;
}

export class InsightsHandler {

    /**
     * Get post insights by post ID
     */
    async getPostInsights(postId: string, accounts: SocialAccount[]): Promise<PostInsightsDTO | null> {
        const { platform, realId } = this.parsePostId(postId);
        const account = this.findAccountForPlatform(platform, accounts);

        if (!account) {
            console.error(`No account found for platform ${platform}`);
            return null;
        }

        try {
            if (platform === 'facebook') {
                const insights = await metaService.facebook.getPostInsights(realId, account.accessToken);
                if (insights) {
                    return {
                        reach: insights.views || 0,
                        impressions: insights.views || 0,
                        engagement: insights.post_clicks || 0
                    };
                }
                return null;
            }

            if (platform === 'instagram') {
                // Need media type for IG insights
                const post = await metaService.instagram.getInstagramPost(realId, account.accessToken);
                if (!post) return null;

                const insights = await metaService.instagram.getMediaInsights(realId, account.accessToken, post.media_type);
                return this.mapInstagramPostInsights(insights);
            }

            return null;
        } catch (error) {
            console.error(`Error fetching insights for post ${postId}:`, error);
            return null;
        }
    }

    /**
     * Get page/account insights with trends and chart data
     */
    async getPageInsights(account: SocialAccount, period: 'day' | 'week' | 'days_28' = 'days_28'): Promise<any | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                const insights = await metaService.facebook.getPageInsights(account.providerId, account.accessToken, period);
                if (!insights) return null;

                const pageInfo = await metaService.facebook.getPageOverview(account.providerId, account.accessToken);

                // Chuyển đổi dailyValues thành chart format
                const chartData = insights.dailyValues?.page_impressions_unique?.map((item: any) => ({
                    date: new Date(item.date).toLocaleDateString('vi-VN', { weekday: 'short' }),
                    value: item.value
                })) || [];

                return {
                    followers: pageInfo?.followers || 0,
                    reach: insights.totals?.page_impressions_unique || 0,
                    engagement: insights.totals?.page_post_engagements || 0,
                    videoViews: insights.totals?.page_video_views || 0,
                    trends: {
                        reach: insights.trends?.page_impressions_unique || 0,
                        engagement: insights.trends?.page_post_engagements || 0,
                        videoViews: insights.trends?.page_video_views || 0
                    },
                    chartData,
                    period
                };
            }

            return null;
        } catch (error) {
            console.error(`Error fetching page insights for ${account.name}:`, error);
            return null;
        }
    }

    /**
     * Get full page overview (for insights dashboard)
     */
    async getPageOverview(account: SocialAccount): Promise<any | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                return await metaService.facebook.getPageOverview(account.providerId, account.accessToken);
            }
            return null;
        } catch (error) {
            console.error(`Error fetching page overview for ${account.name}:`, error);
            return null;
        }
    }

    private calculateEngagementRate(engagements: number, followers: number): number {
        if (followers === 0) return 0;
        return Math.round((engagements / followers) * 10000) / 100; // percentage with 2 decimals
    }

    /**
     * Get video-specific insights
     */
    async getVideoInsights(videoId: string, accounts: SocialAccount[]): Promise<PostInsightsDTO | null> {
        const { platform, realId } = this.parsePostId(videoId);
        const account = this.findAccountForPlatform(platform, accounts);

        if (!account) return null;

        try {
            if (platform === 'facebook') {
                const insights = await metaService.facebook.getVideoInsights(realId, account.accessToken);
                return this.mapFacebookVideoInsights(insights);
            }

            // Instagram REELS insights
            if (platform === 'instagram') {
                const insights = await metaService.instagram.getMediaInsights(realId, account.accessToken, 'REELS');
                return this.mapInstagramPostInsights(insights);
            }

            return null;
        } catch (error) {
            console.error(`Error fetching video insights for ${videoId}:`, error);
            return null;
        }
    }

    // Private helpers
    private parsePostId(postId: string): { platform: string; realId: string } {
        if (postId.startsWith('fb_')) return { platform: 'facebook', realId: postId.replace('fb_', '') };
        if (postId.startsWith('ig_')) return { platform: 'instagram', realId: postId.replace('ig_', '') };
        return { platform: 'unknown', realId: postId };
    }

    private findAccountForPlatform(platform: string, accounts: SocialAccount[]): SocialAccount | undefined {
        const providerMap: Record<string, string> = {
            facebook: 'facebook_page',
            instagram: 'instagram_business'
        };
        return accounts.find(a => a.provider === providerMap[platform]);
    }

    private getPlatformFromProvider(provider: string): string {
        if (provider === 'facebook_page') return 'facebook';
        if (provider === 'instagram_business') return 'instagram';
        return 'unknown';
    }


    private mapFacebookVideoInsights(insights: any): PostInsightsDTO {
        if (!insights) return {};
        return {
            plays: insights.total_video_views || 0,
            reach: insights.total_video_views_unique || 0,
            engagement: insights.total_video_10s_views || 0
        };
    }

    private mapInstagramPostInsights(insights: any): PostInsightsDTO {
        if (!insights) return {};
        return {
            reach: insights.reach || 0,
            impressions: insights.impressions || 0,
            engagement: insights.engagement || 0,
            saves: insights.saved || 0,
            likes: insights.likes || 0,
            comments: insights.comments || 0,
            shares: insights.shares || 0,
            plays: insights.plays || 0,
            totalInteractions: insights.total_interactions || 0
        };
    }

    async getVideoAnalytics(account: SocialAccount, period: 'day' | 'week' | 'days_28' = 'days_28'): Promise<any | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        if (platform !== 'facebook') {
            console.log('[InsightsHandler] Video analytics only supported for Facebook');
            return null;
        }

        try {
            return await metaService.facebook.getVideoAnalytics(account.providerId, account.accessToken, period);
        } catch (error) {
            console.error(`Error fetching video analytics for ${account.name}:`, error);
            return null;
        }
    }

    /**
     * Get audience growth data for a page
     */
    async getAudienceGrowth(account: SocialAccount, period: 'day' | 'week' | 'days_28' = 'days_28'): Promise<any | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        if (platform !== 'facebook') {
            console.log('[InsightsHandler] Audience growth only supported for Facebook');
            return null;
        }

        try {
            return await metaService.facebook.getAudienceGrowth(account.providerId, account.accessToken, period);
        } catch (error) {
            console.error(`Error fetching audience growth for ${account.name}:`, error);
            return null;
        }
    }

    /**
     * Get post distribution by media type for pie chart
     */
    async getPostDistribution(account: SocialAccount): Promise<any | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                const posts = await metaService.facebook.getPosts(account.providerId, account.accessToken);

                // Group by media type
                const distribution: Record<string, number> = {
                    'Text': 0,
                    'Photo': 0,
                    'Video': 0,
                    'Link': 0
                };

                for (const post of posts || []) {
                    const type = post.status_type || 'shared_story';
                    if (type === 'added_photos' || type === 'added_photos') {
                        distribution['Photo']++;
                    } else if (type === 'added_video') {
                        distribution['Video']++;
                    } else if (type === 'shared_story') {
                        distribution['Link']++;
                    } else if (type === 'mobile_status_update' || !post.attachments) {
                        distribution['Text']++;
                    } else {
                        distribution['Photo']++;
                    }
                }

                return Object.entries(distribution)
                    .filter(([_, value]) => value > 0)
                    .map(([name, value]) => ({ name, value }));
            }

            return null;
        } catch (error) {
            console.error(`Error fetching post distribution for ${account.name}:`, error);
            return null;
        }
    }


    async getPostInsightsExtended(postId: string, accessToken: string) {
        try {
            // Call the service method directly
            const insights = await metaService.facebook.getPostInsightsExtended(postId, accessToken);
            return insights;
        } catch (error) {
            console.error(`Error fetching extended post insights for ${postId}:`, error);
            return null;
        }
    }

    /**
     * Get Instagram account insights with trends and detailed breakdowns
     */
    async getInstagramAccountInsights(
        account: SocialAccount,
        period: 'day' | 'week' | 'days_28' = 'days_28'
    ): Promise<any | null> {
        try {
            // Get account info
            const accountInfo = await metaService.instagram.getAccountInfo(
                account.providerId,
                account.accessToken
            );

            if (!accountInfo) return null;

            // Get basic insights
            const metrics = [
                'reach',
                'profile_views',
                'accounts_engaged',
                'views'
            ];

            const insights = await metaService.instagram.getAccountInsights(
                account.providerId,
                account.accessToken,
                metrics,
                period
            );

            // Get detailed insights with breakdowns (respects selected period)
            const detailedInsights = await metaService.instagram.getDetailedAccountInsights(
                account.providerId,
                account.accessToken,
                period
            );

            // Get follower growth trend
            const followerGrowth = await metaService.instagram.getFollowerGrowth(
                account.providerId,
                account.accessToken,
                'day'
            );

            // Calculate growth percentage
            let followersGrowth = 0;
            if (followerGrowth.length > 0) {
                const totalNewFollows = followerGrowth.reduce((sum, point) => sum + (point.value || 0), 0);
                followersGrowth = accountInfo.followersCount > 0
                    ? (totalNewFollows / accountInfo.followersCount) * 100
                    : 0;
            }

            // Format chart data
            const chartData = followerGrowth.map(point => ({
                date: new Date(point.date).toLocaleDateString('en-US', { weekday: 'short' }),
                value: point.value
            }));

            return {
                // Account info
                accountInfo: {
                    username: accountInfo.username,
                    name: accountInfo.name,
                    biography: accountInfo.biography,
                    followersCount: accountInfo.followersCount,
                    followsCount: accountInfo.followsCount,
                    mediaCount: accountInfo.mediaCount,
                    profilePictureUrl: accountInfo.profilePictureUrl,
                    website: accountInfo.website
                },

                // Basic Metrics
                followers: accountInfo.followersCount,
                reach: insights?.reach || 0,
                impressions: insights?.impressions || 0,
                profileViews: insights?.profileViews || 0,

                // NEW: Engagement metrics
                engagement: detailedInsights?.engagement || {
                    total: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    saves: 0,
                    replies: 0
                },

                // NEW: Content breakdown by type
                contentBreakdown: detailedInsights?.contentBreakdown || {
                    FEED: { reach: 0, views: 0, interactions: 0 },
                    REELS: { reach: 0, views: 0, interactions: 0 },
                    STORY: { reach: 0, views: 0, interactions: 0 }
                },

                // NEW: Audience breakdown (followers vs non-followers)
                audienceBreakdown: detailedInsights?.audienceBreakdown || {
                    followers: { reach: 0, views: 0 },
                    nonFollowers: { reach: 0, views: 0 }
                },

                // NEW: Best posting times
                bestPostingTimes: detailedInsights?.bestPostingTimes || [],

                // Trends
                trends: {
                    followers: followersGrowth,
                    reach: 0,
                    impressions: 0
                },

                // Chart data
                chartData: {
                    followerGrowth: chartData
                },

                period
            };
        } catch (error) {
            console.error('[Handler] getInstagramAccountInsights error:', error);
            return null;
        }
    }

    /**
     * Get Instagram account overview (full dashboard data)
     */
    async getInstagramAccountOverview(account: SocialAccount): Promise<any | null> {
        try {
            // Get basic insights
            const insights = await this.getInstagramAccountInsights(account, 'days_28');
            if (!insights) return null;

            // Get recent media with insights
            const recentMedia = await metaService.instagram.getRecentMediaWithInsights(
                account.providerId,
                account.accessToken,
                12
            );

            // Get audience demographics (may fail if < 100 followers)
            const demographics = await metaService.instagram.getAudienceDemographics(
                account.providerId,
                account.accessToken
            );

            // Calculate top performing posts
            const topPosts = recentMedia
                .filter(m => m.insights.totalInteractions)
                .sort((a, b) =>
                    (b.insights.totalInteractions || 0) - (a.insights.totalInteractions || 0)
                )
                .slice(0, 9);

            // Post type distribution
            const postTypeCount: Record<string, number> = {
                IMAGE: 0,
                VIDEO: 0,
                CAROUSEL_ALBUM: 0,
                REELS: 0
            };

            recentMedia.forEach(media => {
                if (media.mediaType in postTypeCount) {
                    postTypeCount[media.mediaType]++;
                }
            });

            return {
                ...insights,
                recentMedia,
                topPosts,
                demographics,
                postDistribution: Object.entries(postTypeCount).map(([type, count]) => ({
                    type,
                    count,
                    percentage: recentMedia.length > 0
                        ? (count / recentMedia.length) * 100
                        : 0
                }))
            };
        } catch (error) {
            console.error('[Handler] getInstagramAccountOverview error:', error);
            return null;
        }
    }

    /**
     * Get Instagram media insights by ID
     */
    async getInstagramMediaInsights(
        mediaId: string,
        account: SocialAccount
    ): Promise<PostInsightsDTO | null> {
        try {
            // Get media info first to know media type
            const media = await metaService.instagram.getInstagramPost(
                mediaId,
                account.accessToken
            );

            if (!media) return null;

            // Get insights
            const insights = await metaService.instagram.getMediaInsights(
                mediaId,
                account.accessToken,
                media.media_type
            );

            if (!insights) return null;

            return {
                reach: insights.reach,
                impressions: insights.impressions,
                engagement: insights.engagement || insights.total_interactions,
                saves: insights.saved,
                shares: insights.shares,
                likes: insights.likes,
                comments: insights.comments,
                plays: insights.video_views || insights.plays,
                totalInteractions: insights.total_interactions
            };
        } catch (error) {
            console.error('[Handler] getInstagramMediaInsights error:', error);
            return null;
        }
    }
}

export const insightsHandler = new InsightsHandler();


