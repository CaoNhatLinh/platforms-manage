/**
 * Facebook Insights Service
 * Graph API v20+
 */

import axios from 'axios';
import { BASE_URL } from './common';

export const facebookInsightsService = {

    /**
     * Lấy engagement metrics của post
     */
    getPostEngagement: async (postId: string, accessToken: string) => {
        try {
            const fields = [
                'message',
                'created_time',
                'full_picture',
                'from{id,name,picture}',
                'comments.summary(true)',
                'reactions.summary(true)',
                'shares'
            ].join(',');

            const res = await axios.get(`${BASE_URL}/${postId}`, {
                params: { access_token: accessToken, fields }
            });

            const d = res.data;

            return {
                totalReactions: d.reactions?.summary?.total_count ?? 0,
                totalComments: d.comments?.summary?.total_count ?? 0,
                totalShares: d.shares?.count ?? 0,
                createdAt: d.created_time,
                content: d.message ?? '',
                thumbnailUrl: d.full_picture,
                author: d.from && {
                    id: d.from.id,
                    name: d.from.name,
                    picture: d.from.picture?.data?.url
                }
            };
        } catch (e: any) {
            console.error('[FB] getPostEngagement:', e.response?.data?.error?.message || e.message);
            return null;
        }
    },

    getPostInsights: async (postId: string, accessToken: string) => {
        try {
            const metrics = [
                'post_media_view',           // Views (thay thế post_impressions)
                'post_clicks',               // Total clicks
                'post_reactions_by_type_total'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${postId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics,
                    period: 'lifetime'
                }
            });

            const rawInsights: Record<string, any> = {};
            for (const item of response.data?.data ?? []) {
                rawInsights[item.name] = item.values?.[0]?.value ?? 0;
            }

            // Log chỉ khi có data
            if (Object.keys(rawInsights).length > 0) {
                console.log('[FB insights] Retrieved metrics:', Object.keys(rawInsights).join(', '));
            }

            if (Object.keys(rawInsights).length === 0) {
                console.log('[FB] No insights data available for this post');
                return null;
            }

            // Return structured object
            return {
                views: rawInsights['post_media_view'] || 0,
                post_clicks: rawInsights['post_clicks'] || 0,
                reactionsBreakdown: rawInsights['post_reactions_by_type_total'] || {}
            };
        } catch (error: any) {
            const errorMsg = error.response?.data?.error?.message || error.message;
            console.log('[FB] getPostInsights error:', errorMsg);
            return null;
        }
    },

    /**
     * Lấy chi tiết insights của post với tách biệt view vs reach
     * view = post_media_view (số lần nội dung hiển thị)
     * reach = post_impressions_unique (số người xem duy nhất) - fallback nếu post_media_view không có
     */
    getPostInsightsExtended: async (postId: string, accessToken: string) => {
        try {
            const metrics = [
                'post_media_view',              // Luọt xem (thay theẽ impressions)
                'post_clicks',                   // Tổng clicks
                'post_clicks_by_type',           // Chi tiết clicks
                'post_reactions_like_total',     // Like
                'post_reactions_love_total',     // Love
                'post_reactions_wow_total',      // Wow
                'post_reactions_haha_total',     // Haha
                'post_reactions_sorry_total',    // Sad
                'post_reactions_anger_total',    // Angry
                'post_reactions_by_type_total'   // Tổng hợp reactions
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${postId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics,
                    period: 'lifetime'
                }
            });

            const rawInsights: Record<string, any> = {};
            for (const item of response.data?.data ?? []) {
                rawInsights[item.name] = item.values?.[0]?.value ?? 0;
            }

            // Map to structured response
            return {
                views: rawInsights['post_media_view'] || 0,
                clicks: rawInsights['post_clicks'] || 0,
                clicksBreakdown: rawInsights['post_clicks_by_type'] || {},
                reactions: {
                    like: rawInsights['post_reactions_like_total'] || 0,
                    love: rawInsights['post_reactions_love_total'] || 0,
                    wow: rawInsights['post_reactions_wow_total'] || 0,
                    haha: rawInsights['post_reactions_haha_total'] || 0,
                    sad: rawInsights['post_reactions_sorry_total'] || 0,
                    angry: rawInsights['post_reactions_anger_total'] || 0,
                    total: Object.values(rawInsights['post_reactions_by_type_total'] || {}).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0)
                },
                raw: rawInsights
            };
        } catch (error: any) {
            console.error('[FB] getPostInsightsExtended error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Lấy comments
     */
    getPostComments: async (postId: string, accessToken: string, limit = 50) => {
        try {
            const res = await axios.get(`${BASE_URL}/${postId}/comments`, {
                params: {
                    access_token: accessToken,
                    limit,
                    fields: 'id,message,created_time,from{id,name,picture},like_count,comment_count'
                }
            });
            return res.data?.data ?? [];
        } catch (e: any) {
            console.error('[FB] getPostComments:', e.response?.data?.error?.message || e.message);
            return [];
        }
    },

    /**
     * Lấy reactions breakdown
     */
    getPostReactionsBreakdown: async (postId: string, accessToken: string) => {
        const types = ['LIKE', 'LOVE', 'CARE', 'HAHA', 'WOW', 'SAD', 'ANGRY'];
        const result: Record<string, number> = {};

        for (const type of types) {
            const res = await axios.get(`${BASE_URL}/${postId}/reactions`, {
                params: {
                    access_token: accessToken,
                    type,
                    summary: 'total_count',
                    limit: 0
                }
            });
            result[type.toLowerCase()] = res.data?.summary?.total_count ?? 0;
        }

        return result;
    },

    /**
     * Video insights (VIDEO OBJECT ONLY)
     */
    getVideoInsights: async (videoId: string, accessToken: string) => {
        try {
            const metrics = [
                'total_video_views',
                'total_video_10s_views',
                'total_video_complete_views',
                'total_video_avg_time_watched'
            ].join(',');

            const res = await axios.get(`${BASE_URL}/${videoId}/video_insights`, {
                params: { metric: metrics, access_token: accessToken }
            });

            const insights: Record<string, number> = {};
            for (const i of res.data?.data ?? []) {
                insights[i.name] = i.values?.[0]?.value ?? 0;
            }

            return insights;
        } catch (e: any) {
            console.error('[FB] getVideoInsights:', e.response?.data?.error?.message || e.message);
            return null;
        }
    },

    /**
     * Lấy Page-level insights với trends và chart data
     * Endpoint: GET /{page_id}/insights
     * Trả về: totals, dailyValues (cho chart), trends (% thay đổi so với period trước)
     */
    getPageInsights: async (
        pageId: string,
        accessToken: string,
        period: 'day' | 'week' | 'days_28' = 'days_28',
        customMetrics?: string[]
    ) => {
        try {
            // Updated metrics
            // Include page_impressions_unique for reach - still works despite deprecation warning (Nov 2025)
            const defaultMetrics = [
                'page_impressions_unique',  // Reach (unique users who saw page content)
                'page_follows',             // Followers count
                'page_post_engagements',    // Total engagements
                'page_video_views',
                'page_daily_follows_unique',
                'page_daily_unfollows_unique'
            ];

            const metrics = customMetrics || defaultMetrics;
            const validMetrics = metrics.join(',');

            console.log('[FB Insights] Fetching for:', pageId, 'period:', period, 'metrics:', validMetrics);

            // Fetch current period data
            const response = await axios.get(`${BASE_URL}/${pageId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: validMetrics,
                    period: period
                }
            });

            // DEBUG: Log raw API response
            console.log('[FB Insights] API returned', response.data?.data?.length || 0, 'metrics:',
                response.data?.data?.map((item: any) => item.name).join(', '));

            const result: Record<string, any> = {
                totals: {},
                dailyValues: {},
                trends: {}
            };

            // Calculate days for date range
            const periodDays = period === 'day' ? 1 : period === 'week' ? 7 : 28;
            const now = new Date();
            const previousStart = new Date(now);
            previousStart.setDate(previousStart.getDate() - (periodDays * 2));
            const previousEnd = new Date(now);
            previousEnd.setDate(previousEnd.getDate() - periodDays);

            // Fetch previous period for trend comparison
            let previousData: Record<string, number> = {};
            try {
                const prevResponse = await axios.get(`${BASE_URL}/${pageId}/insights`, {
                    params: {
                        access_token: accessToken,
                        metric: validMetrics,
                        period: period,
                        since: Math.floor(previousStart.getTime() / 1000),
                        until: Math.floor(previousEnd.getTime() / 1000)
                    }
                });

                for (const item of prevResponse.data?.data ?? []) {
                    const values = item.values || [];
                    let total = 0;
                    for (const v of values) {
                        total += v.value || 0;
                    }
                    previousData[item.name] = total;
                }
            } catch (e) {
                console.log('[FB] Could not fetch previous period data for trend');
            }

            for (const item of response.data?.data ?? []) {
                const values = item.values || [];
                const metricName = item.name;

                if (values.length > 0) {
                    // Tính tổng current period
                    let total = 0;
                    const dailyData: Array<{ date: string; value: number }> = [];

                    for (const v of values) {
                        total += v.value || 0;
                        dailyData.push({
                            date: v.end_time,
                            value: v.value || 0
                        });
                    }
                    result.totals[metricName] = total;
                    result.dailyValues[metricName] = dailyData;

                    // Tính % trend so với period trước
                    const prevTotal = previousData[metricName] || 0;
                    if (prevTotal > 0) {
                        const change = ((total - prevTotal) / prevTotal) * 100;
                        result.trends[metricName] = Math.round(change);
                    } else {
                        result.trends[metricName] = total > 0 ? 100 : 0;
                    }
                }
            }

            console.log('[FB] Got insights with trends:', Object.keys(result.totals));
            return result;
        } catch (error: any) {
            console.error('[FB] getPageInsights error:', error.response?.data?.error?.message || error.message);
            return null;

        }
    },

    /**
     * Video Analytics: views, unique viewers, 30s views, completion rate
     */
    getVideoAnalytics: async (pageId: string, accessToken: string, period: 'day' | 'week' | 'days_28' = 'days_28') => {
        try {
            const metrics = [
                'page_video_views',
                'page_video_views_unique',
                'page_video_complete_views_30s',
                'page_video_views_organic',
                'page_video_views_paid'
            ].join(',');

            const response = await axios.get(`${BASE_URL}/${pageId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics,
                    period: period
                }
            });

            const result: Record<string, number> = {};
            for (const item of response.data?.data ?? []) {
                const values = item.values || [];
                result[item.name] = values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
            }

            // Tính completion rate
            const completionRate = result.page_video_views > 0
                ? Math.round((result.page_video_complete_views_30s / result.page_video_views) * 100)
                : 0;

            return {
                totalViews: result.page_video_views || 0,
                uniqueViewers: result.page_video_views_unique || 0,
                views30s: result.page_video_complete_views_30s || 0,
                organicViews: result.page_video_views_organic || 0,
                paidViews: result.page_video_views_paid || 0,
                completionRate
            };
        } catch (error: any) {
            console.error('[FB] getVideoAnalytics error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Audience Growth: new followers, unfollows, net growth
     */
    getAudienceGrowth: async (pageId: string, accessToken: string, period: 'day' | 'week' | 'days_28' = 'days_28') => {
        try {
            // Only use valid daily metrics - page_follows was causing invalid metric error
            const metrics = [
                'page_daily_follows_unique',
                'page_daily_unfollows_unique'
            ].join(',');

            console.log('[FB] Fetching audience growth for:', pageId, 'metrics:', metrics);

            const response = await axios.get(`${BASE_URL}/${pageId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: metrics,
                    period: 'day' // Luôn lấy daily để có thể tính chart
                }
            });

            let totalAdds = 0;
            let totalRemoves = 0;
            const dailyData: Array<{ date: string; adds: number; removes: number; net: number }> = [];

            for (const item of response.data?.data ?? []) {
                const values = item.values || [];

                // Match new metric names
                if (item.name === 'page_daily_follows_unique') {
                    for (const v of values) {
                        const date = v.end_time;
                        totalAdds += v.value || 0;
                        const existing = dailyData.find(d => d.date === date);
                        if (existing) {
                            existing.adds = v.value || 0;
                            existing.net = existing.adds - existing.removes;
                        } else {
                            dailyData.push({ date, adds: v.value || 0, removes: 0, net: v.value || 0 });
                        }
                    }
                }

                if (item.name === 'page_daily_unfollows_unique') {
                    for (const v of values) {
                        const date = v.end_time;
                        totalRemoves += v.value || 0;
                        const existing = dailyData.find(d => d.date === date);
                        if (existing) {
                            existing.removes = v.value || 0;
                            existing.net = existing.adds - existing.removes;
                        } else {
                            dailyData.push({ date, adds: 0, removes: v.value || 0, net: -(v.value || 0) });
                        }
                    }
                }
            }

            // Sort by date
            dailyData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

            return {
                newFollowers: totalAdds,
                unfollows: totalRemoves,
                netGrowth: totalAdds - totalRemoves,
                dailyData: dailyData.map(d => ({
                    date: new Date(d.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
                    adds: d.adds,
                    removes: d.removes,
                    net: d.net
                }))
            };
        } catch (error: any) {
            console.error('[FB] getAudienceGrowth error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    },

    /**
     * Lấy Page insights với nhiều periods
     * Trả về data cho day, week, và days_28
     */
    getPageInsightsExtended: async (pageId: string, accessToken: string) => {
        const periods: Array<'day' | 'week' | 'days_28'> = ['day', 'week', 'days_28'];
        const result: Record<string, Record<string, any>> = {};

        for (const period of periods) {
            const insights = await facebookInsightsService.getPageInsights(pageId, accessToken, period);
            result[period] = insights || {};
        }

        // Thêm page_follows (lifetime metric)
        try {
            const followsResponse = await axios.get(`${BASE_URL}/${pageId}/insights`, {
                params: {
                    access_token: accessToken,
                    metric: 'page_follows',
                    period: 'day'
                }
            });

            const followsData = followsResponse.data?.data?.[0];
            if (followsData?.values?.length) {
                result.lifetime = {
                    page_follows: followsData.values[followsData.values.length - 1]?.value || 0
                };
            }
        } catch (e: any) {
            console.error('[FB] page_follows error:', e.response?.data?.error?.message);
        }

        return result;
    },

    /**
     * Lấy Page overview (basic info + insights)
     */
    getPageOverview: async (pageId: string, accessToken: string) => {
        try {
            // Get basic page info
            const pageFields = 'id,name,followers_count,fan_count,about,picture{url}';
            const pageResponse = await axios.get(`${BASE_URL}/${pageId}`, {
                params: { access_token: accessToken, fields: pageFields }
            });

            const pageData = pageResponse.data;

            // Get insights
            const insights = await facebookInsightsService.getPageInsights(pageId, accessToken, 'days_28');

            return {
                id: pageData.id,
                name: pageData.name,
                picture: pageData.picture?.data?.url,
                followers: pageData.followers_count || pageData.fan_count || 0,
                about: pageData.about,
                insights: insights || {
                    page_impressions_unique: 0,
                    page_post_engagements: 0,
                    page_video_views: 0
                }
            };
        } catch (error: any) {
            console.error('[FB] getPageOverview error:', error.response?.data?.error?.message || error.message);
            return null;
        }
    }
};

