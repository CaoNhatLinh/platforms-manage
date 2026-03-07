import { ILogger } from '../../domain/ports/ILogger';
interface INotificationRepository {
  create(notification: {
    userId: string;
    type: string;
    title: string;
    message: string;
    severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
    metadata?: Record<string, unknown>;
  }): Promise<void>;
}

export interface AccountInfo {
  id: string;
  name: string;
  provider: string;
}

export type IssueSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export type IssueType =
  | 'TOKEN_EXPIRED'
  | 'TOKEN_EXPIRING_SOON'
  | 'PERMISSION_REVOKED'
  | 'INVALID_CREDENTIALS'
  | 'RATE_LIMIT'
  | 'CONNECTION_FAILED';

export class AccountIssueNotifier {
  constructor(
    private readonly notificationRepo: INotificationRepository,
    private readonly logger: ILogger
  ) {}

  public async notifyAccountIssue(
    userId: string,
    accountInfo: AccountInfo,
    issueType: IssueType,
    severity: IssueSeverity
  ): Promise<void> {
    const { title, message } = this.formatIssueMessage(accountInfo, issueType);

    await this.notificationRepo.create({
      userId,
      type: 'ACCOUNT_ISSUE',
      title,
      message,
      severity,
      metadata: {
        accountId: accountInfo.id,
        accountName: accountInfo.name,
        provider: accountInfo.provider,
        issueType,
      },
    });

    this.logger.info('Account issue notification created', {
      requestId: '',
      businessId: userId,
      platform: accountInfo.provider,
      action: 'notify_account_issue',
      metadata: { issueType, severity },
    });
  }

  public async notifyMultipleIssues(
    userId: string,
    issues: {
      accountId: string;
      issue: { type: string; message: string };
      severity: IssueSeverity;
      accountInfo: AccountInfo;
    }[]
  ): Promise<void> {
    const summary = this.generateIssueSummary(issues);

    await this.notificationRepo.create({
      userId,
      type: 'ACCOUNT_HEALTH_SUMMARY',
      title: 'Cảnh báo kết nối tài khoản',
      message: summary,
      severity: this.getHighestSeverity(issues.map((i) => i.severity)),
      metadata: {
        affectedAccounts: issues.length,
        issues: issues.map((i) => ({
          accountId: i.accountId,
          type: i.issue.type,
        })),
      },
    });

    this.logger.info('Multiple account issues notified', {
      requestId: '',
      businessId: userId,
      platform: 'multi',
      action: 'notify_multiple_issues',
      metadata: { issueCount: issues.length },
    });
  }

  private formatIssueMessage(
    accountInfo: AccountInfo,
    issueType: IssueType
  ): { title: string; message: string } {
    const accountLabel = `${accountInfo.name} (${accountInfo.provider})`;

    const messages: Record<IssueType, { title: string; message: string }> = {
      TOKEN_EXPIRED: {
        title: 'Token đã hết hạn',
        message: `Tài khoản ${accountLabel} cần kết nối lại để tiếp tục sử dụng.`,
      },
      TOKEN_EXPIRING_SOON: {
        title: 'Token expiring soon',
        message: `Account ${accountLabel} will expire within 7 days. Please renew the connection.`,
      },
      PERMISSION_REVOKED: {
        title: 'Quyền truy cập bị thu hồi',
        message: `Tài khoản ${accountLabel} đã bị thu hồi quyền. Vui lòng kết nối lại.`,
      },
      INVALID_CREDENTIALS: {
        title: 'Thông tin xác thực không hợp lệ',
        message: `Không thể xác thực tài khoản ${accountLabel}. Vui lòng kết nối lại.`,
      },
      RATE_LIMIT: {
        title: 'Vượt quá giới hạn API',
        message: `Tài khoản ${accountLabel} đã vượt quá giới hạn sử dụng. Vui lòng thử lại sau.`,
      },
      CONNECTION_FAILED: {
        title: 'Kết nối thất bại',
        message: `Không thể kết nối tới ${accountLabel}. Vui lòng kiểm tra lại.`,
      },
    };

    return (
      messages[issueType] || {
        title: 'Lỗi tài khoản',
        message: `Có vấn đề với tài khoản ${accountLabel}.`,
      }
    );
  }

  private generateIssueSummary(
    issues: { accountInfo: AccountInfo; issue: { type: string } }[]
  ): string {
    const accountNames = issues.map((i) => i.accountInfo.name).join(', ');

    return `Phát hiện ${issues.length} tài khoản có vấn đề: ${accountNames}. Vui lòng kiểm tra và kết nối lại.`;
  }

  private getHighestSeverity(severities: IssueSeverity[]): IssueSeverity {
    const order: IssueSeverity[] = ['INFO', 'WARNING', 'ERROR', 'CRITICAL'];

    return severities.reduce((highest, current) => {
      return order.indexOf(current) > order.indexOf(highest) ? current : highest;
    }, 'INFO' as IssueSeverity);
  }
}

export function mapHealthSeverityToNotification(healthSeverity: string): IssueSeverity {
  const mapping: Record<string, IssueSeverity> = {
    INFO: 'INFO',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    CRITICAL: 'CRITICAL',
  };

  return mapping[healthSeverity] || 'WARNING';
}
