export const METRIC_MAPPING = {
  views: {
    facebook: ['page_media_view', 'page_video_views'],
    instagram: ['page_media_view', 'views'],
    tiktok: ['view_count', 'video_views'],
  },
  interactions: {
    facebook: ['page_post_engagements', 'page_total_actions'],
    instagram: ['page_post_engagements', 'total_interactions'],
    tiktok: ['engagement'], // Pre-calculated sum in getAccountInsights()
  },
  visits: {
    facebook: ['page_views_total'],
    instagram: ['page_views_total', 'profile_views'],
    tiktok: ['profile_views'],
  },
  follows: {
    facebook: ['page_daily_follows_unique', 'page_follows'],
    instagram: ['page_follows', 'followers_count'],
    tiktok: ['follower_count'],
  },
  viewers: {
    facebook: ['page_impressions_unique', 'page_posts_impressions'],
    instagram: ['page_impressions_unique', 'reach'],
    tiktok: ['view_count'],
  },
  linkClicks: {
    facebook: ['post_clicks', 'post_clicks_by_type'],
    instagram: ['profile_links_taps', 'website_clicks'],
    tiktok: ['share_count'],
  },
  reach: {
    facebook: ['page_impressions_unique'],
    instagram: ['reach'],
    tiktok: ['view_count'],
  },
  profileTaps: {
    facebook: ['post_clicks'],
    instagram: ['profile_links_taps'],
    tiktok: ['profile_views'],
  },
} as const;
export const PERIOD_CONFIG = {
  facebook: {
    supported: ['day', 'week', 'days_28'] as const,
    default: 'day' as const,
    metricPeriods: {
      page_media_view: ['day', 'week', 'days_28'],
      page_post_engagements: ['day', 'week', 'days_28'],
      page_total_actions: ['day', 'week', 'days_28'],
      page_views_total: ['day'],
      page_daily_follows_unique: ['day', 'week', 'days_28'],
      page_follows: ['day'],
      post_clicks: ['lifetime'],
      post_clicks_by_type: ['lifetime'],
    },
  },
  instagram: {
    supported: ['day'] as const,
    default: 'day' as const,
    metricPeriods: {
      views: ['day'],
      reach: ['day'],
      engagement: ['day'],
      profile_views: ['day'],
    },
  },
  tiktok: {
    supported: ['day'] as const,
    default: 'day' as const,
    metricPeriods: {
      view_count: ['day'],
      like_count: ['day'],
      comment_count: ['day'],
      share_count: ['day'],
    },
  },
} as const;
export const IG_METRIC_TYPES = {
  TIME_SERIES: ['reach'] as const,
  TOTAL_VALUE_ONLY: [
    'views',
    'total_interactions',
    'likes',
    'comments',
    'shares',
    'saved',
    'replies',
    'profile_views',
    'accounts_engaged',
    'follows_and_unfollows',
  ] as const,
} as const;
export const IG_CHUNKING_STEPS = {
  UNDER_14_DAYS: 1, // Daily chunks
  UNDER_30_DAYS: 1, // Daily chunks (was 3, caused mismatch)
  OVER_30_DAYS: 1, // Daily chunks (was 7, caused mismatch)
} as const;
export const IG_BREAKDOWNS = {
  views: ['follower_type', 'media_product_type'] as const,
  reach: ['media_product_type', 'follow_type'] as const,
  total_interactions: ['media_product_type'] as const,
  likes: ['media_product_type'] as const,
  comments: ['media_product_type'] as const,
  shares: ['media_product_type'] as const,
  saved: ['media_product_type'] as const,
  profile_links_taps: ['contact_button_type'] as const,
  follows_and_unfollows: ['follow_type'] as const,
} as const;
export const IG_REQUIREMENTS = {
  MIN_FOLLOWERS_FOR_DEMOGRAPHICS: 100,
  DATA_DELAY_HOURS: 48,
  DATA_RETENTION_YEARS: 2,
  ONLY_PERIOD: 'day' as const,
} as const;

export const TAB_METRICS_BY_PLATFORM = {
  facebook: {
    overview: {
      metrics: ['views', 'interactions', 'visits', 'follows'] as const,
      needsChartData: false,
      needsTrend: true,
    },
    results: {
      metrics: ['views', 'viewers', 'interactions', 'linkClicks', 'visits', 'follows'] as const,
      needsChartData: true,
      needsTrend: true,
    },
    content: {
      metrics: ['views', 'interactions'] as const,
      needsChartData: true,
      needsTrend: true,
    },
  },
  instagram: {
    overview: {
      metrics: ['views', 'reach', 'interactions', 'follows'] as const,
      needsChartData: false,
      needsTrend: true,
    },
    results: {
      metrics: ['views', 'reach', 'interactions', 'profileTaps', 'follows'] as const,
      needsChartData: true,
      needsTrend: true,
    },
    content: {
      metrics: ['views', 'interactions'] as const,
      needsChartData: true,
      needsTrend: true,
    },
  },
  tiktok: {
    overview: {
      metrics: ['views', 'interactions', 'visits', 'follows'] as const,
      needsChartData: false,
      needsTrend: true,
    },
    results: {
      metrics: ['views', 'viewers', 'interactions', 'linkClicks', 'visits', 'follows'] as const,
      needsChartData: true,
      needsTrend: true,
    },
    content: {
      metrics: ['views', 'interactions'] as const,
      needsChartData: true,
      needsTrend: true,
    },
  },
} as const;

export const TAB_METRICS = TAB_METRICS_BY_PLATFORM.facebook;

export const CONTENT_TYPES = {
  facebook: {
    all: 'all',
    posts: 'posts',
    reels: 'reels',
    stories: 'stories',
  },
  instagram: {
    all: 'all',
    posts: ['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM'],
    reels: ['REELS'],
    stories: ['STORY'],
  },
  tiktok: {
    all: 'all',
    posts: ['VIDEO'],
    reels: ['VIDEO'],
    stories: [],
  },
} as const;

export type Platform = 'facebook' | 'instagram' | 'tiktok';
export type StandardMetric = keyof typeof METRIC_MAPPING;
export type Period = 'day' | 'week' | 'days_28';
export type Tab = keyof typeof TAB_METRICS;
export type ContentType = 'all' | 'posts' | 'reels' | 'stories';

export const getPlatformMetrics = (
  platform: Platform,
  standardMetric: StandardMetric
): string[] => {
  const metrics = METRIC_MAPPING[standardMetric]?.[platform];
  return metrics ? [...metrics] : [];
};

export const getPrimaryMetric = (platform: Platform, standardMetric: StandardMetric): string => {
  const metrics = getPlatformMetrics(platform, standardMetric);
  return metrics[0] || standardMetric;
};

export const isPeriodSupported = (platform: Platform, period: Period): boolean => {
  return (PERIOD_CONFIG[platform].supported as readonly string[]).includes(period);
};

export const getDefaultPeriod = (platform: Platform): Period => {
  return PERIOD_CONFIG[platform].default;
};

export const getTabMetricsList = (tab: Tab): readonly StandardMetric[] => {
  return TAB_METRICS[tab].metrics;
};

export const tabNeedsChartData = (tab: Tab): boolean => {
  return TAB_METRICS[tab].needsChartData;
};

export const getTabMetricsByPlatform = (platform: Platform, tab: Tab) =>
  TAB_METRICS_BY_PLATFORM[platform]?.[tab] || TAB_METRICS[tab];

export const isIgTimeSeriesMetric = (metric: string): boolean =>
  (IG_METRIC_TYPES.TIME_SERIES as readonly string[]).includes(metric);

export const isIgTotalValueOnlyMetric = (metric: string): boolean =>
  (IG_METRIC_TYPES.TOTAL_VALUE_ONLY as readonly string[]).includes(metric);

export const getIgChunkingStep = (daysDiff: number): number => {
  if (daysDiff <= 14) {
    return IG_CHUNKING_STEPS.UNDER_14_DAYS;
  }
  if (daysDiff <= 30) {
    return IG_CHUNKING_STEPS.UNDER_30_DAYS;
  }
  return IG_CHUNKING_STEPS.OVER_30_DAYS;
};

export const getIgBreakdowns = (metric: string): readonly string[] | undefined =>
  IG_BREAKDOWNS[metric as keyof typeof IG_BREAKDOWNS];
