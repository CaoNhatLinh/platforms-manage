export const API_VERSIONS = {
  META: 'v24.0',
  GOOGLE_BUSINESS: 'v4',
  FACEBOOK_OAUTH: 'v18.0'
} as const;

const BASE_URLS = {
  META_GRAPH: 'https://graph.facebook.com',
  META_VIDEO: 'https://graph-video.facebook.com',
  FACEBOOK_OAUTH: 'https://www.facebook.com',
  GOOGLE_OAUTH: 'https://oauth2.googleapis.com',
  GOOGLE_ACCOUNTS: 'https://accounts.google.com',
  GOOGLE_BUSINESS: 'https://mybusiness.googleapis.com',
  GOOGLE_BUSINESS_ACCOUNT: 'https://mybusinessaccountmanagement.googleapis.com',
  GOOGLE_BUSINESS_INFO: 'https://mybusinessbusinessinformation.googleapis.com',
  GOOGLE_API: 'https://www.googleapis.com',
  ITUNES: 'https://itunes.apple.com'
} as const;

export const META_GRAPH_API = {
  BASE_URL: `${BASE_URLS.META_GRAPH}/${API_VERSIONS.META}`,
  VIDEO_URL: `${BASE_URLS.META_VIDEO}/${API_VERSIONS.META}`
} as const;

export const FACEBOOK_OAUTH = {
  DIALOG_URL: `${BASE_URLS.FACEBOOK_OAUTH}/${API_VERSIONS.FACEBOOK_OAUTH}/dialog/oauth`
} as const;

export const GOOGLE_API = {
  OAUTH_URL: BASE_URLS.GOOGLE_OAUTH,
  AUTH_URL: `${BASE_URLS.GOOGLE_ACCOUNTS}/o/oauth2/v2/auth`,
  BUSINESS_URL: `${BASE_URLS.GOOGLE_BUSINESS}/${API_VERSIONS.GOOGLE_BUSINESS}`,
  BUSINESS_ACCOUNT_URL: `${BASE_URLS.GOOGLE_BUSINESS_ACCOUNT}/v1/accounts`,
  BUSINESS_INFO_URL: `${BASE_URLS.GOOGLE_BUSINESS_INFO}/v1`,
  SCOPES: {
    BUSINESS_MANAGE: `${BASE_URLS.GOOGLE_API}/auth/business.manage`,
    USER_EMAIL: `${BASE_URLS.GOOGLE_API}/auth/userinfo.email`,
    USER_PROFILE: `${BASE_URLS.GOOGLE_API}/auth/userinfo.profile`
  }
} as const;

export const EXTERNAL_API = {
  ITUNES_SEARCH: `${BASE_URLS.ITUNES}/search`
} as const;

export const GEMINI_WORKER = {
  BASE_URL: process.env.GEMINI_WORKER_URL || 'http://localhost:8787',
  SECRET: process.env.GEMINI_WORKER_SECRET || ''
} as const;



export const INSTAGRAM_PATTERNS = {
  IG_USER_ID_REGEX: /^17\d{15,}$/,
  isLikelyIgUserId: (id: string): boolean => /^17\d{15,}$/.test(id)
} as const;