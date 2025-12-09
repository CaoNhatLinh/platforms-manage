export const COLLECTIONS = {
  USERS: 'users',
  DRAFTS: 'drafts',
  SOCIAL_ACCOUNTS: 'social_accounts'
} as const;


export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const;


export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Unauthorized',
  INVALID_TOKEN: 'Unauthorized: Invalid token',
  NO_TOKEN_PROVIDED: 'Unauthorized: No token provided',
  USER_NOT_FOUND: 'User not found',
  POST_NOT_FOUND: 'Post not found',
  NO_PAGE_FOUND: 'Page/Account not found or not authorized',
  FORBIDDEN: 'Forbidden',
  INTERNAL_SERVER_ERROR: 'Internal Server Error',
  PUBLISH_FAILED: 'Failed to publish',
  AT_LEAST_ONE_TARGET_REQUIRED: 'At least one target account is required',
  MESSAGE_REQUIRED: 'Message is required',
  ACCESS_TOKEN_REQUIRED: 'Access Token is required',
  FACEBOOK_ACCESS_TOKEN_REQUIRED: 'Facebook Access Token is required',
  USER_ACCESS_TOKEN_REQUIRED: 'User Access Token is required',
  PAGE_ACCESS_TOKEN_REQUIRED: 'Page access token is required',
  PAGE_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED: 'pageId and pageAccessToken are required',
  IMAGE_URL_OR_FILE_REQUIRED: 'Image URL or File is required',
  FILE_SIZE_AND_PAGE_ACCESS_TOKEN_REQUIRED: 'fileSize and pageAccessToken are required',
  UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED: 'uploadSessionId and pageAccessToken are required',
  EITHER_IMAGE_OR_VIDEO_URL_REQUIRED: 'Either imageUrl or videoUrl is required',
  NO_INSTAGRAM_ACCOUNT: 'No Instagram Business Account linked',
  NO_CONTENT: 'No content for this platform',
  INSTAGRAM_REQUIRES_MEDIA: 'Instagram requires at least one media item',
  FACEBOOK_MIXED_MEDIA: 'Facebook does not support mixing photos and videos'
} as const;


export const PLATFORM_NAMES = {
  FACEBOOK: 'facebook',
  INSTAGRAM: 'instagram',
  GOOGLE: 'google'
} as const;


export const POST_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
  PUBLISHED: 'PUBLISHED',
  SCHEDULED: 'SCHEDULED',
  DRAFT: 'DRAFT'
} as const;


export const MEDIA_LIMITS = {
  instagram: { max: 10, min: 1 }
} as const;


export * from './api.constants';