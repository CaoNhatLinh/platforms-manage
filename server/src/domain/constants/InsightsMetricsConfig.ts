const FACEBOOK_PAGE_METRICS = {
  DAY_METRICS: [
    'page_media_view',
    'page_views_total',
    'page_post_engagements',
    'page_video_views',
    'page_video_view_time',
    'page_follows',
  ] as const,
  PERIOD_METRICS: ['page_impressions_unique'] as const,
  BREAKDOWN_METRICS: {
    views_by_source: 'page_views_by_profile_tab_total',
  } as const,
  LABELS: {
    page_media_view: 'Views',
    page_post_engagements: 'Engagement',
    page_video_views: '3s Video Views',
    page_video_view_time: 'Watch Time',
    page_impressions_unique: 'Reach',
    page_follows: 'Followers',
    page_daily_follows_unique: 'New Followers',
    page_daily_unfollows_unique: 'Unfollows',
  } as const,
  UNITS: {
    page_media_view: 'views',
    page_post_engagements: 'interactions',
    page_video_views: 'views',
    page_video_view_time: 'milliseconds',
    page_impressions_unique: 'people',
    page_follows: 'followers',
  } as const,
} as const;

const CONTENT_TYPE_CONFIG = {
  image: { label: 'Photo', icon: 'image' },
  video: { label: 'Video', icon: 'video' },
  text: { label: 'Text', icon: 'text' },
  link: { label: 'Link', icon: 'link' },
  reel: { label: 'Reel', icon: 'video' },
  story: { label: 'Story', icon: 'circle' },
} as const;

const INSTAGRAM_METRICS = {
  ACCOUNT_METRICS: [
    'impressions',
    'reach',
    'profile_views',
    'website_clicks',
    'email_contacts',
    'follower_count',
  ] as const,
  MEDIA_METRICS: [
    'impressions',
    'reach',
    'engagement',
    'saved',
    'video_views',
    'likes',
    'comments',
    'shares',
  ] as const,
  LABELS: {
    impressions: 'Impressions',
    reach: 'Reach',
    profile_views: 'Profile Views',
    engagement: 'Engagement',
    saved: 'Saves',
    video_views: 'Video Views',
    follower_count: 'Followers',
  } as const,
} as const;

const INSIGHTS_PERIODS = {
  DAY: 'day',
  WEEK: 'week',
  DAYS_28: 'days_28',
  LIFETIME: 'lifetime',
} as const;

const AGGREGATION_METHODS = {
  SUM: 'sum',
  MAX: 'max',
  LATEST: 'latest',
  AVERAGE: 'average',
} as const;

const DATE_FORMATS = {
  CHART: 'dd-MM',
  ISO: 'yyyy-MM-dd',
  DISPLAY: 'DD/MM/YYYY',
} as const;

const INSIGHTS_LIMITS = {
  MAX_PERIOD_DAYS: 365,
  MAX_TOP_CONTENT: 50,
  DEFAULT_TOP_CONTENT: 10,
  BATCH_SIZE: 50,
} as const;

const getMetricLabel = (metricName: string): string => {
  return (
    FACEBOOK_PAGE_METRICS.LABELS[metricName as keyof typeof FACEBOOK_PAGE_METRICS.LABELS] ||
    INSTAGRAM_METRICS.LABELS[metricName as keyof typeof INSTAGRAM_METRICS.LABELS] ||
    metricName
  );
};

const getContentTypeConfig = (type: string) => {
  return (
    CONTENT_TYPE_CONFIG[type as keyof typeof CONTENT_TYPE_CONFIG] || {
      label: type,
      icon: 'file',
    }
  );
};

export {
  AGGREGATION_METHODS,
  CONTENT_TYPE_CONFIG,
  DATE_FORMATS,
  FACEBOOK_PAGE_METRICS,
  INSIGHTS_LIMITS,
  INSIGHTS_PERIODS,
  INSTAGRAM_METRICS,
  getContentTypeConfig,
  getMetricLabel,
};
