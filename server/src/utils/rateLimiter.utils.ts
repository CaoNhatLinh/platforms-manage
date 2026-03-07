
import { Platform } from '../types/platform/base/response.types';

import { createLogger, ILogger } from './logger';

const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MILLISECONDS_PER_MINUTE = SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;
const MILLISECONDS_PER_HOUR = MINUTES_PER_HOUR * MILLISECONDS_PER_MINUTE;

export interface PlatformRateLimit {
  requestsPerHour: number;
  requestsPerMinute: number;
  postsPerDay: number;
}

export const PLATFORM_RATE_LIMITS: Record<Platform, PlatformRateLimit> = {
  facebook: {
    requestsPerHour: 200,
    requestsPerMinute: 60,
    postsPerDay: 25,
  },
  instagram: {
    requestsPerHour: 200,
    requestsPerMinute: 60,
    postsPerDay: 25,
  },
  tiktok: {
    requestsPerHour: 100,
    requestsPerMinute: 30,
    postsPerDay: 10,
  },
  google: {
    requestsPerHour: 100,
    requestsPerMinute: 20,
    postsPerDay: 10,
  },
};

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number; // Seconds
}

interface WindowEntry {
  timestamps: number[];
  dailyPosts: number;
  dailyPostsReset: number;
}

export class PlatformRateLimiter {
  private readonly windows: Map<string, WindowEntry> = new Map();
  private readonly logger: ILogger;

  constructor(logger?: ILogger) {
    this.logger = logger ?? createLogger('RateLimiter');
  }
  checkLimit(platform: Platform, accountId: string, isPost = false): RateLimitResult {
    const key = `${platform}:${accountId}`;
    const limits = PLATFORM_RATE_LIMITS[platform];
    const now = Date.now();
    const hourAgo = now - MILLISECONDS_PER_HOUR;
    const minuteAgo = now - MILLISECONDS_PER_MINUTE;
    const dayStart = new Date().setHours(0, 0, 0, 0);
    let entry = this.windows.get(key);
    if (entry === null || entry === undefined) {
      entry = {
        timestamps: [],
        dailyPosts: 0,
        dailyPostsReset: dayStart,
      };
      this.windows.set(key, entry);
    }
    if (entry.dailyPostsReset < dayStart) {
      entry.dailyPosts = 0;
      entry.dailyPostsReset = dayStart;
    }
    entry.timestamps = entry.timestamps.filter((t) => t > hourAgo);
    if (entry.timestamps.length >= limits.requestsPerHour) {
      const oldestRequest = entry.timestamps[0];
      const resetAt = new Date(oldestRequest + MILLISECONDS_PER_HOUR);
      const retryAfter = Math.ceil((resetAt.getTime() - now) / MILLISECONDS_PER_SECOND);

      this.logger.warn('Hourly rate limit exceeded', {
        requestId: 'rate-limiter',
        businessId: accountId,
        platform,
        action: 'checkHourlyLimit',
        metadata: {
          current: entry.timestamps.length,
          limit: limits.requestsPerHour,
        },
      });

      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter,
      };
    }
    const minuteCount = entry.timestamps.filter((t) => t > minuteAgo).length;
    if (minuteCount >= limits.requestsPerMinute) {
      const resetAt = new Date(now + MILLISECONDS_PER_MINUTE);

      this.logger.warn('Minute rate limit exceeded', {
        requestId: 'rate-limiter',
        businessId: accountId,
        platform,
        action: 'checkMinuteLimit',
        metadata: {
          current: minuteCount,
          limit: limits.requestsPerMinute,
        },
      });

      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: 60,
      };
    }
    if (isPost && entry.dailyPosts >= limits.postsPerDay) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      const retryAfter = Math.ceil((tomorrow.getTime() - now) / MILLISECONDS_PER_SECOND);

      this.logger.warn('Daily post limit exceeded', {
        requestId: 'rate-limiter',
        businessId: accountId,
        platform,
        action: 'checkDailyLimit',
        metadata: {
          current: entry.dailyPosts,
          limit: limits.postsPerDay,
        },
      });

      return {
        allowed: false,
        remaining: 0,
        resetAt: tomorrow,
        retryAfter,
      };
    }

    return {
      allowed: true,
      remaining: limits.requestsPerHour - entry.timestamps.length,
      resetAt: new Date(now + MILLISECONDS_PER_HOUR),
    };
  }
  recordRequest(platform: Platform, accountId: string, isPost = false): void {
    const key = `${platform}:${accountId}`;
    const now = Date.now();

    let entry = this.windows.get(key);
    if (!entry) {
      entry = {
        timestamps: [],
        dailyPosts: 0,
        dailyPostsReset: new Date().setHours(0, 0, 0, 0),
      };
      this.windows.set(key, entry);
    }

    entry.timestamps.push(now);

    if (isPost) {
      entry.dailyPosts++;
    }
  }
  getRemainingRequests(platform: Platform, accountId: string): number {
    const result = this.checkLimit(platform, accountId);
    return result.remaining;
  }
  getStats(
    platform: Platform,
    accountId: string
  ): {
    requestsPerHour: { used: number; limit: number };
    postsPerDay: { used: number; limit: number };
  } {
    const key = `${platform}:${accountId}`;
    const limits = PLATFORM_RATE_LIMITS[platform];
    const hourAgo = Date.now() - MILLISECONDS_PER_HOUR;

    const entry = this.windows.get(key);
    const hourlyUsed = entry ? entry.timestamps.filter((t) => t > hourAgo).length : 0;
    const dailyPosts = entry?.dailyPosts || 0;

    return {
      requestsPerHour: {
        used: hourlyUsed,
        limit: limits.requestsPerHour,
      },
      postsPerDay: {
        used: dailyPosts,
        limit: limits.postsPerDay,
      },
    };
  }
  clear(platform: Platform, accountId: string): void {
    const key = `${platform}:${accountId}`;
    this.windows.delete(key);
  }
  clearAll(): void {
    this.windows.clear();
  }
}

export const platformRateLimiter = new PlatformRateLimiter();
