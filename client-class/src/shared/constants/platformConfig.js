

import { FaFacebook, FaInstagram, FaTiktok } from 'react-icons/fa';
import { SiGoogle } from 'react-icons/si';

export const PLATFORM_CONFIG = {
  facebook: {
    id: 'facebook',
    provider: 'facebook_page',
    name: 'Facebook',
    color: '#1877F2',
    bgClass: 'bg-blue-500',
    bgGradient: 'bg-blue-500',
    borderClass: 'border-blue-200',
    hoverBorderClass: 'hover:border-blue-400',
    compactBgClass: 'bg-blue-50',
    textClass: 'text-blue-600',
    icon: FaFacebook,
    supportsLink: true,
    supportsMixedMedia: false,
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
    limits: { max: 100, min: 0 }
  },
  instagram: {
    id: 'instagram',
    provider: 'instagram_business',
    name: 'Instagram',
    color: '#E4405F',
    bgClass: 'bg-pink-500',
    bgGradient: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500',
    borderClass: 'border-pink-200',
    hoverBorderClass: 'hover:border-pink-400',
    compactBgClass: 'bg-gradient-to-r from-pink-50 to-purple-50',
    textClass: 'text-pink-600',
    icon: FaInstagram,
    supportsLink: false,
    supportsMixedMedia: true,
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
    limits: { max: 10, min: 1 }
  },
  tiktok: {
    id: 'tiktok',
    provider: 'tiktok_business',
    name: 'TikTok',
    color: '#000000',
    bgClass: 'bg-black',
    bgGradient: 'bg-black',
    borderClass: 'border-gray-200',
    hoverBorderClass: 'hover:border-gray-400',
    compactBgClass: 'bg-gray-50',
    textClass: 'text-black',
    icon: FaTiktok,
    supportsLink: false,
    supportsMixedMedia: false,
    supportsReel: true,
    supportsStory: false,
    supportsCarousel: true,
    supportsVideo: true,
    limits: { max: 35, min: 1 }
  },
  google: {
    id: 'google',
    provider: 'google_business',
    name: 'Google Business',
    color: '#4285F4',
    bgClass: 'bg-blue-600',
    bgGradient: 'bg-blue-600',
    borderClass: 'border-blue-200',
    hoverBorderClass: 'hover:border-blue-400',
    compactBgClass: 'bg-blue-50',
    textClass: 'text-blue-600',
    icon: SiGoogle,
    supportsLink: true,
    supportsMixedMedia: true,
    supportsReel: false,
    supportsStory: false,
    supportsCarousel: false,
    supportsVideo: false,
    limits: { max: 10, min: 0 }
  },
};

/**
 * Get platform config by platform ID or provider
 */
export const getPlatformConfig = (platformOrProvider) => {
  if (!platformOrProvider) return PLATFORM_CONFIG.facebook;

  // Handle array (take first item)
  const key = Array.isArray(platformOrProvider) ? platformOrProvider[0] : platformOrProvider;

  // Direct match
  if (PLATFORM_CONFIG[key]) {
    return PLATFORM_CONFIG[key];
  }

  // Match by provider
  const byProvider = Object.values(PLATFORM_CONFIG).find(
    config => config.provider === key
  );
  if (byProvider) return byProvider;

  // Default fallback
  return PLATFORM_CONFIG.facebook;
};

/**
 * Get platform ID from provider string
 */
export const getPlatformIdFromProvider = (provider) => {
  if (provider === 'facebook_page') return 'facebook';
  if (provider === 'instagram_business') return 'instagram';
  if (provider === 'google_business') return 'google';
  if (provider === 'tiktok_business') return 'tiktok';
  return 'facebook';
};

/**
 * Get provider from platform ID
 */
export const getProviderFromPlatformId = (platformId) => {
  const config = PLATFORM_CONFIG[platformId];
  return config ? config.provider : 'facebook_page';
};

/**
 * Get all platforms as array
 */
export const getAllPlatforms = () => Object.values(PLATFORM_CONFIG);

/**
 * Get supported platforms for specific feature
 */
export const getPlatformsWithFeature = (feature) => {
  return Object.values(PLATFORM_CONFIG).filter(config => config[feature]);
};

/**
 * Platform tabs for UI components
 */
export const PLATFORM_TABS = [
  { id: 'original', label: 'Original' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'google', label: 'Google' }
];

/**
 * Post status constants
 */
export const POST_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'published',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  PUBLISHED: 'published',
  SCHEDULED: 'scheduled',
  DRAFT: 'draft'
};

/**
 * Content types for different platforms
 */
export const CONTENT_TYPES = {
  facebook: {
    all: 'all',
    posts: 'posts',
    reels: 'reels',
    stories: 'stories'
  },
  instagram: {
    all: 'all',
    posts: ['IMAGE', 'VIDEO', 'CAROUSEL_ALBUM'],
    reels: ['REELS'],
    stories: ['STORY']
  },
  tiktok: {
    all: 'all',
    posts: ['VIDEO'],
    reels: ['VIDEO'],
    stories: []
  },
  google: {
    all: 'all',
    posts: ['IMAGE', 'VIDEO'],
    reels: [],
    stories: []
  }
};
