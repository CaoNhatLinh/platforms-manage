
import rateLimit from 'express-rate-limit';
const SECONDS_PER_MINUTE = 60;
const MILLISECONDS_PER_SECOND = 1000;
const MINUTES_PER_QUARTER_HOUR = 15;

const TIME_CONSTANTS = {
  SECOND: MILLISECONDS_PER_SECOND,
  MINUTE: SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND,
  QUARTER_HOUR: MINUTES_PER_QUARTER_HOUR * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND,
  HOUR: SECONDS_PER_MINUTE * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND,
} as const;

const RATE_LIMITS = {
  API_MAX_REQUESTS: 1000,
  AUTH_MAX_ATTEMPTS: 100,
  INSIGHTS_MAX_REQUESTS: 30,
  UPLOAD_MAX_REQUESTS: 50,
} as const;

const RETRY_MESSAGES = {
  FIFTEEN_MINUTES: '15 minutes',
  ONE_HOUR: '1 hour',
} as const;
export const apiLimiter = rateLimit({
  windowMs: TIME_CONSTANTS.QUARTER_HOUR, // 15 minutes
  max: RATE_LIMITS.API_MAX_REQUESTS, // Max 1000 requests per window (Relaxed)
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: RETRY_MESSAGES.FIFTEEN_MINUTES,
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    return req.path === '/health' || req.path === '/api/health';
  },
});
export const authLimiter = rateLimit({
  windowMs: TIME_CONSTANTS.HOUR, // 1 hour
  max: RATE_LIMITS.AUTH_MAX_ATTEMPTS, // Max 100 login attempts (Relaxed)
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: RETRY_MESSAGES.ONE_HOUR,
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
});
export const insightsLimiter = rateLimit({
  windowMs: TIME_CONSTANTS.QUARTER_HOUR,
  max: RATE_LIMITS.INSIGHTS_MAX_REQUESTS,
  message: {
    error: 'Too many insights requests, please try again later.',
    retryAfter: RETRY_MESSAGES.FIFTEEN_MINUTES,
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => {
    return process.env.NODE_ENV === 'development';
  },
});
export const uploadLimiter = rateLimit({
  windowMs: TIME_CONSTANTS.QUARTER_HOUR,
  max: RATE_LIMITS.UPLOAD_MAX_REQUESTS,
  message: {
    error: 'Too many upload requests, please try again later.',
    retryAfter: RETRY_MESSAGES.FIFTEEN_MINUTES,
  },
  standardHeaders: true,
  legacyHeaders: false,
});
