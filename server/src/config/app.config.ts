import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  env: process.env.NODE_ENV || 'development',
  version: process.env.APP_VERSION || '1.0.0',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  serverUrl: process.env.SERVER_URL || 'http://localhost:5000',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiWorkerUrl: process.env.GEMINI_WORKER_URL || '',
  geminiWorkerSecret: process.env.GEMINI_WORKER_SECRET || '',
  stabilityApiKey: process.env.STABILITY_API_KEY || '',

  facebookAppId: process.env.FACEBOOK_APP_ID || '',
  facebookAppSecret: process.env.FACEBOOK_APP_SECRET || '',
  facebookRedirectUri:
    process.env.FACEBOOK_REDIRECT_URI ||
    'http://localhost:5000/api/accounts/auth/facebook/callback',

  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/accounts/auth/google/callback',
  tiktokClientKey: process.env.TIKTOK_CLIENT_KEY || '',
  tiktokClientSecret: process.env.TIKTOK_CLIENT_SECRET || '',
  tiktokRedirectUri:
    process.env.TIKTOK_REDIRECT_URI || 'http://localhost:5000/api/accounts/auth/tiktok/callback',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  apiVersions: {
    meta: process.env.META_API_VERSION || 'v24.0',
    googleBusiness: process.env.GOOGLE_BUSINESS_API_VERSION || 'v4',
  },
  baseUrls: {
    metaGraph: process.env.META_GRAPH_URL || 'https://graph.facebook.com',
    metaVideo: process.env.META_VIDEO_URL || 'https://graph-video.facebook.com',
    googleOAuth: process.env.GOOGLE_OAUTH_URL || 'https://oauth2.googleapis.com',
    googleUserInfo: process.env.GOOGLE_USERINFO_URL || 'https://www.googleapis.com',
    googleBusiness: process.env.GOOGLE_BUSINESS_URL || 'https://mybusiness.googleapis.com',
    tiktokApi: process.env.TIKTOK_API_URL || 'https://open.tiktokapis.com',
  },
};
