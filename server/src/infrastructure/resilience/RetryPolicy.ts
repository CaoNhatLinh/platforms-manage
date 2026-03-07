import {
  RetryableError,
  PermanentAuthError,
  PermanentValidationError,
  PermanentPermissionError,
} from '../../domain/errors/RetryableError';
import { ILogger } from '../../domain/ports/ILogger';
const HTTP_STATUS_REQUEST_TIMEOUT = 408;
const HTTP_STATUS_TOO_MANY_REQUESTS = 429;
const HTTP_STATUS_INTERNAL_SERVER_ERROR = 500;
const HTTP_STATUS_BAD_GATEWAY = 502;
const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;
const HTTP_STATUS_GATEWAY_TIMEOUT = 504;
const RETRY_DELAY_RATE_LIMIT = 60000; // 1 minute
const RETRY_DELAY_SERVER_ERROR = 5000; // 5 seconds
const RETRY_DELAY_NETWORK_ERROR = 2000; // 2 seconds
const HTTP_STATUS_UNAUTHORIZED = 401;
const HTTP_STATUS_FORBIDDEN = 403;
const HTTP_STATUS_BAD_REQUEST = 400;
const HTTP_STATUS_UNPROCESSABLE_ENTITY = 422;
const HTTP_STATUS_FACEBOOK_OAUTH_ERROR = 190; // Facebook specific error code
const JITTER_FACTOR = 0.25;
const JITTER_CENTER = 0.5;
export interface RetryPolicyConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableStatusCodes: number[];
  retryableErrorMessages: string[];
}
export const DEFAULT_RETRY_POLICY: RetryPolicyConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableStatusCodes: [
    HTTP_STATUS_REQUEST_TIMEOUT,
    HTTP_STATUS_TOO_MANY_REQUESTS,
    HTTP_STATUS_INTERNAL_SERVER_ERROR,
    HTTP_STATUS_BAD_GATEWAY,
    HTTP_STATUS_SERVICE_UNAVAILABLE,
    HTTP_STATUS_GATEWAY_TIMEOUT,
  ],
  retryableErrorMessages: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'network', 'timeout'],
};
export class RetryPolicy {
  private readonly retryBudget: Map<string, number> = new Map();

  constructor(
    private readonly logger: ILogger,
    private readonly config: RetryPolicyConfig = DEFAULT_RETRY_POLICY
  ) {}
  async execute<T>(fn: () => Promise<T>, operationName: string, operationId: string): Promise<T> {
    let lastError: Error | undefined;
    let attempt = 0;

    while (attempt <= this.config.maxRetries) {
      try {
        const result = await fn();
        this.retryBudget.delete(operationId);

        if (attempt > 0) {
          this.logger.info(`? Operation succeeded after ${attempt} retries`, {
            requestId: operationId,
            businessId: operationName,
            platform: 'retry-policy',
            action: 'retry-success',
          });
        }

        return result;
      } catch (error) {
        lastError = error as Error;
        attempt++;
        const errorClassification = this.classifyError(error);
        if (!errorClassification.retryable) {
          this.logger.error(
            `? Permanent error - not retrying ${operationName}`,
            {
              requestId: operationId,
              businessId: operationName,
              platform: 'retry-policy',
              action: 'permanent-error',
            },
            lastError
          );

          throw this.wrapError(lastError, errorClassification.type);
        }
        if (attempt > this.config.maxRetries) {
          this.logger.error(
            `?? Max retries (${this.config.maxRetries}) exceeded for ${operationName}`,
            {
              requestId: operationId,
              businessId: operationName,
              platform: 'retry-policy',
              action: 'max-retries-exceeded',
            },
            lastError
          );

          throw lastError;
        }
        const delay = this.calculateBackoff(attempt, errorClassification.suggestedDelay);

        this.logger.warn(
          `? Retry attempt ${attempt}/${this.config.maxRetries} for ${operationName} in ${delay}ms`,
          {
            requestId: operationId,
            businessId: operationName,
            platform: 'retry-policy',
            action: 'retry-attempt',
          }
        );
        await this.sleep(delay);
      }
    }

    throw lastError || new Error(`Operation failed after ${this.config.maxRetries} retries`);
  }
  private classifyError(error: unknown): {
    retryable: boolean;
    type: string;
    suggestedDelay?: number;
  } {
    if (error instanceof RetryableError) {
      return {
        retryable: error.retryable,
        type: error.constructor.name,
        suggestedDelay: error.retryAfter && error.retryAfter > 0 ? error.retryAfter : undefined,
      };
    }

    const errorMsg =
      error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    const errorObj = error as Record<string, unknown>;
    const response = errorObj?.response as Record<string, unknown> | undefined;
    if (response?.status) {
      const status = response.status as number;
      if (status === HTTP_STATUS_TOO_MANY_REQUESTS) {
        return { retryable: true, type: 'RateLimitError', suggestedDelay: RETRY_DELAY_RATE_LIMIT };
      }
      if (this.config.retryableStatusCodes.includes(status)) {
        return {
          retryable: true,
          type: 'TransientServerError',
          suggestedDelay: RETRY_DELAY_SERVER_ERROR,
        };
      }
      if (
        status === HTTP_STATUS_UNAUTHORIZED ||
        status === HTTP_STATUS_FORBIDDEN ||
        status === HTTP_STATUS_FACEBOOK_OAUTH_ERROR
      ) {
        return { retryable: false, type: 'PermanentAuthError' };
      }
      if (status === HTTP_STATUS_BAD_REQUEST || status === HTTP_STATUS_UNPROCESSABLE_ENTITY) {
        return { retryable: false, type: 'PermanentValidationError' };
      }
    }
    const isTokenError =
      errorMsg.includes('token') || errorMsg.includes('expired') || errorMsg.includes('session');
    const isPermissionError =
      errorMsg.includes('permission') ||
      errorMsg.includes('access denied') ||
      errorMsg.includes('#10');
    const isNetworkError = this.config.retryableErrorMessages.some((msg) =>
      errorMsg.includes(msg.toLowerCase())
    );

    if (isTokenError || isPermissionError) {
      return { retryable: false, type: 'PermanentAuthError' };
    }

    if (isNetworkError) {
      return {
        retryable: true,
        type: 'TransientNetworkError',
        suggestedDelay: RETRY_DELAY_NETWORK_ERROR,
      };
    }
    return { retryable: false, type: 'UnknownError' };
  }
  private calculateBackoff(attempt: number, suggestedDelay?: number): number {
    if (suggestedDelay) {
      return suggestedDelay;
    }
    const exponentialDelay =
      this.config.initialDelayMs * Math.pow(this.config.backoffMultiplier, attempt - 1);
    const cappedDelay = Math.min(exponentialDelay, this.config.maxDelayMs);
    const jitter = cappedDelay * JITTER_FACTOR * (Math.random() - JITTER_CENTER);

    return Math.floor(cappedDelay + jitter);
  }
  private wrapError(error: Error, errorType: string): Error {
    switch (errorType) {
      case 'PermanentAuthError':
        return new PermanentAuthError(error.message);
      case 'PermanentValidationError':
        return new PermanentValidationError(error.message);
      case 'PermanentPermissionError':
        return new PermanentPermissionError(error.message);
      default:
        return error;
    }
  }
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  getRetryStatistics(): Map<string, number> {
    return new Map(this.retryBudget);
  }
  resetRetryBudget(operationId: string): void {
    this.retryBudget.delete(operationId);
  }
}
