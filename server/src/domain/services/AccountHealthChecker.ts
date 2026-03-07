import {
  AccountStatus,
  ErrorCategory,
  HEALTH_CHECK_CONFIG,
  HealthIssueSeverity,
  HealthIssueType,
} from '../constants/account.constants';
import { ICachePort } from '../ports/ICachePort';
import { ILogger } from '../ports/ILogger';
import { ClassifiedError, ErrorClassifier, RawError } from './ErrorClassifier';
import { HealthIssue, TokenInfo, TokenManager, TokenValidationResult } from './TokenManager';

interface SocialAccountHealth {
  accountId: string;
  userId: string;
  provider: string;
  providerId: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  healthStatus?: AccountStatus;
  healthIssues?: HealthIssue[];
}

interface HealthCheckResult {
  accountId: string;
  status: AccountStatus;
  issues: HealthIssue[];
  checkedAt: Date;
  tokenValidation?: TokenValidationResult;
  apiValidation?: {
    success: boolean;
    error?: ClassifiedError;
  };
  recommendations: string[];
}

interface IPlatformHealthValidator {
  validateAccess(
    accessToken: string,
    accountId: string
  ): Promise<{
    valid: boolean;
    error?: unknown;
  }>;
  checkPermissions?(
    accessToken: string,
    requiredPermissions: string[]
  ): Promise<{
    hasAll: boolean;
    missing: string[];
  }>;
}

class AccountHealthChecker {
  constructor(
    private readonly tokenManager: TokenManager,
    private readonly cache: ICachePort,
    private readonly logger: ILogger,
    private readonly config = HEALTH_CHECK_CONFIG
  ) { }

  public checkHealth = async (
    account: SocialAccountHealth,
    platformValidator: IPlatformHealthValidator
  ): Promise<HealthCheckResult> => {
    const cacheKey = `health:${account.accountId}`;
    const cached = await this.cache.get<HealthCheckResult>(cacheKey);

    if (cached) {
      this.logger.debug('Health check cache hit', { accountId: account.accountId });
      return cached;
    }

    const result = await this.performHealthCheck(account, platformValidator);
    await this.cache.set(cacheKey, result, this.config.CACHE_TTL_SECONDS);

    return result;
  };

  public forceHealthCheck = async (
    account: SocialAccountHealth,
    platformValidator: IPlatformHealthValidator
  ): Promise<HealthCheckResult> => {
    const cacheKey = `health:${account.accountId}`;
    await this.cache.invalidate(cacheKey);
    return this.performHealthCheck(account, platformValidator);
  };

  public checkMultiple = async (
    accounts: SocialAccountHealth[],
    platformValidators: Map<string, IPlatformHealthValidator>
  ): Promise<HealthCheckResult[]> => {
    const results = await Promise.allSettled(
      accounts.map(async (account) => {
        const validator = platformValidators.get(account.provider);
        if (!validator) return this.createErrorResult(account, 'No validator for platform');
        return this.checkHealth(account, validator);
      })
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') return result.value;
      return this.createErrorResult(
        accounts[index],
        result.reason?.message || 'Health check failed'
      );
    });
  };

  private performHealthCheck = async (
    account: SocialAccountHealth,
    platformValidator: IPlatformHealthValidator
  ): Promise<HealthCheckResult> => {
    const issues: HealthIssue[] = [];
    const recommendations: string[] = [];
    let finalStatus = AccountStatus.CONNECTED;

    this.logger.info('Performing health check', {
      accountId: account.accountId,
      metadata: { provider: account.provider },
    });

    const tokenInfo: TokenInfo = {
      accessToken: account.accessToken,
      refreshToken: account.refreshToken,
      expiresAt: account.expiresAt,
    };

    const tokenValidation = this.tokenManager.validateToken(tokenInfo);

    if (tokenValidation.isExpired) {
      issues.push({
        type: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.ERROR,
        message: 'Token đã hết hạn',
        detectedAt: new Date(),
      });
      finalStatus = AccountStatus.EXPIRED;
      recommendations.push('Please reconnect your account');
    } else if (tokenValidation.isExpiringSoon) {
      issues.push({
        type: HealthIssueType.TOKEN_EXPIRING,
        severity: HealthIssueSeverity.WARNING,
        message: `Token will expire in ${tokenValidation.daysUntilExpiry} days`,
        detectedAt: new Date(),
      });
      if (finalStatus === AccountStatus.CONNECTED) finalStatus = AccountStatus.WARNING;
      recommendations.push('Token will be automatically renewed');
    }

    let apiValidation: { success: boolean; error?: ClassifiedError } | undefined;

    if (!tokenValidation.isExpired) {
      try {
        const accessCheck = (await Promise.race([
          platformValidator.validateAccess(account.accessToken, account.providerId),
          this.timeout(this.config.TIMEOUT_MS),
        ])) as { valid: boolean; error?: unknown };

        if (!accessCheck.valid) {
          const classified = ErrorClassifier.classify(accessCheck.error as RawError, account.provider);
          apiValidation = { success: false, error: classified };

          issues.push({
            type: classified.issueType,
            severity: classified.severity,
            message: classified.userMessage,
            detectedAt: new Date(),
          });

          if (
            classified.category === ErrorCategory.NOT_FOUND ||
            classified.category === ErrorCategory.ACCOUNT_ISSUE
          ) {
            finalStatus = AccountStatus.DISCONNECTED;
            recommendations.push(classified.userMessage);
          } else if (
            classified.category === ErrorCategory.PERMISSION ||
            classified.category === ErrorCategory.TOKEN
          ) {
            finalStatus = classified.suggestedStatus;
            if (classified.userAction === 'reconnect') {
              recommendations.push('Please reconnect your account');
            }
          }
        } else {
          apiValidation = { success: true };
        }
      } catch (error) {
        this.logger.warn('API validation failed', {
          accountId: account.accountId,
          metadata: { error: (error as Error).message },
        });
        apiValidation = {
          success: false,
          error: ErrorClassifier.classify(
            { message: 'Health check timeout', statusCode: 0 },
            account.provider
          ),
        };
      }
    }

    const result: HealthCheckResult = {
      accountId: account.accountId,
      status: finalStatus,
      issues,
      checkedAt: new Date(),
      tokenValidation,
      apiValidation,
      recommendations,
    };

    this.logger.info('Health check completed', {
      accountId: account.accountId,
      metadata: { status: finalStatus, issueCount: issues.length },
    });

    return result;
  };

  private createErrorResult = (
    account: SocialAccountHealth,
    errorMessage: string
  ): HealthCheckResult => ({
    accountId: account.accountId,
    status: account.healthStatus ?? AccountStatus.CONNECTED,
    issues: [
      {
        type: HealthIssueType.UNKNOWN,
        severity: HealthIssueSeverity.WARNING,
        message: errorMessage,
        detectedAt: new Date(),
      },
    ],
    checkedAt: new Date(),
    recommendations: [],
  });

  private timeout = (ms: number): Promise<never> =>
    new Promise((_, reject) => setTimeout(() => reject(new Error('Health check timeout')), ms));
}

class HealthCheckScheduler {
  private intervalId?: NodeJS.Timeout;

  constructor(
    private readonly healthChecker: AccountHealthChecker,
    private readonly logger: ILogger,
    private readonly config = HEALTH_CHECK_CONFIG
  ) { }

  public start = (
    getAccounts: () => Promise<SocialAccountHealth[]>,
    platformValidators: Map<string, IPlatformHealthValidator>,
    onIssueDetected: (result: HealthCheckResult) => Promise<void>
  ): void => {
    this.logger.info('Starting health check scheduler', {
      metadata: { intervalMs: this.config.INTERVAL_MS },
    });
    this.runHealthChecks(getAccounts, platformValidators, onIssueDetected);
    this.intervalId = setInterval(
      () => this.runHealthChecks(getAccounts, platformValidators, onIssueDetected),
      this.config.INTERVAL_MS
    );
  };

  public stop = (): void => {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
      this.logger.info('Health check scheduler stopped', {});
    }
  };

  private runHealthChecks = async (
    getAccounts: () => Promise<SocialAccountHealth[]>,
    platformValidators: Map<string, IPlatformHealthValidator>,
    onIssueDetected: (result: HealthCheckResult) => Promise<void>
  ): Promise<void> => {
    try {
      this.logger.info('Running scheduled health checks', {});

      const accounts = await getAccounts();
      const results = await this.healthChecker.checkMultiple(accounts, platformValidators);
      for (const result of results) {
        if (result.status !== AccountStatus.CONNECTED || result.issues.length > 0) {
          await onIssueDetected(result);
        }
      }

      this.logger.info('Scheduled health checks completed', {
        metadata: {
          total: results.length,
          withIssues: results.filter((r) => r.issues.length > 0).length,
        },
      });
    } catch (error) {
      this.logger.error('Scheduled health check failed', {
        metadata: { error: (error as Error).message },
      });
    }
  };
}

export {
  AccountHealthChecker,
  HealthCheckResult,
  HealthCheckScheduler,
  IPlatformHealthValidator,
  SocialAccountHealth,
};
