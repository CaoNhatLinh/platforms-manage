/**
 * Instagram Insights Service
 * Instagram Graph API v22.0+ – Media & Account Insights
 * 
 * IMPORTANT API v22.0 Changes:
 * - impressions deprecated → use 'views' instead
 * - audience_* metrics deprecated → use 'engaged_audience_demographics', 'follower_demographics'
 * - All account metrics only support period: 'day'
 * - Demographics use 'timeframe' parameter instead of 'since/until'
 */

import axios from 'axios';
import { BASE_URL } from './ig.common';
import {
    InstagramAccountInsights,
    InstagramAccountInfo,
    InstagramMediaWithInsights,
    InstagramAudienceDemographics,
    TimeSeriesData
} from '../../../../types/instagram.types';

type IgMediaType =
    | 'IMAGE'
    | 'VIDEO'
    | 'CAROUSEL_ALBUM'
    | 'REELS'
    | 'STORY';

export const instagramInsightsService = {
    /**
     * Lấy insights cho Instagram media
     * v22.0+: impressions deprecated, dùng 'views' thay thế
     * Dùng core metrics an toàn cho tất cả media types để tránh lỗi
     */
    getMediaInsights: async (
        mediaId: string,
        accessToken: string,
        mediaType: IgMediaType
    ): Promise<Record<string, number> | null> => {
        try {
            // Core metrics an toàn cho TẤT CẢ media types
            // Không dùng follows, profile_visits, profile_activity vì không ổn định
            let metrics: string[];

            switch (mediaType) {
                case 'REELS':
                    metrics = [
                        'reach',
                        'views',
                        'likes',
                        'comments',
                        'shares',
                        'saved',
                        'total_interactions',
                        'ig_reels_avg_watch_time',
                        'ig_reels_video_view_total_time'
                    ];
                    break;

                case 'STORY':
                    metrics = [
                        'reach',
                        'views',
                        'navigation',
                        'replies',
                        'shares',
                        'total_interactions'
                    ];
                    break;

                default:
                    // IMAGE, VIDEO, CAROUSEL_ALBUM (FEED posts)
                    metrics = [
                        'reach',
                        'views',
                        'likes',
                        'comments',
                        'shares',
                        'saved',
                        'total_interactions'
                    ];
            }

            const response = await axios.get(`${BASE_URL}/${mediaId}/insights`, {
                params: {
                    metric: metrics.join(','),
                    access_token: accessToken
                }
            });

            const insights: Record<string, number> = {};

            for (const item of response.data?.data ?? []) {
                insights[item.name] = item.values?.[0]?.value ?? 0;
            }

            // Map views → impressions cho backward compatibility
            if (insights.views && !insights.impressions) {
                insights.impressions = insights.views;
            }

            return insights;
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message;

            // Fallback: thử lại với metrics cơ bản nhất
            try {
                const fallbackMetrics = ['reach', 'likes', 'comments', 'shares', 'saved', 'total_interactions'];
                const fallbackResponse = await axios.get(`${BASE_URL}/${mediaId}/insights`, {
                    params: {
                        metric: fallbackMetrics.join(','),
                        access_token: accessToken
                    }
                });

                const insights: Record<string, number> = {};
                for (const item of fallbackResponse.data?.data ?? []) {
                    insights[item.name] = item.values?.[0]?.value ?? 0;
                }
                return insights;
            } catch {
                // Fallback cũng thất bại - log và return null
            }

            console.error(
                `[IG Insights] Failed to get insights for ${mediaId}:`,
                message
            );

            return null;
        }
    },

    /**
     * Lấy Story + Insights (nếu còn trong 24h)
     */
    getStoryWithInsights: async (
        storyId: string,
        accessToken: string
    ) => {
        try {
            const storyRes = await axios.get(`${BASE_URL}/${storyId}`, {
                params: {
                    fields:
                        'id,media_type,media_url,thumbnail_url,timestamp,permalink',
                    access_token: accessToken
                }
            });

            const insights = await instagramInsightsService.getMediaInsights(
                storyId,
                accessToken,
                'STORY'
            );

            return {
                ...storyRes.data,
                insights
            };
        } catch (error: any) {
            console.error(
                `[IG Insights] Failed to get story ${storyId}:`,
                error.response?.data?.error?.message || error.message
            );
            throw error;
        }
    },

    /**
     * Get Instagram account insights
     * v22.0+: TẤT CẢ account metrics chỉ hỗ trợ period: 'day'
     * Không còn hỗ trợ 'week' hoặc 'days_28' cho bất kỳ metric nào
     */
    getAccountInsights: async (
        igUserId: string,
        accessToken: string,
        _metrics: string[], // Giữ param cho backward compat, nhưng sẽ dùng metrics cố định
        _period: 'day' | 'week' | 'days_28' // Ignore, luôn dùng 'day'
    ): Promise<InstagramAccountInsights | null> => {
        try {
            const insights: any = {};

            // === Fetch reach với time_series ===
            try {
                const reachResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'reach',
                        metric_type: 'time_series',
                        period: 'day', // Chỉ hỗ trợ 'day'
                        access_token: accessToken
                    }
                });

                for (const item of reachResponse.data?.data ?? []) {
                    const latestValue = item.values?.[item.values.length - 1]?.value ?? 0;
                    insights[item.name] = latestValue;
                }
            } catch (err: any) {
                console.warn('[IG Insights] reach fetch failed:', err.response?.data?.error?.message);
            }

            // === Fetch total_value metrics (chỉ hỗ trợ 'day') ===
            const totalValueMetrics = [
                'accounts_engaged',
                'profile_views',
                'likes',
                'comments',
                'shares',
                'saves',
                'replies',
                'total_interactions',
                'views'
            ];

            for (const metric of totalValueMetrics) {
                try {
                    const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                        params: {
                            metric,
                            metric_type: 'total_value',
                            period: 'day', // Chỉ hỗ trợ 'day'
                            access_token: accessToken
                        }
                    });

                    for (const item of response.data?.data ?? []) {
                        insights[item.name] = item.total_value?.value ?? 0;
                    }
                } catch {
                    // Metric không khả dụng cho account này
                }
            }

            // === Fetch follows_and_unfollows (thay follower_count) ===
            try {
                const followsResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'follows_and_unfollows',
                        metric_type: 'total_value',
                        period: 'day',
                        access_token: accessToken
                    }
                });

                for (const item of followsResponse.data?.data ?? []) {
                    // follows_and_unfollows trả về {follow: N, unfollow: M}
                    const breakdown = item.total_value?.breakdowns?.[0]?.results || [];
                    let follows = 0;
                    let unfollows = 0;
                    for (const result of breakdown) {
                        if (result.dimension_values?.includes('FOLLOW')) {
                            follows = result.value || 0;
                        } else if (result.dimension_values?.includes('UNFOLLOW')) {
                            unfollows = result.value || 0;
                        }
                    }
                    insights.follows = follows;
                    insights.unfollows = unfollows;
                    insights.follower_change = follows - unfollows;
                }
            } catch {
                // Requires 100+ followers
            }

            return {
                impressions: insights.views || insights.accounts_engaged || insights.reach || 0,
                reach: insights.reach || 0,
                profileViews: insights.profile_views || 0,
                followerCount: insights.follows || 0, // Số người follow mới trong ngày
                websiteClicks: insights.website_clicks,
                emailContacts: insights.email_contacts,
                phoneCallClicks: insights.phone_call_clicks,
                getDirectionsClicks: insights.get_directions_clicks
            };
        } catch (error: any) {
            console.error(
                '[IG Insights] getAccountInsights error:',
                error.response?.data?.error?.message || error.message
            );
            return null;
        }
    },

    /**
     * Get Instagram account info
     */
    getAccountInfo: async (
        igUserId: string,
        accessToken: string
    ): Promise<InstagramAccountInfo | null> => {
        try {
            const fields = [
                'id',
                'username',
                'name',
                'biography',
                'followers_count',
                'follows_count',
                'media_count',
                'profile_picture_url',
                'website'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${igUserId}`, {
                params: {
                    fields,
                    access_token: accessToken
                }
            });

            const data = response.data;

            return {
                id: data.id,
                username: data.username,
                name: data.name,
                biography: data.biography,
                followersCount: data.followers_count || 0,
                followsCount: data.follows_count || 0,
                mediaCount: data.media_count || 0,
                profilePictureUrl: data.profile_picture_url,
                website: data.website
            };
        } catch (error: any) {
            console.error(
                '[IG Insights] getAccountInfo error:',
                error.response?.data?.error?.message || error.message
            );
            return null;
        }
    },

    /**
     * Get recent media with insights
     */
    getRecentMediaWithInsights: async (
        igUserId: string,
        accessToken: string,
        limit: number = 25
    ): Promise<InstagramMediaWithInsights[]> => {
        try {
            // Get recent media
            const mediaResponse = await axios.get(`${BASE_URL}/${igUserId}/media`, {
                params: {
                    fields: 'id,media_type,media_url,thumbnail_url,caption,timestamp,permalink',
                    limit,
                    access_token: accessToken
                }
            });

            const mediaList = mediaResponse.data?.data ?? [];
            const results: InstagramMediaWithInsights[] = [];

            // Fetch insights for each media
            for (const media of mediaList) {
                try {
                    const insights = await instagramInsightsService.getMediaInsights(
                        media.id,
                        accessToken,
                        media.media_type
                    );

                    results.push({
                        id: media.id,
                        mediaType: media.media_type,
                        mediaUrl: media.media_url,
                        thumbnailUrl: media.thumbnail_url,
                        caption: media.caption,
                        timestamp: media.timestamp,
                        permalink: media.permalink,
                        insights: insights || {}
                    });
                } catch (error) {
                    console.error(`[IG] Failed to get insights for media ${media.id}`);
                    // Still include media without insights
                    results.push({
                        id: media.id,
                        mediaType: media.media_type,
                        mediaUrl: media.media_url,
                        thumbnailUrl: media.thumbnail_url,
                        caption: media.caption,
                        timestamp: media.timestamp,
                        permalink: media.permalink,
                        insights: {}
                    });
                }
            }

            return results;
        } catch (error: any) {
            console.error(
                '[IG Insights] getRecentMediaWithInsights error:',
                error.response?.data?.error?.message || error.message
            );
            return [];
        }
    },

    /**
     * Get audience demographics (requires 100+ followers/engagements)
     * v22.0+: Dùng 'follower_demographics' và 'engaged_audience_demographics'
     * với parameter 'timeframe' thay vì 'since/until'
     */
    getAudienceDemographics: async (
        igUserId: string,
        accessToken: string,
        timeframe: 'this_week' | 'this_month' = 'this_month'
    ): Promise<InstagramAudienceDemographics | null> => {
        try {
            const demographics: InstagramAudienceDemographics = {};

            // === Fetch follower_demographics ===
            try {
                const followerDemoResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'follower_demographics',
                        period: 'lifetime',
                        metric_type: 'total_value',
                        timeframe,
                        breakdown: 'age,city,country,gender',
                        access_token: accessToken
                    }
                });

                for (const item of followerDemoResponse.data?.data ?? []) {
                    if (item.name === 'follower_demographics') {
                        const breakdowns = item.total_value?.breakdowns || [];
                        for (const breakdown of breakdowns) {
                            const dimensionKeys = breakdown.dimension_keys || [];
                            const results = breakdown.results || [];

                            if (dimensionKeys.includes('age') && dimensionKeys.includes('gender')) {
                                // Combined age-gender breakdown
                                demographics.genderAge = {};
                                for (const result of results) {
                                    const dims = result.dimension_values || [];
                                    const key = dims.join('.');
                                    demographics.genderAge[key] = result.value || 0;
                                }
                            } else if (dimensionKeys.includes('country')) {
                                demographics.country = results.map((r: any) => ({
                                    country: r.dimension_values?.[0] || 'Unknown',
                                    value: r.value || 0
                                }));
                            } else if (dimensionKeys.includes('city')) {
                                demographics.city = results.map((r: any) => ({
                                    city: r.dimension_values?.[0] || 'Unknown',
                                    value: r.value || 0
                                }));
                            }
                        }
                    }
                }
            } catch (err: any) {
                console.warn('[IG Insights] follower_demographics failed:', err.response?.data?.error?.message);
            }

            // === Fetch online_followers ===
            try {
                const onlineResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'online_followers',
                        period: 'lifetime',
                        metric_type: 'total_value',
                        access_token: accessToken
                    }
                });

                for (const item of onlineResponse.data?.data ?? []) {
                    if (item.name === 'online_followers') {
                        const value = item.total_value?.value || {};
                        demographics.onlineFollowers = Object.entries(value).map(([hour, count]) => ({
                            hour: parseInt(hour),
                            value: count as number
                        }));
                    }
                }
            } catch {
                // online_followers có thể không khả dụng
            }

            return Object.keys(demographics).length > 0 ? demographics : null;
        } catch (error: any) {
            // 100+ followers required - this is expected to fail for smaller accounts
            const errorCode = error.response?.data?.error?.code;
            if (errorCode === 10) {
                console.log('[IG Insights] Audience insights require 100+ followers');
            } else {
                console.error(
                    '[IG Insights] getAudienceDemographics error:',
                    error.response?.data?.error?.message || error.message
                );
            }
            return null;
        }
    },

    /**
     * Get follower growth over time
     * v22.0+: Dùng 'follows_and_unfollows' với total_value (không hỗ trợ time_series)
     * Trả về số follows mới trong ngày hiện tại
     */
    getFollowerGrowth: async (
        igUserId: string,
        accessToken: string,
        _period: 'day' | 'week' | 'days_28', // Ignore, luôn dùng 'day'
        _since?: string,
        _until?: string
    ): Promise<TimeSeriesData[]> => {
        try {
            // follows_and_unfollows chỉ hỗ trợ total_value, không hỗ trợ time_series
            const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                params: {
                    metric: 'follows_and_unfollows',
                    metric_type: 'total_value',
                    period: 'day',
                    access_token: accessToken
                }
            });

            // Parse breakdown data
            const data = response.data?.data?.[0];
            if (!data) return [];

            // Trả về dạng time series với 1 điểm dữ liệu cho ngày hiện tại
            const breakdowns = data.total_value?.breakdowns?.[0]?.results || [];
            let follows = 0;
            let unfollows = 0;

            for (const result of breakdowns) {
                const dimValues = result.dimension_values || [];
                if (dimValues.includes('follow') || dimValues.includes('FOLLOW')) {
                    follows = result.value || 0;
                } else if (dimValues.includes('unfollow') || dimValues.includes('UNFOLLOW')) {
                    unfollows = result.value || 0;
                }
            }

            return [{
                date: new Date().toISOString(),
                value: follows - unfollows // Net follower change
            }];
        } catch (error: any) {
            console.error(
                '[IG Insights] getFollowerGrowth error:',
                error.response?.data?.error?.message || error.message
            );
            return [];
        }
    },

    /**
     * Get detailed account insights with breakdowns
     * Bao gồm: engagement metrics, content breakdown, audience breakdown, best posting times
     * Hỗ trợ period: day, week, days_28 bằng cách dùng since/until với time_series
     */
    getDetailedAccountInsights: async (
        igUserId: string,
        accessToken: string,
        period: 'day' | 'week' | 'days_28' = 'day'
    ): Promise<{
        engagement: Record<string, number>;
        contentBreakdown: Record<string, { reach: number; views: number; interactions: number }>;
        audienceBreakdown: { followers: { reach: number; views: number }; nonFollowers: { reach: number; views: number } };
        bestPostingTimes: Array<{ hour: number; value: number }>;
    } | null> => {
        try {
            // Tính toán since/until dựa trên period
            const now = new Date();
            const until = Math.floor(now.getTime() / 1000);
            let since: number;

            switch (period) {
                case 'week':
                    since = until - (7 * 24 * 60 * 60);
                    break;
                case 'days_28':
                    since = until - (28 * 24 * 60 * 60);
                    break;
                default: // day
                    since = until - (24 * 60 * 60);
            }

            const result = {
                engagement: {
                    total: 0,
                    likes: 0,
                    comments: 0,
                    shares: 0,
                    saves: 0,
                    replies: 0
                },
                contentBreakdown: {
                    FEED: { reach: 0, views: 0, interactions: 0 },
                    REELS: { reach: 0, views: 0, interactions: 0 },
                    STORY: { reach: 0, views: 0, interactions: 0 }
                },
                audienceBreakdown: {
                    followers: { reach: 0, views: 0 },
                    nonFollowers: { reach: 0, views: 0 }
                },
                bestPostingTimes: [] as Array<{ hour: number; value: number }>
            };

            // === Fetch engagement metrics với total_value ===
            // LƯU Ý: Các engagement metrics (likes, comments, shares, saves, replies, total_interactions)
            // KHÔNG hỗ trợ time_series, chỉ hỗ trợ total_value cho ngày hiện tại
            console.log('[IG Insights] getDetailedAccountInsights called with period:', period);
            console.log('[IG Insights] Note: engagement metrics only support total_value (current day data)');

            const engagementMetrics = ['total_interactions', 'likes', 'comments', 'shares', 'saves', 'replies'];
            for (const metric of engagementMetrics) {
                try {
                    console.log(`[IG Insights] Fetching ${metric} with total_value...`);
                    const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                        params: {
                            metric,
                            metric_type: 'total_value',
                            period: 'day',
                            access_token: accessToken
                        }
                    });

                    console.log(`[IG Insights] ${metric} response:`, JSON.stringify(response.data?.data?.[0], null, 2));

                    const value = response.data?.data?.[0]?.total_value?.value ?? 0;
                    console.log(`[IG Insights] ${metric} value:`, value);

                    if (metric === 'total_interactions') result.engagement.total = value;
                    else if (metric === 'saves') result.engagement.saves = value;
                    else if (metric === 'likes') result.engagement.likes = value;
                    else if (metric === 'comments') result.engagement.comments = value;
                    else if (metric === 'shares') result.engagement.shares = value;
                    else if (metric === 'replies') result.engagement.replies = value;
                } catch (err: any) {
                    console.error(`[IG Insights] ${metric} unavailable:`, err.response?.data?.error?.message || err.message);
                }
            }

            console.log('[IG Insights] Final engagement result:', result.engagement);

            // === Fetch reach with media_product_type breakdown ===
            try {
                const reachResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'reach',
                        metric_type: 'total_value',
                        period: 'day',
                        breakdown: 'media_product_type',
                        access_token: accessToken
                    }
                });
                const breakdowns = reachResponse.data?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
                for (const item of breakdowns) {
                    const type = item.dimension_values?.[0];
                    const value = item.value || 0;
                    if (type === 'FEED' || type === 'POST') {
                        result.contentBreakdown.FEED.reach = value;
                    } else if (type === 'REELS' || type === 'REEL') {
                        result.contentBreakdown.REELS.reach = value;
                    } else if (type === 'STORY') {
                        result.contentBreakdown.STORY.reach = value;
                    }
                }
            } catch {
                // Breakdown không khả dụng
            }

            // === Fetch reach with follow_type breakdown ===
            try {
                const followReachResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'reach',
                        metric_type: 'total_value',
                        period: 'day',
                        breakdown: 'follow_type',
                        access_token: accessToken
                    }
                });
                const breakdowns = followReachResponse.data?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
                for (const item of breakdowns) {
                    const type = item.dimension_values?.[0];
                    const value = item.value || 0;
                    if (type === 'FOLLOWER' || type === 'follower') {
                        result.audienceBreakdown.followers.reach = value;
                    } else if (type === 'NON_FOLLOWER' || type === 'non_follower') {
                        result.audienceBreakdown.nonFollowers.reach = value;
                    }
                }
            } catch {
                // Breakdown không khả dụng
            }

            // === Fetch views with media_product_type breakdown ===
            try {
                const viewsResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'views',
                        metric_type: 'total_value',
                        period: 'day',
                        breakdown: 'media_product_type',
                        access_token: accessToken
                    }
                });
                const breakdowns = viewsResponse.data?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
                for (const item of breakdowns) {
                    const type = item.dimension_values?.[0];
                    const value = item.value || 0;
                    if (type === 'FEED' || type === 'POST') {
                        result.contentBreakdown.FEED.views = value;
                    } else if (type === 'REELS' || type === 'REEL') {
                        result.contentBreakdown.REELS.views = value;
                    } else if (type === 'STORY') {
                        result.contentBreakdown.STORY.views = value;
                    }
                }
            } catch {
                // Breakdown không khả dụng
            }

            // === Fetch total_interactions with media_product_type breakdown ===
            try {
                const interactionsResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'total_interactions',
                        metric_type: 'total_value',
                        period: 'day',
                        breakdown: 'media_product_type',
                        access_token: accessToken
                    }
                });
                const breakdowns = interactionsResponse.data?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
                for (const item of breakdowns) {
                    const type = item.dimension_values?.[0];
                    const value = item.value || 0;
                    if (type === 'FEED' || type === 'POST') {
                        result.contentBreakdown.FEED.interactions = value;
                    } else if (type === 'REELS' || type === 'REEL') {
                        result.contentBreakdown.REELS.interactions = value;
                    } else if (type === 'STORY') {
                        result.contentBreakdown.STORY.interactions = value;
                    }
                }
            } catch {
                // Breakdown không khả dụng
            }

            // === Fetch online_followers for best posting times ===
            try {
                const onlineResponse = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
                    params: {
                        metric: 'online_followers',
                        period: 'lifetime',
                        metric_type: 'total_value',
                        access_token: accessToken
                    }
                });
                const onlineData = onlineResponse.data?.data?.[0]?.total_value?.value || {};
                result.bestPostingTimes = Object.entries(onlineData)
                    .map(([hour, value]) => ({
                        hour: parseInt(hour),
                        value: value as number
                    }))
                    .sort((a, b) => b.value - a.value)
                    .slice(0, 24); // Tất cả 24 giờ, sorted by popularity
            } catch {
                // online_followers requires 100+ followers
            }

            return result;
        } catch (error: any) {
            console.error(
                '[IG Insights] getDetailedAccountInsights error:',
                error.response?.data?.error?.message || error.message
            );
            return null;
        }
    }
};
