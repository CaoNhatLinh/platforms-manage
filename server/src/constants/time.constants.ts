/**
 * Time Constants
 * Centralized time-related constants
 */
export const MIN_SCHEDULE_DELAY_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_SCHEDULE_DAYS = 30; // 30 days
export const MAX_SCHEDULE_DELAY_MS = MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000;
export const FACEBOOK_TOKEN_EXPIRY_DAYS = 60;
export const GOOGLE_TOKEN_EXPIRY_HOURS = 1;
export const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 minutes before expiry
export const AVATAR_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const FFMPEG_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
export const API_REQUEST_TIMEOUT_MS = 30 * 1000; // 30 seconds

/**
 * Calculate minimum schedule time from now
 */
export function getMinScheduleTime(): Date {
  return new Date(Date.now() + MIN_SCHEDULE_DELAY_MS);
}

/**
 * Calculate maximum schedule time from now
 */
export function getMaxScheduleTime(): Date {
  return new Date(Date.now() + MAX_SCHEDULE_DELAY_MS);
}

/**
 * Validate schedule time is within allowed range
 */
export function isValidScheduleTime(scheduleTime: Date): { valid: boolean; error?: string } {
  const now = Date.now();
  const scheduleMs = scheduleTime.getTime();

  if (scheduleMs < now + MIN_SCHEDULE_DELAY_MS) {
    return {
      valid: false,
      error: `Schedule time must be at least 10 minutes from now`,
    };
  }

  if (scheduleMs > now + MAX_SCHEDULE_DELAY_MS) {
    return {
      valid: false,
      error: `Schedule time must be within ${MAX_SCHEDULE_DAYS} days from now`,
    };
  }

  return { valid: true };
}
