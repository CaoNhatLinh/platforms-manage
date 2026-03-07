import { TIKTOK_API } from '../../../../constants/api.constants';

export const TIKTOK_CONSTANTS = {
  PREFIX: 'tiktok_',
  API_URL: `${TIKTOK_API.BASE_URL}/v2`,

  STATUS: {
    PUBLISHED: 'PUBLISHED',
  },
} as const;
