enum ErrorCode {
  CONTENT_TOO_LONG = 'CONTENT_TOO_LONG',
  FORBIDDEN = 'FORBIDDEN',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  MEDIA_NOT_SUPPORTED = 'MEDIA_NOT_SUPPORTED',
  MEDIA_REQUIRED = 'MEDIA_REQUIRED',
  MIXED_MEDIA_NOT_ALLOWED = 'MIXED_MEDIA_NOT_ALLOWED',
  NOT_FOUND = 'NOT_FOUND',
  OPERATION_NOT_SUPPORTED = 'OPERATION_NOT_SUPPORTED',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  PLATFORM_ERROR = 'PLATFORM_ERROR',
  PLATFORM_UNAVAILABLE = 'PLATFORM_UNAVAILABLE',
  PUBLISHING_FAILED = 'PUBLISHING_FAILED',
  RATE_LIMITED = 'RATE_LIMITED',
  SCHEDULING_FAILED = 'SCHEDULING_FAILED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  TIMEOUT = 'TIMEOUT',
  UNAUTHORIZED = 'UNAUTHORIZED',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
}

enum ErrorSeverity {
  CRITICAL = 'CRITICAL',
  HIGH = 'HIGH',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  WARNING = 'WARNING',
}

interface DomainErrorContext {
  readonly requestId: string;
  readonly businessId: string;
  readonly platform: string;
  readonly action: string;
  readonly metadata?: Record<string, unknown>;
  readonly originalError?: string;
}

class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly severity: ErrorSeverity;
  public readonly safeMessage: string;
  public readonly context: DomainErrorContext;
  public readonly isRecoverable: boolean;
  public readonly causedBy?: Error;

  constructor(params: {
    code: ErrorCode;
    severity: ErrorSeverity;
    safeMessage: string;
    context: DomainErrorContext;
    isRecoverable: boolean;
    causedBy?: Error;
  }) {
    super(params.safeMessage);
    this.code = params.code;
    this.severity = params.severity;
    this.safeMessage = params.safeMessage;
    this.context = params.context;
    this.isRecoverable = params.isRecoverable;
    this.causedBy = params.causedBy;
    Error.captureStackTrace(this, this.constructor);
  }

  public toJSON = (): Record<string, unknown> => ({
    code: this.code,
    severity: this.severity,
    message: this.safeMessage,
    context: this.context,
    isRecoverable: this.isRecoverable,
  });
}

class ValidationError extends DomainError {
  constructor(context: DomainErrorContext, reason: string) {
    super({
      code: ErrorCode.VALIDATION_FAILED,
      severity: ErrorSeverity.LOW,
      safeMessage: reason,
      context,
      isRecoverable: false,
    });
  }
}

class TokenError extends DomainError {
  constructor(context: DomainErrorContext, isExpired: boolean) {
    super({
      code: isExpired ? ErrorCode.TOKEN_EXPIRED : ErrorCode.TOKEN_INVALID,
      severity: ErrorSeverity.MEDIUM,
      safeMessage: isExpired ? 'Access token expired' : 'Access token is invalid',
      context,
      isRecoverable: isExpired,
    });
  }
}

class TokenExpiredError extends TokenError {
  constructor(context: DomainErrorContext) {
    super(context, true);
  }
}

class RateLimitError extends DomainError {
  constructor(context: DomainErrorContext, retryAfterSeconds?: number) {
    super({
      code: ErrorCode.RATE_LIMITED,
      severity: ErrorSeverity.MEDIUM,
      safeMessage: `Rate limit exceeded${retryAfterSeconds ? `. Retry after ${retryAfterSeconds}s` : ''}`,
      context,
      isRecoverable: true,
    });
  }
}

class PublishingError extends DomainError {
  constructor(context: DomainErrorContext, reason: string, causedBy?: Error) {
    super({
      code: ErrorCode.PUBLISHING_FAILED,
      severity: ErrorSeverity.HIGH,
      safeMessage: reason,
      context,
      isRecoverable: false,
      causedBy,
    });
  }
}

export {
  DomainError,
  DomainErrorContext,
  ErrorCode,
  ErrorSeverity,
  PublishingError,
  RateLimitError,
  TokenError,
  TokenExpiredError,
  ValidationError,
};
