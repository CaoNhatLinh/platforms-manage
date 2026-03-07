import { MS_PER_DAY } from '../constants/time';

export const DATE_PRESETS = {
    last_7_days: {
        label: 'Last 7 days',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 7);
            return { start, end };
        }
    },
    last_14_days: {
        label: 'Last 14 days',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 14);
            return { start, end };
        }
    },
    last_28_days: {
        label: 'Last 28 days',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 28);
            return { start, end };
        }
    },
    last_90_days: {
        label: 'Last 90 days',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 90);
            return { start, end };
        }
    },
    this_week: {
        label: 'This week',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            const day = start.getDay();
            const diff = start.getDate() - day + (day === 0 ? -6 : 1);
            start.setDate(diff);
            start.setHours(0, 0, 0, 0);
            return { start, end };
        }
    },
    last_week: {
        label: 'Last week',
        getDates: () => {
            const end = new Date();
            const start = new Date();
            const day = start.getDay();
            const diff = start.getDate() - day + (day === 0 ? -6 : 1) - 7;
            start.setDate(diff);
            start.setHours(0, 0, 0, 0);
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);
            return { start, end };
        }
    },
    this_month: {
        label: 'This month',
        getDates: () => {
            const end = new Date();
            const start = new Date(end.getFullYear(), end.getMonth(), 1);
            return { start, end };
        }
    },
    last_month: {
        label: 'Last month',
        getDates: () => {
            const now = new Date();
            const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const end = new Date(now.getFullYear(), now.getMonth(), 0);
            return { start, end };
        }
    }
};

export const PLATFORM_CONFIG = {
    facebook: {
        name: 'Facebook',
        maxDateRange: 90,
        periods: ['day', 'week', 'days_28', 'days_90'],

        presets: ['last_7_days', 'last_14_days', 'last_28_days', 'last_90_days', 'this_week', 'last_week', 'this_month', 'last_month'],

        metrics: {
            views: {
                api: 'page_media_view',
                label: 'Views',
                key: 'views',
                periods: ['day', 'week', 'days_28']
            },
            threeSecondViews: {
                api: 'page_video_views',
                label: '3-second views',
                key: 'threeSecondViews',
                periods: ['day', 'week', 'days_28']
            },
            reach: {
                api: 'page_media_view',
                label: 'Reach',
                key: 'reach',
                periods: ['day', 'week', 'days_28']
            },
            engagement: {
                api: 'page_post_engagements',
                label: 'Interactions',
                key: 'engagement',
                periods: ['day', 'week', 'days_28']
            },
            followers: {
                api: 'page_follows',
                label: 'Followers',
                key: 'followers',
                periods: ['day', 'week', 'days_28']
            }
        },

        features: {
            organicPaidBreakdown: true,
            reactionsBreakdown: true,
            videoWatchTime: true,
            shares: true,
            saves: false
        },

        contentTypes: ['status', 'photo', 'video', 'link', 'story']
    },

    instagram: {
        name: 'Instagram',
        maxDateRange: 30,
        periods: ['day'],

        presets: ['last_7_days', 'last_14_days', 'last_28_days', 'this_week', 'last_week'],

        metrics: {
            views: {
                api: 'views',
                key: 'views',
                label: 'Views',
                periods: ['day'],
                metricType: 'total_value',
                breakdowns: ['follower_type', 'media_product_type']
            },
            reach: {
                api: 'reach',
                key: 'reach',
                label: 'Accounts reached',
                periods: ['day'],
                metricType: 'time_series',
                breakdowns: ['media_product_type', 'follow_type']
            },
            followers: {
                api: 'follower_count',
                key: 'followers',
                label: 'Followers',
                periods: ['day'],
                metricType: 'total_value'
            },
            engagement: {
                api: 'total_interactions',
                key: 'engagement',
                label: 'Total interactions',
                periods: ['day'],
                metricType: 'total_value',
                breakdowns: ['media_product_type']
            },
            profileViews: {
                api: 'profile_views',
                key: 'profileViews',
                label: 'Profile views',
                periods: ['day'],
                metricType: 'total_value'
            },
            profileTaps: {
                api: 'profile_links_taps',
                key: 'profileTaps',
                label: 'Profile taps',
                periods: ['day'],
                metricType: 'total_value'
            }
        },

        features: {
            organicPaidBreakdown: false,
            reactionsBreakdown: false,
            videoWatchTime: false,
            shares: true,
            saves: true,
            followerBreakdown: true,
            contentTypeBreakdown: true
        },

        contentTypes: ['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM', 'REELS', 'STORY']
    }
};

export const TAB_METRICS = {
    facebook: {
        all: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'threeSecondViews', label: '3-second views', dataKey: 'threeSecondViews' },
            { key: 'oneMinuteViews', label: '1-minute views', dataKey: 'oneMinuteViews' },
            { key: 'engagement', label: 'Content interactions', dataKey: 'engagement' },
            { key: 'watchTime', label: 'Watch time', dataKey: 'watchTime', format: 'duration' }
        ],
        posts: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'engagement', label: 'Interactions', dataKey: 'engagement' }
        ],
        stories: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'engagement', label: 'Interactions', dataKey: 'engagement' }
        ],
        reels: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'watchTime', label: 'Watch time', dataKey: 'watchTime', format: 'duration' },
            { key: 'engagement', label: 'Interactions', dataKey: 'engagement' }
        ],
        live: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'engagement', label: 'Interactions', dataKey: 'engagement' }
        ]
    },
    instagram: {
        all: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'reach', label: 'Reach', dataKey: 'reach' },
            { key: 'interactions', label: 'Content interactions', dataKey: 'engagement' }
        ],
        posts: [
            { key: 'interactions', label: 'Interactions', dataKey: 'engagement' }
        ],
        stories: [
            { key: 'views', label: 'Views', dataKey: 'views' },
            { key: 'reach', label: 'Reach', dataKey: 'reach' }
        ]
    }
};

export const getTabMetrics = (platform, tab = 'all') => {
    return TAB_METRICS[platform]?.[tab] || TAB_METRICS[platform]?.all || [];
};

export const getAvailablePresets = (platform) => {
    const config = PLATFORM_CONFIG[platform];
    if (!config) return [];

    return config.presets.map(key => ({
        value: key,
        ...DATE_PRESETS[key]
    }));
};

export const validateDateRange = (start, end, platform) => {
    const config = PLATFORM_CONFIG[platform];
    if (!config) {
        return { valid: false, message: 'Invalid platform' };
    }

    const daysDiff = Math.floor((end - start) / MS_PER_DAY);

    if (daysDiff > config.maxDateRange) {
        return {
            valid: false,
            message: `Maximum ${config.maxDateRange} days allowed for ${config.name}`
        };
    }

    if (daysDiff < 0) {
        return { valid: false, message: 'End date must be after start date' };
    }

    return { valid: true };
};

export const getAvailableMetrics = (platform, period = 'day') => {
    const config = PLATFORM_CONFIG[platform];
    if (!config) return [];

    return Object.entries(config.metrics)
        .filter(([, metric]) => metric.periods.includes(period))
        .map(([key, metric]) => ({
            key,
            ...metric
        }));
};

export const hasFeature = (platform, feature) => {
    const config = PLATFORM_CONFIG[platform];
    return config?.features?.[feature] ?? false;
};

export const normalizeMetricKey = (apiMetric) => {
    const mappings = {
        page_impressions: 'views',
        page_post_engagements: 'interactions',
        page_fans: 'followers',
        reach: 'views',
        accounts_engaged: 'interactions',
        follower_count: 'followers'
    };

    return mappings[apiMetric] || apiMetric;
};

export default PLATFORM_CONFIG;
