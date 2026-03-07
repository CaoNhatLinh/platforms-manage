import { DomainError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';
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

export interface PublicationContext {
  userId: string;
  accountId: string;
  platform: string;
  postId?: string;
  contentType?: 'post' | 'reel' | 'story';
}

export interface RecoverySuggestion {
  action: 'RETRY' | 'RECONNECT_ACCOUNT' | 'CONTACT_SUPPORT' | 'ADJUST_CONTENT';
  message: string;
  automated?: boolean;
}

export class PublicationErrorHandler {
  constructor(
    private readonly logger: ILogger,
    private readonly notificationRepo: INotificationRepository
  ) { }

  public async handlePublicationError(
    error: Error | DomainError,
    context: PublicationContext
  ): Promise<RecoverySuggestion> {
    const domainError = this.normalizeToDomainError(error, context);
    this.logError(domainError, context);
    await this.createNotification(domainError, context);
    return this.getRecoverySuggestion(domainError);
  }

  private normalizeToDomainError(
    error: Error | DomainError,
    context: PublicationContext
  ): DomainError {
    if (error instanceof DomainError) {
      return error;
    }
    const errorMessage = error.message.toLowerCase();

    if (errorMessage.includes('token') || errorMessage.includes('unauthorized')) {
      return new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.HIGH,
        safeMessage: 'Session has expired. Please reconnect your account.',
        context: {
          platform: context.platform,
          action: 'publish',
          requestId: '',
          businessId: context.userId,
        },
        isRecoverable: true,
      });
    }

    if (errorMessage.includes('rate limit') || errorMessage.includes('quota')) {
      return new DomainError({
        code: ErrorCode.RATE_LIMITED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'API limit exceeded. Please try again later.',
        context: {
          platform: context.platform,
          action: 'publish',
          requestId: '',
          businessId: context.userId,
        },
        isRecoverable: true,
      });
    }

    if (errorMessage.includes('permission') || errorMessage.includes('forbidden')) {
      return new DomainError({
        code: ErrorCode.FORBIDDEN,
        severity: ErrorSeverity.HIGH,
        safeMessage:
          'You do not have permission to perform this action. Please check your access permissions.',
        context: {
          platform: context.platform,
          action: 'publish',
          requestId: '',
          businessId: context.userId,
        },
        isRecoverable: true,
      });
    }

    if (
      errorMessage.includes('media') ||
      errorMessage.includes('video') ||
      errorMessage.includes('image')
    ) {
      return new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Invalid media file. Please check the format and size.',
        context: {
          platform: context.platform,
          action: 'publish',
          requestId: '',
          businessId: context.userId,
        },
        isRecoverable: true,
      });
    }
    return new DomainError({
      code: ErrorCode.PLATFORM_ERROR,
      severity: ErrorSeverity.MEDIUM,
      safeMessage: 'Post failed. Please try again.',
      context: {
        platform: context.platform,
        action: 'publish',
        requestId: '',
        businessId: context.userId,
        originalError: error.message,
      },
      isRecoverable: true,
    });
  }

  private logError(error: DomainError, context: PublicationContext): void {
    this.logger.error(
      'Publication failed',
      {
        requestId: '',
        businessId: context.userId,
        platform: context.platform,
        action: 'publish',
        metadata: {
          accountId: context.accountId,
          postId: context.postId,
          contentType: context.contentType,
          errorCode: error.code,
          errorMessage: error.safeMessage,
          originalError: error.context.originalError ?? error.message,
        },
      },
      error
    );
  }

  private async createNotification(error: DomainError, context: PublicationContext): Promise<void> {
    const severity = this.mapSeverityToNotification(error.severity);

    await this.notificationRepo.create({
      userId: context.userId,
      type: 'PUBLICATION_FAILED',
      title: 'Đăng bài thất bại',
      message: error.safeMessage,
      severity,
      metadata: {
        accountId: context.accountId,
        platform: context.platform,
        postId: context.postId,
        errorCode: error.code,
      },
    });
  }

  private getRecoverySuggestion(error: DomainError): RecoverySuggestion {
    const RECOVERY_SUGGESTIONS: Partial<Record<ErrorCode, RecoverySuggestion>> = {
      [ErrorCode.UNAUTHORIZED]: {
        action: 'RECONNECT_ACCOUNT',
        message: 'Please reconnect your account to continue posting.',
        automated: false,
      },
      [ErrorCode.RATE_LIMITED]: {
        action: 'RETRY',
        message: 'Please try again after 15 minutes.',
        automated: true,
      },
      [ErrorCode.FORBIDDEN]: {
        action: 'RECONNECT_ACCOUNT',
        message: 'Please check and re-grant permissions to the application.',
        automated: false,
      },
      [ErrorCode.VALIDATION_FAILED]: {
        action: 'ADJUST_CONTENT',
        message: 'Please check the content and media files again.',
        automated: false,
      },
    };

    return RECOVERY_SUGGESTIONS[error.code] ?? {
      action: 'RETRY',
      message: 'Please try again. If the error persists, contact support.',
      automated: false,
    };
  }

  private mapSeverityToNotification(
    severity: ErrorSeverity
  ): 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL' {
    const mapping: Record<ErrorSeverity, 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL'> = {
      [ErrorSeverity.LOW]: 'INFO',
      [ErrorSeverity.MEDIUM]: 'WARNING',
      [ErrorSeverity.HIGH]: 'ERROR',
      [ErrorSeverity.CRITICAL]: 'CRITICAL',
      [ErrorSeverity.WARNING]: 'WARNING',
    };

    return mapping[severity] || 'WARNING';
  }
}
