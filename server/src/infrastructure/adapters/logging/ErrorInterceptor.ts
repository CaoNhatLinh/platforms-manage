/**
 * APIErrorInterceptor
 *
 * Infrastructure Layer - Centralized Error Handling cho Third-party APIs
 * T? d?ng capture stack trace, request/response data v� log v?i d?y d? context.
 */

import { ILogger } from '@domain/ports/ILogger';

export class APIErrorInterceptor {
  constructor(private readonly logger: ILogger) {}

  /**
   * Wrap m?i third-party API calls
   * Auto-capture stack trace, request/response, timing
   */
  public async intercept<T>(
    context: {
      platform: string;
      action: string;
      requestId: string;
      businessId: string;
      url: string;
    },
    fn: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await fn();
      const duration = Date.now() - startTime;
      if (duration > 5000) {
        this.logger.warn('Slow API call detected', {
          requestId: context.requestId,
          businessId: context.businessId,
          platform: context.platform,
          action: context.action,
          metadata: { duration, url: context.url },
        });
      }

      return result;
    } catch (error) {
      const errorDetails = this.extractErrorDetails(error);

      this.logger.error(
        'Third-party API call failed',
        {
          requestId: context.requestId,
          businessId: context.businessId,
          platform: context.platform,
          action: context.action,
          metadata: {
            url: context.url,
            duration: Date.now() - startTime,
            errorType: errorDetails.type,
            errorCode: errorDetails.code,
            errorMessage: errorDetails.message,
            stackTrace: errorDetails.stack,
            requestData: errorDetails.requestData,
            responseData: errorDetails.responseData,
          },
        },
        error instanceof Error ? error : new Error(String(error))
      );

      throw error;
    }
  }

  private extractErrorDetails(error: unknown) {
    if (error instanceof Error) {
      return {
        type: error.name,
        code: (error as any).code || 'UNKNOWN',
        message: error.message,
        stack: error.stack,
        requestData: (error as any).request,
        responseData: (error as any).response,
      };
    }

    return {
      type: 'Unknown',
      code: 'UNKNOWN',
      message: String(error),
      stack: new Error().stack,
      requestData: null,
      responseData: null,
    };
  }
}
