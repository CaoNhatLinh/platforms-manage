
import { Platform } from '../types/platform/base/response.types';

import { getCircuitBreaker } from './circuitBreaker.utils';
import { createLogger, ILogger } from './logger';
import { platformRateLimiter } from './rateLimiter.utils';
import { withRetry, RetryOptions } from './retry.utils';

const logger: ILogger = createLogger('APIInterceptor');
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_INITIAL_DELAY = 1000;
const RATE_LIMIT_EXCEEDED_MESSAGE = 'Rate limit exceeded';

export interface InterceptorOptions {
  platform: Platform;
  accountId: string;
  isPost?: boolean;
  skipRateLimit?: boolean;
  skipCircuitBreaker?: boolean;
  skipRetry?: boolean;
  retryOptions?: Partial<RetryOptions>;
}

export interface InterceptedResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  rateLimitRemaining?: number;
  circuitState?: string;
  retryAttempts?: number;
}

export async function withApiInterceptor<T>(
  fn: () => Promise<T>,
  options: InterceptorOptions
): Promise<InterceptedResult<T>> {
  const startTime = Date.now();
  const { platform, accountId, isPost = false } = options;
  if (
    options.skipRateLimit === false ||
    options.skipRateLimit === null ||
    options.skipRateLimit === undefined
  ) {
    const rateLimit = platformRateLimiter.checkLimit(platform, accountId, isPost);

    if (!rateLimit.allowed) {
      logger.warn('Rate limit exceeded', {
        requestId: 'api-interceptor',
        businessId: accountId,
        platform,
        action: 'checkRateLimit',
        metadata: { retryAfter: rateLimit.retryAfter },
      });

      return {
        success: false,
        error: `${RATE_LIMIT_EXCEEDED_MESSAGE}. Retry after ${rateLimit.retryAfter}s`,
        rateLimitRemaining: 0,
      };
    }
  }
  const circuitBreaker = getCircuitBreaker(`api:${platform}`, {
    failureThreshold: 5,
    resetTimeout: 60000,
  });

  try {
    let result: T;
    if (
      options.skipCircuitBreaker === false ||
      options.skipCircuitBreaker === null ||
      options.skipCircuitBreaker === undefined
    ) {
      result = await circuitBreaker.execute(async () => {
        if (
          options.skipRetry === false ||
          options.skipRetry === null ||
          options.skipRetry === undefined
        ) {
          return withRetry(fn, {
            maxRetries: DEFAULT_MAX_RETRIES,
            initialDelay: DEFAULT_INITIAL_DELAY,
            ...options.retryOptions,
          });
        }
        return fn();
      });
    } else if (
      options.skipRetry === false ||
      options.skipRetry === null ||
      options.skipRetry === undefined
    ) {
      result = await withRetry(fn, {
        maxRetries: DEFAULT_MAX_RETRIES,
        initialDelay: DEFAULT_INITIAL_DELAY,
        ...options.retryOptions,
      });
    } else {
      result = await fn();
    }
    platformRateLimiter.recordRequest(platform, accountId, isPost);

    const duration = Date.now() - startTime;
    logger.debug('API call successful', {
      requestId: 'api-interceptor',
      businessId: accountId,
      platform,
      action: 'executeApiCall',
      metadata: {
        duration,
        circuitState: circuitBreaker.getState(),
      },
    });

    return {
      success: true,
      data: result,
      rateLimitRemaining: platformRateLimiter.getRemainingRequests(platform, accountId),
      circuitState: circuitBreaker.getState(),
    };
  } catch (error) {
    platformRateLimiter.recordRequest(platform, accountId, false);

    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    logger.error(
      'API call failed',
      {
        requestId: 'api-interceptor',
        businessId: accountId,
        platform,
        action: 'executeApiCall',
        metadata: {
          duration,
          circuitState: circuitBreaker.getState(),
        },
      },
      error instanceof Error ? error : new Error(String(error))
    );

    return {
      success: false,
      error: errorMessage,
      rateLimitRemaining: platformRateLimiter.getRemainingRequests(platform, accountId),
      circuitState: circuitBreaker.getState(),
    };
  }
}
export function createPlatformInterceptor(platform: Platform) {
  return <T>(fn: () => Promise<T>, accountId: string, options: Partial<InterceptorOptions> = {}) =>
    withApiInterceptor(fn, {
      platform,
      accountId,
      ...options,
    });
}

export const facebookInterceptor = createPlatformInterceptor('facebook');
export const instagramInterceptor = createPlatformInterceptor('instagram');
export const tiktokInterceptor = createPlatformInterceptor('tiktok');
export const googleInterceptor = createPlatformInterceptor('google');
