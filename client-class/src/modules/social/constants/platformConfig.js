import { FaFacebook, FaInstagram, FaTiktok } from 'react-icons/fa';
import { SiGoogle } from 'react-icons/si';

export const PLATFORM_CONFIG = {
  facebook: {
    id: 'facebook',
    provider: 'facebook_page',
    providerAliases: ['facebook_page', 'facebook'],
    name: 'Facebook',
    color: '#1877F2',
    bgClass: 'bg-blue-500',
    bgGradient: 'bg-blue-500',
    borderClass: 'border-blue-200',
    hoverBorderClass: 'hover:border-blue-400',
    compactBgClass: 'bg-blue-50',
    textClass: 'text-blue-600',
    icon: FaFacebook,
    iconPath: '/icons/facebook.svg',
    supportsLink: true,
    supportsMixedMedia: false,
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
    supportedContentTypes: ['post', 'reel', 'story'],
    supportsPreview: true,
    preview: { defaultUser: 'Facebook User', darkMode: false },
    limits: { max: 100, min: 0 }
  },
  instagram: {
    id: 'instagram',
    provider: 'instagram_business',
    providerAliases: ['instagram_business'],
    name: 'Instagram',
    color: '#E4405F',
    bgClass: 'bg-pink-500',
    bgGradient: 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500',
    borderClass: 'border-pink-200',
    hoverBorderClass: 'hover:border-pink-400',
    compactBgClass: 'bg-gradient-to-r from-pink-50 to-purple-50',
    textClass: 'text-pink-600',
    icon: FaInstagram,
    iconPath: '/icons/instagram.svg',
    supportsLink: false,
    supportsMixedMedia: true,
    supportsReel: true,
    supportsStory: true,
    supportsCarousel: true,
    supportsVideo: true,
    supportedContentTypes: ['post', 'reel', 'story'],
    supportsPreview: true,
    preview: { defaultUser: 'Instagram User', darkMode: false },
    limits: { max: 10, min: 1 }
  },
  tiktok: {
    id: 'tiktok',
    provider: 'tiktok_business',
    providerAliases: ['tiktok_business', 'tiktok', 'tiktok_personal'],
    name: 'TikTok',
    color: '#000000',
    bgClass: 'bg-black',
    bgGradient: 'bg-black',
    borderClass: 'border-gray-200',
    hoverBorderClass: 'hover:border-gray-400',
    compactBgClass: 'bg-gray-50',
    textClass: 'text-black',
    icon: FaTiktok,
    iconPath: '/icons/tiktok.svg',
    supportsLink: false,
    supportsMixedMedia: false,
    supportsReel: true,
    supportsStory: false,
    supportsCarousel: true,
    supportsVideo: true,
    supportedContentTypes: ['reel'],
    supportsPreview: true,
    preview: { defaultUser: 'TikTok User', darkMode: true },
    limits: { max: 35, min: 1 }
  },
  google: {
    id: 'google',
    provider: 'google_business',
    providerAliases: ['google_business'],
    name: 'Google Business',
    color: '#4285F4',
    bgClass: 'bg-blue-600',
    bgGradient: 'bg-blue-600',
    borderClass: 'border-blue-200',
    hoverBorderClass: 'hover:border-blue-400',
    compactBgClass: 'bg-blue-50',
    textClass: 'text-blue-600',
    icon: SiGoogle,
    iconPath: '/icons/google.svg',
    supportsLink: true,
    supportsMixedMedia: true,
    supportsReel: false,
    supportsStory: false,
    supportsCarousel: false,
    supportsVideo: false,
    supportedContentTypes: ['post'],
    supportsPreview: false,
    preview: { defaultUser: 'Google Business', darkMode: false },
    limits: { max: 10, min: 0 }
  },
};

export const getPlatformConfig = (platformOrProvider) => {
  if (!platformOrProvider) return PLATFORM_CONFIG.facebook;

  const key = Array.isArray(platformOrProvider) ? platformOrProvider[0] : platformOrProvider;

  if (PLATFORM_CONFIG[key]) {
    return PLATFORM_CONFIG[key];
  }

  const byProvider = Object.values(PLATFORM_CONFIG).find(
    config => config.provider === key
  );
  if (byProvider) return byProvider;

  return PLATFORM_CONFIG.facebook;
};

export const getPlatformIdFromProvider = (provider) => {
  const entry = Object.values(PLATFORM_CONFIG).find(
    config => config.provider === provider || config.providerAliases?.includes(provider)
  );
  return entry ? entry.id : 'facebook';
};

export const getProviderFromPlatformId = (platformId) => {
  const config = PLATFORM_CONFIG[platformId];
  return config ? config.provider : 'facebook_page';
};

export const getAllPlatforms = () => Object.values(PLATFORM_CONFIG);

export const getAllPlatformIds = () => Object.keys(PLATFORM_CONFIG);

export const getPlatformsWithFeature = (feature) => {
  return Object.values(PLATFORM_CONFIG).filter(config => config[feature]);
};

/** Build a provider → platformId lookup from PLATFORM_CONFIG */
export const PROVIDER_TO_PLATFORM = Object.fromEntries(
  Object.values(PLATFORM_CONFIG).flatMap(config =>
    (config.providerAliases || [config.provider]).map(alias => [alias, config.id])
  )
);

/** Platform filter list — [{id, label}] for all platforms */
export const PLATFORM_FILTER_LIST = Object.values(PLATFORM_CONFIG).map(
  config => ({ id: config.id, label: config.name })
);

/** Platforms that support preview — [{id, label}] */
export const PLATFORM_PREVIEW_TABS = Object.values(PLATFORM_CONFIG)
  .filter(config => config.supportsPreview)
  .map(config => ({ id: config.id, label: config.name }));

/** Platform preview config lookup — { platformId: { provider, defaultUser, darkMode } } */
export const PLATFORM_PREVIEW_CONFIG = Object.fromEntries(
  Object.values(PLATFORM_CONFIG).map(config => [
    config.id,
    { provider: config.provider, ...config.preview }
  ])
);

/** Get platforms supporting a content type (post/reel/story) */
export const getPlatformsByContentType = (contentType) => {
  return Object.values(PLATFORM_CONFIG).filter(
    config => config.supportedContentTypes.includes(contentType)
  );
};

/** All platform tabs with leading "Original" — e.g. for post composer */
export const PLATFORM_TABS = [
  { id: 'original', label: 'Original' },
  ...Object.values(PLATFORM_CONFIG).map(c => ({ id: c.id, label: c.name })),
];

/** Map platformId → selection state key (e.g. facebook → selectedFacebook) */
export const PLATFORM_SELECTION_KEYS = Object.fromEntries(
  Object.keys(PLATFORM_CONFIG).map(id => [id, `selected${id.charAt(0).toUpperCase()}${id.slice(1)}`])
);

/** Map provider → selection state key (e.g. facebook_page → selectedFacebook) */
export const PROVIDER_TO_SELECTION_KEY = Object.fromEntries(
  Object.values(PLATFORM_CONFIG).map(config => [
    config.provider,
    `selected${config.id.charAt(0).toUpperCase()}${config.id.slice(1)}`
  ])
);

/** Build tabs for a content type (reel/story/post) with optional Original + Scheduled */
export const getContentTypeTabs = (contentType, { includeOriginal = true, includeScheduled = false } = {}) => {
  const platformTabs = getPlatformsByContentType(contentType).map(c => ({ id: c.id, label: c.name }));
  return [
    ...(includeOriginal ? [{ id: 'original', label: 'Original Draft' }] : []),
    ...platformTabs,
    ...(includeScheduled ? [{ id: 'scheduled', label: 'Scheduled' }] : []),
  ];
};

export const POST_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'published',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  PUBLISHED: 'published',
  SCHEDULED: 'scheduled',
  DRAFT: 'draft'
};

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
