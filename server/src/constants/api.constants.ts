import { config } from '@config/app.config';

// Safely access config properties to avoid circular initialization issues during module load
const apiVersions = config?.apiVersions || {
  meta: 'v24.0',
  googleBusiness: 'v4',
};

const baseUrls = config?.baseUrls || {
  metaGraph: 'https://graph.facebook.com',
  metaVideo: 'https://graph-video.facebook.com',
  googleOAuth: 'https://oauth2.googleapis.com',
  googleUserInfo: 'https://www.googleapis.com',
  googleBusiness: 'https://mybusiness.googleapis.com',
  tiktokApi: 'https://open.tiktokapis.com',
};

export const API_VERSIONS = {
  META: apiVersions.meta,
  GOOGLE_BUSINESS: apiVersions.googleBusiness,
  FACEBOOK_OAUTH: apiVersions.meta,
} as const;

const BASE_URLS = {
  META_GRAPH: baseUrls.metaGraph,
  META_VIDEO: baseUrls.metaVideo,
  FACEBOOK_OAUTH: 'https://www.facebook.com',
  GOOGLE_OAUTH: baseUrls.googleOAuth,
  GOOGLE_ACCOUNTS: 'https://accounts.google.com',
  GOOGLE_USERINFO: baseUrls.googleUserInfo,
  GOOGLE_BUSINESS: baseUrls.googleBusiness,
  ITUNES: 'https://itunes.apple.com',
} as const;

export const META_GRAPH_API = {
  BASE_URL: `${BASE_URLS.META_GRAPH}/${API_VERSIONS.META}`,
  RAW_BASE_URL: BASE_URLS.META_GRAPH,
  VIDEO_URL: `${BASE_URLS.META_VIDEO}/${API_VERSIONS.META}`,
} as const;

export const FACEBOOK_OAUTH = {
  DIALOG_URL: `${BASE_URLS.FACEBOOK_OAUTH}/${API_VERSIONS.FACEBOOK_OAUTH}/dialog/oauth`,
} as const;

export const GOOGLE_API = {
  OAUTH_URL: `${BASE_URLS.GOOGLE_OAUTH}/token`,
  USERINFO_URL: `${BASE_URLS.GOOGLE_USERINFO}/oauth2/v2/userinfo`,
  TOKENINFO_URL: `${BASE_URLS.GOOGLE_USERINFO}/oauth2/v3/tokeninfo`,
  AUTH_URL: `${BASE_URLS.GOOGLE_ACCOUNTS}/o/oauth2/v2/auth`,
  BUSINESS_URL: `${BASE_URLS.GOOGLE_BUSINESS}/${API_VERSIONS.GOOGLE_BUSINESS}`,
  BUSINESS_ACCOUNT_URL: `${BASE_URLS.GOOGLE_BUSINESS}/v1/accounts`,
  BUSINESS_INFO_URL: `${BASE_URLS.GOOGLE_BUSINESS}/v1`,
  SCOPES: {
    BUSINESS_MANAGE: `https://www.googleapis.com/auth/business.manage`,
    USER_EMAIL: `https://www.googleapis.com/auth/userinfo.email`,
    USER_PROFILE: `https://www.googleapis.com/auth/userinfo.profile`,
  },
} as const;

export const EXTERNAL_API = {
  ITUNES_SEARCH: `${BASE_URLS.ITUNES}/search`,
} as const;

export const GEMINI_WORKER = {
  BASE_URL: config?.geminiWorkerUrl || 'http://localhost:8787',
  SECRET: config?.geminiWorkerSecret || '',
} as const;

export const TIKTOK_API = {
  BASE_URL: baseUrls.tiktokApi,
  AUTH_URL: 'https://www.tiktok.com/v2/auth/authorize/',
  OAUTH_URL: `${baseUrls.tiktokApi}/v2/oauth/token/`,
  USER_INFO_URL: `${baseUrls.tiktokApi}/v2/user/info/`,
  SCOPES: {
    USER_INFO: 'user.info.basic',
    VIDEO_LIST: 'video.list',
    VIDEO_PUBLISH: 'video.publish',
    VIDEO_UPLOAD: 'video.upload',
  },
} as const;

export const INSTAGRAM_PATTERNS = {
  IG_USER_ID_REGEX: /^17\d{15,}$/,
  isLikelyIgUserId: (id: string): boolean => /^17\d{15,}$/.test(id),
} as const;
