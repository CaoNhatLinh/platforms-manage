import {
  DomainError,
  TokenError,
  RateLimitError,
  PublishingError,
} from '@domain/errors/DomainError';
import { ILogger } from '@domain/ports/ILogger';
import { APIErrorInterceptor } from '@infrastructure/adapters/logging/ErrorInterceptor';
import { RetryPolicy, DEFAULT_RETRY_POLICY } from '@resilience/RetryPolicy';

import { TIKTOK_CONSTANTS } from './constants';
import { TikTokAPIResponse } from './types';

export class TikTokClient {
  private readonly errorInterceptor: APIErrorInterceptor;
  private readonly REQUEST_TIMEOUT = 30000;
  private readonly retryPolicy: RetryPolicy;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = TIKTOK_CONSTANTS.API_URL
  ) {
    this.errorInterceptor = new APIErrorInterceptor(logger);
    this.retryPolicy = new RetryPolicy(logger, {
      ...DEFAULT_RETRY_POLICY,
      maxRetries: 3, // TikTok-specific retry count
    });
  }

  public async executeRequest<T>(
    url: string,
    options: RequestInit,
    context: { action: string; businessId?: string } = { action: 'unknown' }
  ): Promise<T> {
    const businessId = context.businessId || 'tiktok-api';
    const action = context.action;

    return this.retryPolicy.execute(
      async () => {
        return this.errorInterceptor.intercept(
          {
            platform: 'tiktok',
            action,
            requestId: '',
            businessId,
            url: url.replace(/access_token=[^&]+/, 'access_token=***'),
          },
          async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.REQUEST_TIMEOUT);

            try {
              const response = await this.httpClient(url, {
                ...options,
                signal: controller.signal,
              });
              clearTimeout(timeoutId);

              const responseData = (await response.json()) as TikTokAPIResponse<T>;

              if (responseData.error?.code !== 'ok' && responseData.error?.code !== '0') {
                const errorObj = responseData.error;
                const error: any = new Error(JSON.stringify(errorObj));
                error.response = { status: this.mapTikTokErrorToStatus(errorObj.code) };
                throw error;
              }

              return responseData.data;
            } catch (error) {
              clearTimeout(timeoutId);
              throw error;
            }
          }
        );
      },
      `tiktok-${action}`,
      businessId
    );
  }

  private mapTikTokErrorToStatus(errorCode: string): number {
    if (errorCode.includes('access_token_invalid') || errorCode.includes('token_expired')) {
      return 401;
    }
    if (errorCode.includes('rate_limit')) {
      return 429;
    }
    if (errorCode.includes('scope_not_enough')) {
      return 403;
    }
    return 500; // Default to server error
  }
}
