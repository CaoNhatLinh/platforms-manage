import { META_GRAPH_API } from '../../../../constants';

export const IG_CONSTANTS = {
  PREFIX: 'ig_',
  STORY_PREFIX: 'story_',
  API_URL: META_GRAPH_API.BASE_URL,
  MAX_CAPTION_LENGTH: 2200,
  MEDIA_TYPES: {
    IMAGE: 'IMAGE',
    VIDEO: 'VIDEO',
    CAROUSEL_ALBUM: 'CAROUSEL_ALBUM',
  },
  PRODUCT_TYPES: {
    FEED: 'FEED',
    REELS: 'REELS',
    STORY: 'STORY',
  },
  STATUS: {
    PUBLISHED: 'PUBLISHED',
  },
} as const;
