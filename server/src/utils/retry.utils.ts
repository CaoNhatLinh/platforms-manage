/* eslint-disable no-loops/no-loops */

import { createLogger, ILogger } from './logger';

const logger: ILogger = createLogger('RetryUtility');

const LOG_CONTEXT = {
  requestId: 'retry-util',
  businessId: 'system',
} as const;

const JITTER_FACTOR = 0.3; // 0-30% random jitter
const RETRY_PATTERNS = {
  NETWORK: ['network', 'timeout', 'econnreset', 'econnrefused', 'socket hang up'],
  RATE_LIMIT: ['rate limit', 'too many requests', '429'],
  SERVER_ERROR: ['500', '502', '503', '504'],
  AUTH_ERROR: ['unauthorized', 'forbidden', 'invalid token', '401', '403'],
} as const;

export interface RetryOptions {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableErrors?: (error: Error) => boolean;
  onRetry?: (attempt: number, error: Error, delay: number) => void;
}

export interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
  attempts: number;
  totalDelay: number;
}

const DEFAULT_OPTIONS: RetryOptions = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 30000, // 30 seconds
  backoffMultiplier: 2,
};
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error | undefined;
  let delay = opts.initialDelay;
  let totalDelay = 0;

  for (let attempt = 1; attempt <= opts.maxRetries + 1; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt > opts.maxRetries) {
        break;
      }
      const isRetryable = opts.retryableErrors?.(lastError) ?? isDefaultRetryable(lastError);

      if (isRetryable === false) {
        logger.debug('Error is not retryable, throwing immediately', {
          ...LOG_CONTEXT,
          action: 'checkRetryable',
          metadata: { error: lastError.message },
        });
        throw lastError ?? new Error('Retry failed with unknown error');
      }
      opts.onRetry?.(attempt, lastError, delay);

      logger.debug('Retrying operation', {
        ...LOG_CONTEXT,
        action: 'retry',
        metadata: {
          attempt,
          maxRetries: opts.maxRetries,
          delay,
          error: lastError.message,
        },
      });

      const jitter = Math.random() * JITTER_FACTOR * delay;
      const delayWithJitter = Math.floor(delay + jitter);
      await sleep(delayWithJitter);
      totalDelay += delayWithJitter;
      delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
    }
  }

  logger.error(
    'All retry attempts exhausted',
    {
      ...LOG_CONTEXT,
      action: 'retryExhausted',
      metadata: {
        attempts: opts.maxRetries + 1,
        totalDelay,
        lastError: lastError?.message,
      },
    },
    lastError
  );

  throw lastError ?? new Error('Retry failed with unknown error');
}
export async function withRetryResult<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<RetryResult<T>> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error | undefined;
  let delay = opts.initialDelay;
  let attempts = 0;
  let totalDelay = 0;

  for (let attempt = 1; attempt <= opts.maxRetries + 1; attempt++) {
    attempts = attempt;
    try {
      const data = await fn();
      return {
        success: true,
        data,
        attempts,
        totalDelay,
      };
    } catch (error) {
      lastError = error as Error;

      if (attempt > opts.maxRetries) {
        break;
      }

      const isRetryable = opts.retryableErrors?.(lastError) ?? isDefaultRetryable(lastError);
      if (isRetryable === false) {
        break;
      }

      await sleep(delay);
      totalDelay += delay;
      delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
    }
  }

  return {
    success: false,
    error: lastError,
    attempts,
    totalDelay,
  };
}
function isDefaultRetryable(error: Error): boolean {
  const message = error.message.toLowerCase();
  if (RETRY_PATTERNS.NETWORK.some((pattern) => message.includes(pattern))) {
    return true;
  }
  if (RETRY_PATTERNS.RATE_LIMIT.some((pattern) => message.includes(pattern))) {
    return true;
  }
  return RETRY_PATTERNS.SERVER_ERROR.some((pattern) => message.includes(pattern));
}
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export { isDefaultRetryable, sleep };
