/**
 * Platform Constants
 * Platform names, limits, and configurations
 */

export const PLATFORM_NAMES = {
  FACEBOOK: 'facebook',
  INSTAGRAM: 'instagram',
  GOOGLE: 'google',
  TIKTOK: 'tiktok',
} as const;

/**
 * Platform Configuration
 * Centralized platform metadata for consistent platform handling
 */
export const PLATFORM_CONFIG = {
  facebook: {
    id: 'facebook',
    provider: 'facebook_page',
    name: 'Facebook',
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
  },
  instagram: {
    id: 'instagram',
    provider: 'instagram_business',
    name: 'Instagram',
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
  },
  tiktok: {
    id: 'tiktok',
    provider: 'tiktok_business',
    name: 'TikTok',
    supportsReel: true,
    supportsStory: false,
    supportsCarousel: true,
    supportsVideo: true,
  },
  google: {
    id: 'google',
    provider: 'google_business',
    name: 'Google Business',
    supportsReel: false,
    supportsStory: false,
    supportsCarousel: false,
    supportsVideo: false,
  },
} as const;

export type PlatformId = keyof typeof PLATFORM_CONFIG;
export type ProviderType = (typeof PLATFORM_CONFIG)[PlatformId]['provider'];

/**
 * Get platform ID from provider string
 */
export const getPlatformIdFromProvider = (provider: string): PlatformId => {
  const entry = Object.entries(PLATFORM_CONFIG).find(([_, config]) => config.provider === provider);
  return (entry?.[0] as PlatformId) || 'facebook';
};

/**
 * Get provider from platform ID
 */
export const getProviderFromPlatformId = (platformId: string): ProviderType => {
  const config = PLATFORM_CONFIG[platformId as PlatformId];
  return config ? config.provider : 'facebook_page';
};

/**
 * Get platform configuration
 */
export const getPlatformConfig = (platformId: string) => {
  return PLATFORM_CONFIG[platformId as PlatformId] || PLATFORM_CONFIG.facebook;
};

export const POST_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'published',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  PUBLISHED: 'published',
  SCHEDULED: 'scheduled',
  DRAFT: 'draft',
} as const;

export const MEDIA_LIMITS = {
  facebook: {
    post: {
      maxImages: 10,
      maxVideos: 1,
      maxVideoSize: 10 * 1024 * 1024 * 1024, // 10GB
      maxImageSize: 4 * 1024 * 1024, // 4MB
    },
    story: {
      maxDuration: 60, // Seconds
    },
  },
  instagram: {
    post: {
      maxItems: 10,
      minItems: 1,
    },
    reel: {
      minDuration: 3, // Seconds
      maxDuration: 90, // Seconds
    },
    story: {
      maxDuration: 60, // Seconds
    },
  },
  tiktok: {
    video: {
      maxSize: 4 * 1024 * 1024 * 1024, // 4GB
      minDuration: 3,
      maxDuration: 600, // 10 minutes
    },
  },
} as const;

export const COLLECTIONS = {
  USERS: 'users',
  DRAFTS: 'drafts',
  SOCIAL_ACCOUNTS: 'social_accounts',
  POSTS: 'posts',
  SCHEDULED_STORIES: 'scheduled_stories',
} as const;

export type PlatformName = (typeof PLATFORM_NAMES)[keyof typeof PLATFORM_NAMES];
export type PostStatusType = (typeof POST_STATUS)[keyof typeof POST_STATUS];

/**
 * All supported platforms as array (for validation)
 */
export const SUPPORTED_PLATFORMS = Object.values(PLATFORM_NAMES);

/**
 * Platform ID prefixes for native post detection
 * Used to route delete/update operations to correct platform
 */
export const PLATFORM_ID_PREFIXES = [
  { prefix: 'fb_', platformName: PLATFORM_NAMES.FACEBOOK },
  { prefix: 'ig_', platformName: PLATFORM_NAMES.INSTAGRAM },
  { prefix: 'tiktok_', platformName: PLATFORM_NAMES.TIKTOK },
  { prefix: 'google_', platformName: PLATFORM_NAMES.GOOGLE },
] as const;

/**
 * Check if platform is valid
 */
export const isValidPlatform = (platform: string): platform is PlatformName => {
  return SUPPORTED_PLATFORMS.includes(platform as PlatformName);
};
