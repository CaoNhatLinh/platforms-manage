import {
  AccountStatus,
  HealthIssueSeverity,
  HealthIssueType,
  RETRY_CONFIG,
  TOKEN_CONFIG,
} from '../constants/account.constants';
import { ILogger } from '../ports/ILogger';

const MS_PER_DAY = 86_400_000;

interface TokenInfo {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

interface TokenRefreshResult {
  success: boolean;
  tokens?: TokenInfo;
  error?: string;
  shouldMarkWarning?: boolean;
  shouldDisconnect?: boolean;
}

interface TokenValidationResult {
  isValid: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysUntilExpiry?: number;
  suggestedAction: 'none' | 'refresh' | 'reconnect';
}

interface ITokenRefresher {
  refreshToken(refreshToken: string): Promise<TokenInfo>;
  validateToken?(accessToken: string): Promise<boolean>;
}

interface IAccountUpdater {
  updateTokens(accountId: string, tokens: TokenInfo): Promise<void>;
  updateStatus(accountId: string, status: AccountStatus, issue?: HealthIssue): Promise<void>;
}

interface HealthIssue {
  type: HealthIssueType;
  severity: HealthIssueSeverity;
  message: string;
  detectedAt: Date;
  resolvedAt?: Date;
}

class TokenManager {
  constructor(
    protected readonly logger: ILogger,
    protected readonly config = TOKEN_CONFIG
  ) { }

  public validateToken = (tokenInfo: TokenInfo): TokenValidationResult => {
    const now = new Date();
    if (!tokenInfo.expiresAt) {
      return {
        isValid: true,
        isExpired: false,
        isExpiringSoon: false,
        suggestedAction: 'none',
      };
    }

    const expiryDate = new Date(tokenInfo.expiresAt);
    const isExpired = expiryDate <= now;
    const msUntilExpiry = expiryDate.getTime() - now.getTime();
    const daysUntilExpiry = Math.floor(msUntilExpiry / MS_PER_DAY);
    const isExpiringSoon =
      daysUntilExpiry <= this.config.REFRESH_THRESHOLD_DAYS && daysUntilExpiry >= 0;

    const suggestedAction = isExpired ? 'reconnect' : isExpiringSoon ? 'refresh' : 'none';

    return {
      isValid: !isExpired,
      isExpired,
      isExpiringSoon,
      daysUntilExpiry: Math.max(0, daysUntilExpiry),
      suggestedAction,
    };
  };

  public refreshWithRetry = async (
    accountId: string,
    tokenInfo: TokenInfo,
    refresher: ITokenRefresher,
    accountUpdater: IAccountUpdater
  ): Promise<TokenRefreshResult> => {
    const maxRetries = this.config.REFRESH_MAX_RETRIES;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.logger.info(`Token refresh attempt ${attempt}/${maxRetries}`, { accountId });

        if (!tokenInfo.refreshToken) {
          return {
            success: false,
            error: 'No refresh token available',
            shouldDisconnect: false,
            shouldMarkWarning: true,
          };
        }

        const newTokens = await refresher.refreshToken(tokenInfo.refreshToken);
        await accountUpdater.updateTokens(accountId, newTokens);

        this.logger.info('Token refresh successful', { accountId, metadata: { attempt } });

        return { success: true, tokens: newTokens };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Token refresh attempt ${attempt} failed`, {
          accountId,
          metadata: { error: lastError.message },
        });

        if (this.isRefreshTokenRevoked(error)) {
          this.logger.error('Refresh token revoked', { accountId });

          await accountUpdater.updateStatus(accountId, AccountStatus.RECONNECT_REQUIRED, {
            type: HealthIssueType.TOKEN_REVOKED,
            severity: HealthIssueSeverity.ERROR,
            message: 'Refresh token has been revoked',
            detectedAt: new Date(),
          });

          return {
            success: false,
            error: 'Refresh token revoked',
            shouldDisconnect: false,
            shouldMarkWarning: true,
          };
        }

        if (attempt < maxRetries) {
          const delay = this.calculateBackoff(attempt);
          await this.delay(delay);
        }
      }
    }

    this.logger.error('Token refresh failed after all retries', {
      accountId,
      metadata: { error: lastError?.message },
    });

    await accountUpdater.updateStatus(accountId, AccountStatus.WARNING, {
      type: HealthIssueType.TOKEN_EXPIRING,
      severity: HealthIssueSeverity.WARNING,
      message: `Token refresh failed: ${lastError?.message}`,
      detectedAt: new Date(),
    });

    return {
      success: false,
      error: lastError?.message || 'Token refresh failed',
      shouldMarkWarning: true,
      shouldDisconnect: false,
    };
  };

  public checkAndRefresh = async (
    accountId: string,
    tokenInfo: TokenInfo,
    refresher: ITokenRefresher,
    accountUpdater: IAccountUpdater
  ): Promise<{ refreshed: boolean; result?: TokenRefreshResult }> => {
    const validation = this.validateToken(tokenInfo);

    if (validation.suggestedAction === 'refresh' && tokenInfo.refreshToken) {
      this.logger.info('Token expiring soon, initiating refresh', {
        accountId,
        metadata: { daysUntilExpiry: validation.daysUntilExpiry },
      });

      const result = await this.refreshWithRetry(accountId, tokenInfo, refresher, accountUpdater);
      return { refreshed: result.success, result };
    }

    if (validation.suggestedAction === 'reconnect') {
      this.logger.warn('Token expired, user reconnection required', { accountId });

      await accountUpdater.updateStatus(accountId, AccountStatus.EXPIRED, {
        type: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.ERROR,
        message: 'Token has expired',
        detectedAt: new Date(),
      });

      return {
        refreshed: false,
        result: {
          success: false,
          error: 'Token expired, reconnection required',
          shouldMarkWarning: true,
        },
      };
    }

    return { refreshed: false };
  };

  private isRefreshTokenRevoked = (error: unknown): boolean => {
    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      return (
        message.includes('revoked') ||
        message.includes('invalid_grant') ||
        message.includes('token has been expired or revoked')
      );
    }
    return false;
  };

  private calculateBackoff = (attempt: number): number => {
    const delay =
      RETRY_CONFIG.INITIAL_DELAY_MS * Math.pow(RETRY_CONFIG.BACKOFF_MULTIPLIER, attempt - 1);
    return Math.min(delay, RETRY_CONFIG.MAX_DELAY_MS);
  };

  private delay = (ms: number): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, ms));
  };
}

class FacebookTokenManager extends TokenManager {
  constructor(logger: ILogger) {
    super(logger, {
      ...TOKEN_CONFIG,
      REFRESH_THRESHOLD_DAYS: 7,
    });
  }
}

class GoogleTokenManager extends TokenManager {
  constructor(logger: ILogger) {
    super(logger, {
      ...TOKEN_CONFIG,
      REFRESH_THRESHOLD_DAYS: 0,
    });
  }
}

class TikTokTokenManager extends TokenManager {
  constructor(logger: ILogger) {
    super(logger, {
      ...TOKEN_CONFIG,
      REFRESH_THRESHOLD_DAYS: 0,
    });
  }
}

export {
  FacebookTokenManager,
  GoogleTokenManager,
  HealthIssue,
  IAccountUpdater,
  ITokenRefresher,
  TikTokTokenManager,
  TokenInfo,
  TokenManager,
  TokenRefreshResult,
  TokenValidationResult,
};
