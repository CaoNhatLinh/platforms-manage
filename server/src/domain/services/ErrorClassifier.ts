import {
  AccountStatus,
  ErrorCategory,
  HealthIssueSeverity,
  HealthIssueType,
  PLATFORM_ERROR_CODES,
} from '../constants/account.constants';

const RATE_LIMIT_RETRY_MS = 60000;
const NETWORK_RETRY_MS = 5000;

interface ClassifiedError {
  category: ErrorCategory;
  issueType: HealthIssueType;
  severity: HealthIssueSeverity;
  suggestedStatus: AccountStatus;
  isRetryable: boolean;
  retryAfterMs?: number;
  userMessage: string;
  technicalDetails: string;
  requiresUserAction: boolean;
  userAction?: 'reconnect' | 'check_permissions' | 'contact_support' | 'wait';
}

interface RawError {
  message?: string;
  code?: number | string;
  statusCode?: number;
  response?: {
    data?: {
      error?: {
        code?: number;
        message?: string;
        type?: string;
        error_subcode?: number;
      };
    };
  };
  error_code?: number;
  errors?: { reason?: string; domain?: string }[];
}

class ErrorClassifier {
  public static classify = (error: RawError, platform?: string): ClassifiedError => {
    const p = platform?.toLowerCase() || '';

    if (p.includes('facebook') || p.includes('instagram')) return this.classifyFacebookError(error);
    if (p.includes('google') || p.includes('youtube')) return this.classifyGoogleError(error);
    if (p.includes('tiktok')) return this.classifyTikTokError(error);

    if (error.response?.data?.error?.code) return this.classifyFacebookError(error);
    if (error.error_code) return this.classifyTikTokError(error);
    if (error.errors) return this.classifyGoogleError(error);

    return this.classifyByStatusCode(error.statusCode, error.message || 'Unknown error', 'Unknown');
  };

  private static classifyFacebookError = (error: RawError): ClassifiedError => {
    const fbError = error.response?.data?.error;
    const code = fbError?.code ?? error.code;
    const subcode = fbError?.error_subcode;
    const message = fbError?.message ?? error.message ?? 'Unknown Facebook error';
    const FB = PLATFORM_ERROR_CODES.FACEBOOK;

    if (code === FB.PERMISSION_ERROR) {
      return {
        category: ErrorCategory.PERMISSION,
        issueType: HealthIssueType.PERMISSION_LOST,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.WARNING,
        isRetryable: false,
        userMessage: 'You no longer have access to this page. Please reconnect.',
        technicalDetails: `Facebook permission error: ${message}`,
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (code === FB.OAUTH_ERROR) {
      if (subcode === 458 || subcode === 460) {
        return {
          category: ErrorCategory.TOKEN,
          issueType: HealthIssueType.TOKEN_REVOKED,
          severity: HealthIssueSeverity.ERROR,
          suggestedStatus: AccountStatus.RECONNECT_REQUIRED,
          isRetryable: false,
          userMessage: 'Access token has been revoked. Please reconnect your account.',
          technicalDetails: `OAuth revoked: subcode ${subcode}`,
          requiresUserAction: true,
          userAction: 'reconnect',
        };
      }

      return {
        category: ErrorCategory.TOKEN,
        issueType: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.EXPIRED,
        isRetryable: false,
        userMessage: 'Session has expired. Please reconnect.',
        technicalDetails: `OAuth error: ${message}`,
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (code === FB.ACCESS_TOKEN_EXPIRED) {
      return {
        category: ErrorCategory.TOKEN,
        issueType: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.EXPIRED,
        isRetryable: false,
        userMessage: 'Token truy cập đã hết hạn.',
        technicalDetails: 'Facebook access token expired',
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (code === FB.PAGE_NOT_FOUND) {
      return {
        category: ErrorCategory.NOT_FOUND,
        issueType: HealthIssueType.PAGE_NOT_FOUND,
        severity: HealthIssueSeverity.CRITICAL,
        suggestedStatus: AccountStatus.DISCONNECTED,
        isRetryable: false,
        userMessage: 'Trang Facebook không tồn tại hoặc đã bị xóa.',
        technicalDetails: `Page not found: ${message}`,
        requiresUserAction: true,
        userAction: 'contact_support',
      };
    }

    if (code === FB.RATE_LIMIT) {
      return {
        category: ErrorCategory.RATE_LIMIT,
        issueType: HealthIssueType.RATE_LIMITED,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: RATE_LIMIT_RETRY_MS,
        userMessage: 'Too many requests sent. Please try again later.',
        technicalDetails: 'Facebook rate limit exceeded',
        requiresUserAction: false,
        userAction: 'wait',
      };
    }

    if (code === FB.PAGE_RESTRICTED) {
      return {
        category: ErrorCategory.ACCOUNT_ISSUE,
        issueType: HealthIssueType.ACCOUNT_RESTRICTED,
        severity: HealthIssueSeverity.CRITICAL,
        suggestedStatus: AccountStatus.DISCONNECTED,
        isRetryable: false,
        userMessage: 'Trang bị hạn chế hoặc chưa được phê duyệt.',
        technicalDetails: `Page restricted: ${message}`,
        requiresUserAction: true,
        userAction: 'contact_support',
      };
    }

    if (code === FB.USER_CHECKPOINTED) {
      return {
        category: ErrorCategory.ACCOUNT_ISSUE,
        issueType: HealthIssueType.ACCOUNT_RESTRICTED,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.WARNING,
        isRetryable: false,
        userMessage: 'Facebook account needs verification. Please check Facebook.',
        technicalDetails: 'User checkpointed - requires Facebook verification',
        requiresUserAction: true,
        userAction: 'check_permissions',
      };
    }

    return this.classifyByStatusCode(error.statusCode, message, 'Facebook');
  };

  private static classifyGoogleError = (error: RawError): ClassifiedError => {
    const statusCode = error.statusCode ?? error.code;
    const message = error.message ?? 'Unknown Google error';
    const errorsArr = error.errors || [];
    const GOOGLE = PLATFORM_ERROR_CODES.GOOGLE;

    const hasInsufficientScope = errorsArr.some((e) => e.reason === 'insufficientPermissions');
    const hasQuotaExceeded = errorsArr.some((e) => e.reason === 'quotaExceeded');
    const hasNotFound = errorsArr.some((e) => e.reason === 'notFound');

    if (hasInsufficientScope) {
      return {
        category: ErrorCategory.PERMISSION,
        issueType: HealthIssueType.PERMISSION_LOST,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.RECONNECT_REQUIRED,
        isRetryable: false,
        userMessage: 'Missing access permissions. Please reconnect with full permissions.',
        technicalDetails: 'Google insufficient scope error',
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (hasQuotaExceeded) {
      return {
        category: ErrorCategory.RATE_LIMIT,
        issueType: HealthIssueType.RATE_LIMITED,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: RATE_LIMIT_RETRY_MS,
        userMessage: 'API limit exceeded. Please try again later.',
        technicalDetails: 'Google quota exceeded',
        requiresUserAction: false,
        userAction: 'wait',
      };
    }

    if (hasNotFound || statusCode === GOOGLE.NOT_FOUND) {
      return {
        category: ErrorCategory.NOT_FOUND,
        issueType: HealthIssueType.PAGE_NOT_FOUND,
        severity: HealthIssueSeverity.CRITICAL,
        suggestedStatus: AccountStatus.DISCONNECTED,
        isRetryable: false,
        userMessage: 'Tài khoản hoặc kênh không tồn tại.',
        technicalDetails: `Google resource not found: ${message}`,
        requiresUserAction: true,
        userAction: 'contact_support',
      };
    }

    if (statusCode === GOOGLE.UNAUTHORIZED) {
      return {
        category: ErrorCategory.TOKEN,
        issueType: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.EXPIRED,
        isRetryable: false,
        userMessage: 'Phiên đăng nhập Google đã hết hạn.',
        technicalDetails: 'Google OAuth token expired or invalid',
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (statusCode === GOOGLE.FORBIDDEN) {
      return {
        category: ErrorCategory.PERMISSION,
        issueType: HealthIssueType.PERMISSION_LOST,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.WARNING,
        isRetryable: false,
        userMessage: 'Không có quyền truy cập tài nguyên này.',
        technicalDetails: `Google forbidden: ${message}`,
        requiresUserAction: true,
        userAction: 'check_permissions',
      };
    }

    if (statusCode === GOOGLE.RATE_LIMIT) {
      return {
        category: ErrorCategory.RATE_LIMIT,
        issueType: HealthIssueType.RATE_LIMITED,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: RATE_LIMIT_RETRY_MS,
        userMessage: 'Too many requests. Please try again later.',
        technicalDetails: 'Google rate limit (429)',
        requiresUserAction: false,
        userAction: 'wait',
      };
    }

    return this.classifyByStatusCode(statusCode as number, message, 'Google');
  };

  private static classifyTikTokError = (error: RawError): ClassifiedError => {
    const errorCode = error.error_code ?? error.code;
    const message = error.message ?? 'Unknown TikTok error';
    const TT = PLATFORM_ERROR_CODES.TIKTOK;

    if (errorCode === TT.ACCESS_TOKEN_INVALID) {
      return {
        category: ErrorCategory.TOKEN,
        issueType: HealthIssueType.TOKEN_REVOKED,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.RECONNECT_REQUIRED,
        isRetryable: false,
        userMessage: 'Token TikTok không hợp lệ. Vui lòng kết nối lại.',
        technicalDetails: 'TikTok access token invalid',
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (errorCode === TT.ACCESS_TOKEN_EXPIRED) {
      return {
        category: ErrorCategory.TOKEN,
        issueType: HealthIssueType.TOKEN_EXPIRED,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.WARNING,
        isRetryable: false,
        userMessage: 'Token TikTok đã hết hạn.',
        technicalDetails: 'TikTok access token expired',
        requiresUserAction: false,
      };
    }

    if (errorCode === TT.SCOPE_NOT_AUTHORIZED) {
      return {
        category: ErrorCategory.PERMISSION,
        issueType: HealthIssueType.PERMISSION_LOST,
        severity: HealthIssueSeverity.ERROR,
        suggestedStatus: AccountStatus.RECONNECT_REQUIRED,
        isRetryable: false,
        userMessage: 'Thiếu quyền truy cập TikTok. Vui lòng kết nối lại.',
        technicalDetails: 'TikTok scope not authorized',
        requiresUserAction: true,
        userAction: 'reconnect',
      };
    }

    if (errorCode === TT.RATE_LIMIT) {
      return {
        category: ErrorCategory.RATE_LIMIT,
        issueType: HealthIssueType.RATE_LIMITED,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: RATE_LIMIT_RETRY_MS,
        userMessage: 'Quá nhiều yêu cầu TikTok. Vui lòng thử lại sau.',
        technicalDetails: 'TikTok rate limit exceeded',
        requiresUserAction: false,
        userAction: 'wait',
      };
    }

    if (errorCode === TT.USER_NOT_FOUND) {
      return {
        category: ErrorCategory.NOT_FOUND,
        issueType: HealthIssueType.PAGE_NOT_FOUND,
        severity: HealthIssueSeverity.CRITICAL,
        suggestedStatus: AccountStatus.DISCONNECTED,
        isRetryable: false,
        userMessage: 'Tài khoản TikTok không tồn tại.',
        technicalDetails: 'TikTok user not found',
        requiresUserAction: true,
        userAction: 'contact_support',
      };
    }

    if (errorCode === TT.ACCOUNT_RESTRICTED) {
      return {
        category: ErrorCategory.ACCOUNT_ISSUE,
        issueType: HealthIssueType.ACCOUNT_BANNED,
        severity: HealthIssueSeverity.CRITICAL,
        suggestedStatus: AccountStatus.DISCONNECTED,
        isRetryable: false,
        userMessage: 'Tài khoản TikTok bị hạn chế hoặc đình chỉ.',
        technicalDetails: 'TikTok account restricted/banned',
        requiresUserAction: true,
        userAction: 'contact_support',
      };
    }

    return this.classifyByStatusCode(error.statusCode, message, 'TikTok');
  };

  private static classifyByStatusCode = (
    statusCode: number | undefined,
    message: string,
    platform: string
  ): ClassifiedError => {
    if (!statusCode || statusCode === 0) {
      return {
        category: ErrorCategory.NETWORK,
        issueType: HealthIssueType.NETWORK_ERROR,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: NETWORK_RETRY_MS,
        userMessage: 'Network connection error. Retrying...',
        technicalDetails: `Network error on ${platform}: ${message}`,
        requiresUserAction: false,
      };
    }

    if (statusCode >= 400 && statusCode < 500) {
      if (statusCode === 401) {
        return {
          category: ErrorCategory.TOKEN,
          issueType: HealthIssueType.TOKEN_EXPIRED,
          severity: HealthIssueSeverity.ERROR,
          suggestedStatus: AccountStatus.EXPIRED,
          isRetryable: false,
          userMessage: 'Phiên đăng nhập đã hết hạn.',
          technicalDetails: `${platform} 401 Unauthorized`,
          requiresUserAction: true,
          userAction: 'reconnect',
        };
      }

      if (statusCode === 403) {
        return {
          category: ErrorCategory.PERMISSION,
          issueType: HealthIssueType.PERMISSION_LOST,
          severity: HealthIssueSeverity.WARNING,
          suggestedStatus: AccountStatus.WARNING,
          isRetryable: false,
          userMessage: 'Không có quyền thực hiện thao tác này.',
          technicalDetails: `${platform} 403 Forbidden`,
          requiresUserAction: true,
          userAction: 'check_permissions',
        };
      }

      if (statusCode === 404) {
        return {
          category: ErrorCategory.NOT_FOUND,
          issueType: HealthIssueType.PAGE_NOT_FOUND,
          severity: HealthIssueSeverity.CRITICAL,
          suggestedStatus: AccountStatus.DISCONNECTED,
          isRetryable: false,
          userMessage: 'Tài nguyên không tồn tại.',
          technicalDetails: `${platform} 404 Not Found`,
          requiresUserAction: true,
          userAction: 'contact_support',
        };
      }

      if (statusCode === 429) {
        return {
          category: ErrorCategory.RATE_LIMIT,
          issueType: HealthIssueType.RATE_LIMITED,
          severity: HealthIssueSeverity.WARNING,
          suggestedStatus: AccountStatus.CONNECTED,
          isRetryable: true,
          retryAfterMs: RATE_LIMIT_RETRY_MS,
          userMessage: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
          technicalDetails: `${platform} 429 Rate Limited`,
          requiresUserAction: false,
          userAction: 'wait',
        };
      }

      return {
        category: ErrorCategory.VALIDATION,
        issueType: HealthIssueType.API_ERROR,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: false,
        userMessage: 'Yêu cầu không hợp lệ.',
        technicalDetails: `${platform} ${statusCode}: ${message}`,
        requiresUserAction: false,
      };
    }

    if (statusCode >= 500) {
      return {
        category: ErrorCategory.SERVER_ERROR,
        issueType: HealthIssueType.API_ERROR,
        severity: HealthIssueSeverity.WARNING,
        suggestedStatus: AccountStatus.CONNECTED,
        isRetryable: true,
        retryAfterMs: NETWORK_RETRY_MS,
        userMessage: 'Máy chủ đang bận. Đang thử lại...',
        technicalDetails: `${platform} server error ${statusCode}: ${message}`,
        requiresUserAction: false,
      };
    }

    return {
      category: ErrorCategory.UNKNOWN,
      issueType: HealthIssueType.UNKNOWN,
      severity: HealthIssueSeverity.WARNING,
      suggestedStatus: AccountStatus.CONNECTED,
      isRetryable: false,
      userMessage: 'An unknown error occurred.',
      technicalDetails: `${platform} unknown error: ${message}`,
      requiresUserAction: false,
    };
  };
}

export { ClassifiedError, ErrorClassifier, RawError };
