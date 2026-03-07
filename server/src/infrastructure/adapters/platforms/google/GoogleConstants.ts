import { GOOGLE_API } from '../../../../constants/api.constants';

export const GOOGLE_CONSTANTS = {
  PREFIX: 'google_',
  API_URL: GOOGLE_API.BUSINESS_URL,

  MAX_CAPTION_LENGTH: 1500,
  MAX_MEDIA_ITEMS: 10,
  STATUS: {
    PUBLISHED: 'PUBLISHED',
  },
} as const;
