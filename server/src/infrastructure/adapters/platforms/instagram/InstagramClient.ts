import {
  DomainError,
  ValidationError,
  ErrorCode,
  ErrorSeverity,
  TokenError,
  RateLimitError,
  PublishingError,
} from '@domain/errors/DomainError';
import { ILogger } from '@domain/ports/ILogger';
import { RetryPolicy, DEFAULT_RETRY_POLICY } from '@resilience/RetryPolicy';

import { IG_CONSTANTS } from './constants';

export class InstagramClient {
  private readonly REQUEST_TIMEOUT = 30000;
  private readonly retryPolicy: RetryPolicy;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = IG_CONSTANTS.API_URL
  ) {
    this.retryPolicy = new RetryPolicy(logger, {
      ...DEFAULT_RETRY_POLICY,
      maxRetries: 3, // Instagram-specific retry count
    });
  }

  public async executeRequest<T>(
    url: string,
    options: RequestInit,
    context: { action: string; businessId?: string } = { action: 'unknown' }
  ): Promise<T> {
    const businessId = context.businessId || 'instagram-api';
    const action = context.action;

    return this.retryPolicy.execute(
      async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.REQUEST_TIMEOUT);

        try {
          const response = await this.httpClient(url, { ...options, signal: controller.signal });
          clearTimeout(timeoutId);

          if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            const errorObj = errorBody.error || { status: response.status, message: errorBody };
            const error: any = new Error(JSON.stringify(errorObj));
            error.response = { status: response.status };
            throw error;
          }

          return (await response.json()) as T;
        } catch (error) {
          clearTimeout(timeoutId);
          throw error;
        }
      },
      `instagram-${action}`,
      businessId
    );
  }

  public async waitForContainerReady(
    containerId: string,
    accessToken: string,
    maxRetries = 20
  ): Promise<void> {
    const url = `${this.baseUrl}/${containerId}?fields=status_code,status&access_token=${accessToken}`;

    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await this.executeRequest<{ status_code?: string; status?: string }>(
          url,
          { method: 'GET' },
          { action: 'waitForContainerReady' }
        );
        const status = response.status_code || response.status; // 'FINISHED', 'IN_PROGRESS', 'ERROR'

        if (status === 'FINISHED') {
          return;
        }
        if (status === 'ERROR') {
          throw new DomainError({
            code: ErrorCode.PLATFORM_ERROR,
            severity: ErrorSeverity.HIGH,
            safeMessage: `Media container ${containerId} failed processing`,
            context: {
              requestId: '',
              businessId: '',
              platform: 'instagram',
              action: 'wait_container_ready',
              metadata: { containerId, status, attempt: i + 1, maxRetries },
            },
            isRecoverable: false,
          });
        }

        const delay = i < 5 ? 2000 : 5000;
        await new Promise((r) => setTimeout(r, delay));
      } catch (error) {
        if (i === maxRetries - 1) {
          throw error;
        }
      }
    }
    throw new DomainError({
      code: ErrorCode.TIMEOUT,
      severity: ErrorSeverity.HIGH,
      safeMessage: `Media container ${containerId} timed out`,
      context: {
        requestId: '',
        businessId: '',
        platform: 'instagram',
        action: 'wait_container_ready',
        metadata: { containerId, maxRetries, totalWaitTime: maxRetries * 5000 },
      },
      isRecoverable: true,
    });
  }

  public async resolveIgUserId(
    pageIdOrIgUserId: string,
    accessToken: string
  ): Promise<string | null> {
    try {
      const verifyUrl = `${this.baseUrl}/${pageIdOrIgUserId}?fields=username&access_token=${accessToken}`;
      const verifyRes = await this.executeRequest<{ username?: string }>(
        verifyUrl,
        { method: 'GET' },
        { action: 'verifyIgUserId' }
      );

      if (verifyRes.username) {
        this.logger.info('[InstagramClient] ID is already Instagram Business Account', {
          metadata: { igUserId: pageIdOrIgUserId, username: verifyRes.username },
        });
        return pageIdOrIgUserId;
      }
    } catch (error) {
      if (this.isTokenError(error)) {
        throw error;
      }

      try {
        const url = `${this.baseUrl}/${pageIdOrIgUserId}?fields=instagram_business_account&access_token=${accessToken}`;
        const res = await this.executeRequest<{ instagram_business_account?: { id: string } }>(
          url,
          { method: 'GET' },
          { action: 'resolveIgUserId' }
        );

        if (res.instagram_business_account?.id) {
          this.logger.info('[InstagramClient] Resolved IG ID from Facebook Page', {
            metadata: { pageId: pageIdOrIgUserId, igUserId: res.instagram_business_account.id },
          });
          return res.instagram_business_account.id;
        }

        this.logger.warn('[InstagramClient] No Instagram Business Account linked to this Page', {
          metadata: { pageId: pageIdOrIgUserId },
        });
        return null;
      } catch (innerError) {
        this.logger.warn('[InstagramClient] resolveIgUserId failed completely', {
          metadata: { error: String(error), innerError: String(innerError), id: pageIdOrIgUserId },
        });
        return null;
      }
    }
    return null;
  }

  private isTokenError(error: unknown): boolean {
    const msg = String(error).toLowerCase();
    return msg.includes('token') || msg.includes('session') || msg.includes('190');
  }
}
