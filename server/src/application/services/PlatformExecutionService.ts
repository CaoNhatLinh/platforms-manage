import { DomainError, ErrorCode, ErrorSeverity, TokenError, ValidationError } from '../../domain/errors/DomainError';
import { ILogger } from '../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../domain/ports/ISocialAccountRepository';
import { ForbiddenError, UnauthorizedError } from '../../errors/AppError';
import { CircuitBreaker, CircuitBreakerOpenError, CircuitBreakerStats } from '../../infrastructure/resilience/CircuitBreaker';
import { SocialAccount } from '../../types';
import { Platform } from '../../domain/value-objects/Platform';
import { IAccountsUseCase } from '../use-cases/accounts/AccountsUseCase';

export class PlatformExecutionService {
  private readonly refreshPromises: Map<string, Promise<string>> = new Map();
  private readonly circuitBreakers: Map<string, CircuitBreaker> = new Map();

  constructor(
    private readonly accountRepo: ISocialAccountRepository,
    private readonly accountsUseCase: IAccountsUseCase,
    private readonly logger: ILogger
  ) {
    this.initializeCircuitBreakers();
  }

  private initializeCircuitBreakers(): void {
    const platforms = ['facebook', 'instagram', 'tiktok', 'google'];

    platforms.forEach((platform) => {
      const breaker = new CircuitBreaker({
        failureThreshold: 5,
        resetTimeout: 60000,
        halfOpenRequests: 3,
        name: `${platform}-api`,
      });

      this.circuitBreakers.set(platform, breaker);

      this.logger.info(`Initialized Circuit Breaker for ${platform}`, {
        action: 'circuit_breaker_init',
        metadata: { platform, config: breaker.getConfig() },
      });
    });
  }

  private getCircuitBreaker(platform: string): CircuitBreaker {
    const breaker = this.circuitBreakers.get(platform);
    if (!breaker) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `No Circuit Breaker configured for platform: ${platform}`,
        context: { requestId: '', businessId: 'system', platform: platform, action: 'get_circuit_breaker' },
        isRecoverable: false,
      });
    }
    return breaker;
  }

  public async execute<T>(
    accountId: string,
    actionName: string,
    fn: (accessToken: string) => Promise<T>
  ): Promise<T> {
    const account = await this.accountRepo.findById(accountId);
    if (!account) {
      throw new ValidationError(
        { requestId: '', businessId: accountId, platform: 'platform_execution', action: 'execute' },
        `Account ${accountId} not found`
      );
    }

    const platformName = Platform.fromProvider(account.provider).toString();
    const circuitBreaker = this.getCircuitBreaker(platformName);

    try {
      return await circuitBreaker.execute(async () => {
        return await this.executeWithTokenRefresh(accountId, account, actionName, fn);
      });
    } catch (error) {
      if (error instanceof CircuitBreakerOpenError) {
        this.logger.warn(`Circuit Breaker OPEN for ${account.provider} during ${actionName}`, {
          platform: account.provider,
          action: actionName,
          metadata: { accountId, error: error.message },
        });

        const rateLimitError = new Error(
          `${account.provider} API is temporarily unavailable due to repeated failures. Please try again later.`
        );
        rateLimitError.name = 'RateLimitError';
        throw rateLimitError;
      }

      throw error;
    }
  }

  private async executeWithTokenRefresh<T>(
    accountId: string,
    account: SocialAccount,
    actionName: string,
    fn: (accessToken: string) => Promise<T>
  ): Promise<T> {
    try {
      return await fn(account.accessToken);
    } catch (error: unknown) {
      const isTokenError = this.isTokenError(error);

      if (isTokenError) {
        this.logger.warn(
          `Token expired during ${actionName} for account ${accountId}. Attempting refresh...`,
          {
            platform: account.provider,
            action: actionName,
            metadata: { error: error instanceof Error ? error.message : String(error) },
          }
        );

        try {
          let refreshPromise = this.refreshPromises.get(accountId);

          if (!refreshPromise) {
            this.logger.info(`Initiating token refresh for ${accountId}...`, {
              action: 'refreshToken',
              platform: account.provider,
            });
            refreshPromise = (async () => {
              try {
                await this.accountsUseCase.refreshToken(accountId);
                const updatedAccount = await this.accountRepo.findById(accountId);
                if (!updatedAccount?.accessToken) {
                  throw new DomainError({
                    code: ErrorCode.TOKEN_INVALID,
                    severity: ErrorSeverity.HIGH,
                    safeMessage: 'Account lost or token missing after refresh',
                    context: { requestId: '', businessId: accountId, platform: account.provider, action: 'refresh_token' },
                    isRecoverable: true,
                  });
                }

                this.logger.info(`Token refresh completed for ${accountId}`, {
                  action: 'refreshToken',
                  platform: account.provider,
                  businessId: 'system',
                  requestId: '',
                });

                return updatedAccount.accessToken;
              } finally {
                this.refreshPromises.delete(accountId);
              }
            })();

            this.refreshPromises.set(accountId, refreshPromise);
          } else {
            this.logger.info(`Waiting for existing token refresh for ${accountId}...`, {
              action: 'refreshToken',
              platform: account.provider,
            });
          }

          const newAccessToken = await refreshPromise;
          this.logger.info(`Token refreshed successfully. Retrying ${actionName}...`, {
            action: 'refreshTokenAndRetry',
            platform: account.provider, // Use original provider info
            businessId: 'system',
            requestId: `retry-${Date.now()}`,
          });
          return await fn(newAccessToken);
        } catch (refreshError: unknown) {
          this.logger.error(`Failed to refresh token and retry ${actionName}`, {
            platform: account.provider,
            metadata: {
              originalError: error instanceof Error ? error.message : String(error),
              refreshError: refreshError instanceof Error ? refreshError.message : String(refreshError),
            },
          });
          throw error;
        }
      }
      throw error;
    }
  }

  public getCircuitBreakerStats(platform: string): CircuitBreakerStats | null {
    const breaker = this.circuitBreakers.get(platform);
    return breaker ? breaker.getStats() : null;
  }

  public getAllCircuitBreakerStats(): Record<string, CircuitBreakerStats> {
    const stats: Record<string, CircuitBreakerStats> = {};
    for (const [platform, breaker] of this.circuitBreakers) {
      stats[platform] = breaker.getStats();
    }
    return stats;
  }

  public resetCircuitBreaker(platform: string): void {
    const breaker = this.circuitBreakers.get(platform);
    if (breaker) {
      breaker.reset();
      this.logger.info(`Circuit Breaker reset for ${platform}`, {
        action: 'circuit_breaker_reset',
        metadata: { platform },
      });
    }
  }

  private isTokenError(error: unknown): boolean {
    if (!error) return false;

    const errorMessage = error instanceof Error ? error.message?.toLowerCase() : '';
    const errorCode = (error as Record<string, unknown>).code;
    const errorCodeStr = typeof errorCode === 'string' ? errorCode.toLowerCase() : '';

    return (
      errorMessage.includes('token') ||
      errorMessage.includes('auth') ||
      errorMessage.includes('unauthorized') ||
      errorMessage.includes('forbidden') ||
      errorCodeStr.includes('auth') ||
      errorCodeStr.includes('token') ||
      error instanceof UnauthorizedError ||
      error instanceof ForbiddenError ||
      error instanceof TokenError
    );
  }
}
