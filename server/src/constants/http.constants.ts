/**
 * HTTP Constants
 * HTTP status codes and error messages
 */

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Unauthorized',
  INVALID_TOKEN: 'Unauthorized: Invalid token',
  NO_TOKEN_PROVIDED: 'Unauthorized: No token provided',
  FORBIDDEN: 'Forbidden',
  USER_NOT_FOUND: 'User not found',
  POST_NOT_FOUND: 'Post not found',
  NO_PAGE_FOUND: 'Page/Account not found or not authorized',
  NO_INSTAGRAM_ACCOUNT: 'No Instagram Business Account linked',
  VALIDATION_ERROR: 'Validation error',
  AT_LEAST_ONE_TARGET_REQUIRED: 'At least one target account is required',
  MESSAGE_REQUIRED: 'Message is required',
  ACCESS_TOKEN_REQUIRED: 'Access Token is required',
  FACEBOOK_ACCESS_TOKEN_REQUIRED: 'Facebook Access Token is required',
  USER_ACCESS_TOKEN_REQUIRED: 'User Access Token is required',
  PAGE_ACCESS_TOKEN_REQUIRED: 'Page access token is required',
  PAGE_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED: 'pageId and pageAccessToken are required',
  IMAGE_URL_OR_FILE_REQUIRED: 'Image URL or File is required',
  FILE_SIZE_AND_PAGE_ACCESS_TOKEN_REQUIRED: 'fileSize and pageAccessToken are required',
  UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED:
    'uploadSessionId and pageAccessToken are required',
  EITHER_IMAGE_OR_VIDEO_URL_REQUIRED: 'Either imageUrl or videoUrl is required',
  NO_CONTENT: 'No content for this platform',
  INSTAGRAM_REQUIRES_MEDIA: 'Instagram requires at least one media item',
  FACEBOOK_MIXED_MEDIA: 'Facebook does not support mixing photos and videos',
  PLATFORM_NOT_SUPPORTED: 'Platform not supported',
  SCHEDULE_TIME_TOO_SOON: 'Schedule time must be at least 10 minutes from now',
  NO_VALID_ACCOUNTS: 'No valid accounts found',
  TIKTOK_ACCESS_TOKEN_INVALID: 'TikTok access token is invalid or expired',
  TIKTOK_SCOPE_NOT_AUTHORIZED: 'TikTok scope not authorized (video.upload or video.publish)',
  TIKTOK_RATE_LIMIT_EXCEEDED: 'TikTok API rate limit exceeded',
  TIKTOK_INVALID_PUBLISH_ID: 'TikTok publish_id does not exist',
  TIKTOK_TOKEN_NOT_AUTHORIZED: 'Access token not authorized for this publish_id',
  TIKTOK_INTERNAL_ERROR: 'TikTok server error. Try again later',
  TIKTOK_UNAUDITED_CLIENT: 'Unaudited app can only post to private TikTok accounts',
  TIKTOK_FILE_FORMAT_FAILED: 'Unsupported media format',
  TIKTOK_DURATION_FAILED: 'Video does not meet duration restrictions',
  TIKTOK_FRAME_RATE_FAILED: 'Unsupported frame rate',
  TIKTOK_PICTURE_SIZE_FAILED: 'Unsupported picture size',
  TIKTOK_VIDEO_PULL_FAILED: 'Failed to download video from URL',
  TIKTOK_PHOTO_PULL_FAILED: 'Failed to download photo from URL',
  TIKTOK_PUBLISH_CANCELLED: 'Publish was cancelled',
  TIKTOK_AUTH_REMOVED: 'TikTok creator removed app access',
  TIKTOK_SPAM_TOO_MANY_POSTS: 'Too many posts in 24 hours via API',
  TIKTOK_SPAM_USER_BANNED: 'Creator banned from posting',
  TIKTOK_SPAM_RISK_TEXT: 'Description text has risky or spammy content',
  TIKTOK_SPAM_RISK: 'Publishing request is risky',
  PUBLISH_FAILED: 'Failed to publish',
  INTERNAL_SERVER_ERROR: 'Internal Server Error',
} as const;

/**
 * TikTok Post Status Constants
 */
export const TIKTOK_POST_STATUS = {
  PROCESSING_UPLOAD: 'PROCESSING_UPLOAD',
  PROCESSING_DOWNLOAD: 'PROCESSING_DOWNLOAD',
  SEND_TO_USER_INBOX: 'SEND_TO_USER_INBOX',
  PUBLISH_COMPLETE: 'PUBLISH_COMPLETE',
  FAILED: 'FAILED',
} as const;

/**
 * TikTok Fail Reason Codes (for mapping API responses)
 */
export const TIKTOK_FAIL_REASONS = {
  file_format_check_failed: ERROR_MESSAGES.TIKTOK_FILE_FORMAT_FAILED,
  duration_check_failed: ERROR_MESSAGES.TIKTOK_DURATION_FAILED,
  frame_rate_check_failed: ERROR_MESSAGES.TIKTOK_FRAME_RATE_FAILED,
  picture_size_check_failed: ERROR_MESSAGES.TIKTOK_PICTURE_SIZE_FAILED,
  internal: ERROR_MESSAGES.TIKTOK_INTERNAL_ERROR,
  video_pull_failed: ERROR_MESSAGES.TIKTOK_VIDEO_PULL_FAILED,
  photo_pull_failed: ERROR_MESSAGES.TIKTOK_PHOTO_PULL_FAILED,
  publish_cancelled: ERROR_MESSAGES.TIKTOK_PUBLISH_CANCELLED,
  auth_removed: ERROR_MESSAGES.TIKTOK_AUTH_REMOVED,
  spam_risk_too_many_posts: ERROR_MESSAGES.TIKTOK_SPAM_TOO_MANY_POSTS,
  spam_risk_user_banned_from_posting: ERROR_MESSAGES.TIKTOK_SPAM_USER_BANNED,
  spam_risk_text: ERROR_MESSAGES.TIKTOK_SPAM_RISK_TEXT,
  spam_risk: ERROR_MESSAGES.TIKTOK_SPAM_RISK,
} as const;
