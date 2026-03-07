import { API_VERSIONS } from '@constants';

export const FB_CONSTANTS = {
  PREFIX: 'fb_',
  STORY_PREFIX: 'story_',
  URL_VERSION: API_VERSIONS.META,

  MAX_CONTENT_LENGTH: 63206,
  MAX_SCHEDULE_DAYS: 30,
  STATUS: {
    PUBLISHED: 'PUBLISHED',
    SCHEDULED: 'SCHEDULED',
  },
} as const;

export const INSIGHT_CAPABILITIES = {
  FACEBOOK_POST: ['post_impressions_unique', 'post_clicks', 'post_media_view'],
  FACEBOOK_STORY: ['impressions', 'reach', 'replies', 'exits', 'taps_forward', 'taps_back'],
} as const;
