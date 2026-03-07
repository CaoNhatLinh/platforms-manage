import { TokenError, PublishingError, DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors/DomainError';
import { ILogger } from '@domain/ports/ILogger';
import { APIErrorInterceptor } from '@infrastructure/adapters/logging/ErrorInterceptor';

import { GOOGLE_CONSTANTS } from './GoogleConstants';
import { GoogleLocation, GooglePostData } from './types';

export class GoogleClient {
  private readonly REQUEST_TIMEOUT = 30000;
  private readonly MAX_RETRIES = 1;
  private readonly errorInterceptor: APIErrorInterceptor;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = GOOGLE_CONSTANTS.API_URL
  ) {
    this.errorInterceptor = new APIErrorInterceptor(logger);
  }

  async getLocations(accountId: string, accessToken: string): Promise<GoogleLocation[]> {
    const url = `${this.baseUrl}/accounts/${accountId}/locations`;
    const response = await this.executeRequest<{ locations: GoogleLocation[] }>(
      url,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      { action: 'getLocations', businessId: accountId }
    );
    return response.locations || [];
  }

  async createPost(locationId: string, payload: any, accessToken: string): Promise<GooglePostData> {
    return this.executeWithRetry(async () => {
      const url = `${this.baseUrl}/${locationId}/localPosts`;
      return await this.executeRequest<GooglePostData>(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify(payload),
        },
        { action: 'createPost', businessId: locationId }
      );
    }, 'createPost');
  }

  async getPost(resourceName: string, accessToken: string): Promise<GooglePostData | null> {
    const url = `${this.baseUrl}/${resourceName}`;
    try {
      return await this.executeRequest<GooglePostData>(
        url,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        { action: 'getPost' }
      );
    } catch (error) {
      return null;
    }
  }

  async getPostsForLocation(locationName: string, accessToken: string): Promise<GooglePostData[]> {
    const url = `${this.baseUrl}/${locationName}/localPosts`;
    try {
      const response = await this.executeRequest<{ localPosts: GooglePostData[] }>(
        url,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        { action: 'getPostsForLocation', businessId: locationName }
      );
      return response.localPosts || [];
    } catch (e) {
      this.logger.warn(`Failed to fetch Google posts for location ${locationName}`, {
        platform: 'google',
        action: 'getPostsForLocation',
        metadata: { error: String(e) },
      });
      return [];
    }
  }

  async updatePost(
    platformPostId: string,
    payload: any,
    updateMask: string[],
    accessToken: string
  ): Promise<void> {
    return this.executeWithRetry(async () => {
      const url = `${this.baseUrl}/${platformPostId}?updateMask=${updateMask.join(',')}`;
      await this.executeRequest(
        url,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify(payload),
        },
        { action: 'updatePost', businessId: platformPostId }
      );
    }, 'updatePost');
  }

  async deletePost(platformPostId: string, accessToken: string): Promise<void> {
    return this.executeWithRetry(async () => {
      const url = `${this.baseUrl}/${platformPostId}`;
      await this.executeRequest(
        url,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        { action: 'deletePost', businessId: platformPostId }
      );
    }, 'deletePost');
  }

  // --- Private Infrastructure Methods ---

  private async executeWithRetry<T>(fn: () => Promise<T>, action: string): Promise<T> {
    let lastError: unknown;
    for (let i = 0; i <= this.MAX_RETRIES; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        if (!this.isRetryable(error)) {
          throw this.normalizeError(error, action);
        }
        await this.delay(1000 * (i + 1));
      }
    }
    throw this.normalizeError(lastError, action);
  }

  private async executeRequest<T>(
    url: string,
    options: RequestInit,
    context: { action: string; businessId?: string } = { action: 'unknown' }
  ): Promise<T> {
    return this.errorInterceptor.intercept(
      {
        platform: 'google',
        action: context.action,
        requestId: '',
        businessId: context.businessId || '',
        url,
      },
      async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.REQUEST_TIMEOUT);
        try {
          const response = await this.httpClient(url, { ...options, signal: controller.signal });
          clearTimeout(timeoutId);
          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new DomainError({
              code: ErrorCode.PLATFORM_ERROR,
              severity: ErrorSeverity.HIGH,
              safeMessage: `Google API request failed: ${JSON.stringify(err || response.statusText)}`,
              context: {
                requestId: '',
                businessId: '',
                platform: 'google',
                action: 'api_request',
                metadata: { url, method: options?.method || 'GET', statusCode: response.status, errorData: err },
                originalError: JSON.stringify(err || response.statusText),
              },
              isRecoverable: false,
            });
          }
          return (await response.json()) as T;
        } catch (error) {
          clearTimeout(timeoutId);
          throw error;
        }
      }
    );
  }

  private normalizeError(error: unknown, action: string): DomainError {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error);
    const context = { platform: 'google', action, requestId: '', businessId: '' };

    if (msg.includes('token') || msg.includes('authorization')) {
      return new TokenError(context, true);
    }
    return new PublishingError(context, msg);
  }

  // Made public or use protected if extending? Kept private for now as it's internal logic
  private isRetryable(error: unknown): boolean {
    const msg = String(error).toLowerCase();
    return msg.includes('network') || msg.includes('timeout') || msg.includes('500');
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
