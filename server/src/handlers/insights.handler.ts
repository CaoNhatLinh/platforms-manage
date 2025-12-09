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
                return this.mapFacebookPostInsights(insights);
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
     * Get page/account insights
     */
    async getPageInsights(account: SocialAccount, period: string = 'day'): Promise<PageInsightsDTO | null> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'facebook') {
                const insights = await metaService.facebook.getInsights(account.providerId, account.accessToken);
                return this.mapFacebookPageInsights(insights, period);
            }

            // Instagram page insights would go here
            // IG uses different endpoints for account insights

            return null;
        } catch (error) {
            console.error(`Error fetching page insights for ${account.name}:`, error);
            return null;
        }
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

    private mapFacebookPostInsights(insights: any): PostInsightsDTO {
        if (!insights) return {};
        return {
            reach: insights.post_impressions_unique?.value || 0,
            impressions: insights.post_impressions?.value || 0,
            engagement: insights.post_engaged_users?.value || 0,
            shares: insights.post_shares?.value || 0,
            likes: insights.post_reactions_like_total?.value || 0,
            comments: insights.post_comments?.value || 0
        };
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

    private mapFacebookPageInsights(insights: any, period: string): PageInsightsDTO {
        if (!insights) return { period };
        return {
            followers: insights.page_fans || 0,
            reach: insights.page_impressions_unique || 0,
            impressions: insights.page_impressions || 0,
            period
        };
    }
}

export const insightsHandler = new InsightsHandler();
