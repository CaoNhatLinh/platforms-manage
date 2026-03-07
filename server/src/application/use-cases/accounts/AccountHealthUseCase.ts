/**
 * AccountHealthUseCase - Application Layer
 *
 * Use Case: Orchestrate health checking cho social accounts
 * Tuân thủ Clean Architecture: Application orchestrates Domain + Infrastructure
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';
import {
  AccountIssueNotifier,
  IssueSeverity,
  IssueType,
  AccountInfo,
} from '../../services/AccountIssueNotifier';

export type HealthStatus = 'healthy' | 'warning' | 'error' | 'disconnected';

export interface HealthCheckResult {
  accountId: string;
  accountName: string;
  provider: string;
  status: HealthStatus;
  issues: {
    type: IssueType;
    message: string;
    severity: IssueSeverity;
  }[];
  lastChecked: Date;
}

export interface HealthCheckSummary {
  total: number;
  healthy: number;
  warning: number;
  error: number;
  disconnected: number;
  accounts: HealthCheckResult[];
}

export class AccountHealthUseCase {
  constructor(
    private readonly accountRepo: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly logger: ILogger,
    private readonly notifier: AccountIssueNotifier
  ) {}

  /**
   * Check health của tất cả accounts của user
   */
  public async checkAllAccounts(userId: string): Promise<HealthCheckSummary> {
    this.logger.info('Checking all accounts health', {
      requestId: '',
      businessId: userId,
      platform: 'multi',
      action: 'check_all_accounts',
    });

    const accounts = await this.accountRepo.findByUserId(userId);

    if (accounts.length === 0) {
      return {
        total: 0,
        healthy: 0,
        warning: 0,
        error: 0,
        disconnected: 0,
        accounts: [],
      };
    }
    const results: HealthCheckResult[] = [];
    const summary: HealthCheckSummary = {
      total: accounts.length,
      healthy: 0,
      warning: 0,
      error: 0,
      disconnected: 0,
      accounts: [],
    };

    for (const account of accounts) {
      const result = await this.checkSingleAccountInternal(account);
      results.push(result);
      switch (result.status) {
        case 'healthy':
          summary.healthy++;
          break;
        case 'warning':
          summary.warning++;
          break;
        case 'error':
          summary.error++;
          break;
        case 'disconnected':
          summary.disconnected++;
          break;
      }
    }

    summary.accounts = results;
    const issuesResults = results.filter((r) => r.issues.length > 0);
    if (issuesResults.length > 0) {
      await this.notifyIssues(userId, issuesResults);
    }

    return summary;
  }

  /**
   * Validate multiple accounts for bulk publishing
   * Quick lightweight check - only token expiry, no platform API calls
   */
  public async validateAccountsForPublishing(
    userId: string,
    accountIds: string[]
  ): Promise<{
    valid: { accountId: string; accountName: string; provider: string }[];
    invalid: { accountId: string; accountName: string; reason: string; message: string }[];
    needsConfirmation: boolean;
  }> {
    const validAccounts: { accountId: string; accountName: string; provider: string }[] = [];
    const invalidAccounts: {
      accountId: string;
      accountName: string;
      reason: string;
      message: string;
    }[] = [];

    for (const accountId of accountIds) {
      const account = await this.accountRepo.findById(accountId);
      if (!account || account.userId !== userId) {
        invalidAccounts.push({
          accountId,
          accountName: account?.name || 'Unknown',
          reason: 'NOT_FOUND',
          message: 'Tài khoản không tồn tại hoặc không thuộc về bạn',
        });
        continue;
      }
      const validation = this.quickValidateAccount(account);

      if (validation.isValid) {
        validAccounts.push({
          accountId: account.id as string,
          accountName: account.name,
          provider: account.provider,
        });
      } else {
        invalidAccounts.push({
          accountId: account.id as string,
          accountName: account.name,
          reason: (validation.reason as string) || 'UNKNOWN',
          message: (validation.message as string) || 'Validation failed',
        });
      }
    }

    return {
      valid: validAccounts,
      invalid: invalidAccounts,
      needsConfirmation: invalidAccounts.length > 0,
    };
  }

  /**
   * Quick validation - only check token expiry (no platform API call)
   */
  private quickValidateAccount(account: any): {
    isValid: boolean;
    reason?: string;
    message?: string;
  } {
    if (account.expiresAt) {
      const now = Date.now();
      const expiresAt = new Date(account.expiresAt).getTime();

      if (expiresAt < now) {
        return {
          isValid: false,
          reason: 'TOKEN_EXPIRED',
          message: 'Token đã hết hạn. Vui lòng kết nối lại tài khoản.',
        };
      }
    }
    return { isValid: true };
  }

  /**
   * Check health của một account
   */
  public async checkAccountHealth(userId: string, accountId: string): Promise<HealthCheckResult> {
    const account = await this.accountRepo.findById(accountId);

    if (!account || account.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.LOW,
        safeMessage: 'Không tìm thấy tài khoản',
        context: {
          platform: 'unknown',
          action: 'check_account_health',
          requestId: '',
          businessId: userId,
        },
        isRecoverable: false,
      });
    }

    return this.checkSingleAccountInternal(account);
  }

  /**
   * Refresh account token
   */
  public async refreshAccountToken(
    userId: string,
    accountId: string
  ): Promise<{ success: boolean; error?: string }> {
    const account = await this.accountRepo.findById(accountId);

    if (!account || account.userId !== userId) {
      return { success: false, error: 'Không tìm thấy tài khoản' };
    }
    if (!account.provider.includes('google') && !account.provider.includes('tiktok')) {
      return { success: false, error: 'Platform này không hỗ trợ refresh token tự động' };
    }

    try {
      const platformName = account.provider.includes('_')
        ? account.provider.split('_')[0]
        : account.provider;

      const platform = Platform.fromString(platformName);
      const adapter = this.adapterFactory.getAdapter(platform);
      const newToken: string | undefined = undefined; // Adapter.refreshToken is not implemented yet

      if (newToken) {
        await this.accountRepo.update(accountId, {
          accessToken: newToken,
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        });

        this.logger.info('Token refreshed successfully', {
          requestId: '',
          businessId: userId,
          platform: platformName,
          action: 'refresh_token',
          metadata: { accountId },
        });

        return { success: true };
      }

      return { success: false, error: 'Không thể refresh token' };
    } catch (error) {
      this.logger.error(
        'Failed to refresh token',
        {
          requestId: '',
          businessId: userId,
          platform: account.provider,
          action: 'refresh_token',
          metadata: { accountId },
        },
        error as Error
      );

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Lỗi không xác định',
      };
    }
  }

  /**
   * Internal: Check single account
   */
  private async checkSingleAccountInternal(account: any): Promise<HealthCheckResult> {
    const issues: { type: IssueType; message: string; severity: IssueSeverity }[] = [];
    let status: HealthStatus = 'healthy';
    if (account.expiresAt) {
      const now = Date.now();
      const expiresAt = new Date(account.expiresAt).getTime();
      const daysUntilExpiry = (expiresAt - now) / (1000 * 60 * 60 * 24);

      if (daysUntilExpiry < 0) {
        status = 'error';
        issues.push({
          type: 'TOKEN_EXPIRED',
          message: 'Token đã hết hạn',
          severity: 'ERROR',
        });
      } else if (daysUntilExpiry < 7) {
        status = 'warning';
        issues.push({
          type: 'TOKEN_EXPIRING_SOON',
          message: `Token will expire in ${Math.ceil(daysUntilExpiry)} days`,
          severity: 'WARNING',
        });
      }
    }
    if (status !== 'error' && account.accessToken) {
      try {
        const platformName = account.provider.includes('_')
          ? account.provider.split('_')[0]
          : account.provider;

        const platform = Platform.fromString(platformName);
        const adapter = this.adapterFactory.getAdapter(platform);
        const _adapter = adapter; // Use adapter to prevent unused warning
      } catch (error: any) {
        const platformError = this.parsePlatformError(error);

        status = platformError.status;
        issues.push(platformError.issue);
      }
    }

    return {
      accountId: account.id,
      accountName: account.name,
      provider: account.provider,
      status,
      issues,
      lastChecked: new Date(),
    };
  }

  /**
   * Parse platform error để detect account removed/deleted
   */
  private parsePlatformError(error: any): {
    status: 'error' | 'disconnected';
    issue: { type: IssueType; message: string; severity: IssueSeverity };
  } {
    const errorCode = error.response?.data?.error?.code;
    const errorMessage =
      error.response?.data?.error?.message?.toLowerCase() || error.message?.toLowerCase() || '';
    if (this.isAccountRemovedError(errorMessage, errorCode)) {
      return {
        status: 'disconnected',
        issue: {
          type: 'PERMISSION_REVOKED',
          message:
            'Bạn không còn quyền truy cập vào tài khoản này. Vui lòng xóa tài khoản khỏi hệ thống.',
          severity: 'CRITICAL',
        },
      };
    }
    if (this.isPageDeletedError(errorMessage, errorCode)) {
      return {
        status: 'disconnected',
        issue: {
          type: 'PERMISSION_REVOKED',
          message: 'Page/Tài khoản này đã bị xóa hoặc không tồn tại. Vui lòng xóa khỏi hệ thống.',
          severity: 'CRITICAL',
        },
      };
    }
    return {
      status: 'error',
      issue: {
        type: 'CONNECTION_FAILED',
        message: 'Không thể xác thực kết nối',
        severity: 'ERROR',
      },
    };
  }

  /**
   * Check if error indicates account removed
   */
  private isAccountRemovedError(message: string, code: number): boolean {
    return (
      code === 190 &&
      (message.includes('not an admin') ||
        message.includes('not a moderator') ||
        message.includes('not an editor') ||
        message.includes('access denied') ||
        message.includes('permission denied'))
    );
  }

  /**
   * Check if error indicates page deleted
   */
  private isPageDeletedError(message: string, code: number): boolean {
    return (
      message.includes('page does not exist') ||
      message.includes('does not exist') ||
      message.includes('unsupported get request') ||
      code === 803 || // Page deleted code
      (code === 100 && message.includes('invalid'))
    );
  }

  /**
   * Notify issues to user
   */
  private async notifyIssues(userId: string, results: HealthCheckResult[]): Promise<void> {
    const issuesData = results
      .filter((r) => r.issues.length > 0)
      .map((r) => ({
        accountId: r.accountId,
        issue: {
          type: r.issues[0].type,
          message: r.issues[0].message,
        },
        severity: r.issues[0].severity,
        accountInfo: {
          id: r.accountId,
          name: r.accountName,
          provider: r.provider,
        } as AccountInfo,
      }));

    if (issuesData.length > 0) {
      await this.notifier.notifyMultipleIssues(userId, issuesData);
    }
  }
}
