
export const META_ERROR_CODES = {
    RATE_LIMIT: 'RATE_LIMIT',
    INVALID_TOKEN: 'INVALID_TOKEN',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    DUPLICATE_POST: 'DUPLICATE_POST',
    UNKNOWN: 'UNKNOWN'
};

export const detectMetaErrorType = (error: any): { code: string; friendlyMessage: string } => {
    const errorMessage = (error.response?.data?.error?.message || error.message || '').toLowerCase();
    const errorCode = error.response?.data?.error?.code;
    const errorSubcode = error.response?.data?.error?.error_subcode;

    // Rate Limit & Spam
    if (errorMessage.includes('giới hạn tần suất') ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('spam') ||
        errorCode === 17 || errorCode === 4 || errorCode === 32) {
        return {
            code: META_ERROR_CODES.RATE_LIMIT,
            friendlyMessage: 'Hệ thống đang bận hoặc bị giới hạn tần suất. Vui lòng thử lại sau vài phút.'
        };
    }

    // Auth & Token
    if (errorCode === 190 ||
        errorCode === 102 ||
        errorMessage.includes('access token') ||
        errorMessage.includes('features/auth') ||
        errorMessage.includes('session invalid')) {
        return {
            code: META_ERROR_CODES.INVALID_TOKEN,
            friendlyMessage: 'Phiên đăng nhập đã hết hạn. Vui lòng kết nối lại tài khoản.'
        };
    }

    // Permissions
    if (errorCode === 200 ||
        errorCode === 10 ||
        errorMessage.includes('permission') ||
        errorMessage.includes('authorization')) {
        return {
            code: META_ERROR_CODES.PERMISSION_DENIED,
            friendlyMessage: 'Không có quyền thực hiện hành động này. Vui lòng kiểm tra quyền ứng dụng.'
        };
    }

    // Duplicate
    if (errorMessage.includes('duplicate') || errorCode === 506) {
        return {
            code: META_ERROR_CODES.DUPLICATE_POST,
            friendlyMessage: 'Nội dung này đã được đăng trước đó.'
        };
    }

    return {
        code: META_ERROR_CODES.UNKNOWN,
        friendlyMessage: error.response?.data?.error?.message || error.message || 'Lỗi không xác định từ Meta Platform'
    };
};

export const handleMetaError = (error: any, context: string) => {
    const { code, friendlyMessage } = detectMetaErrorType(error);
    console.error(`[Meta Service] ${context} failed:`, error.response?.data || error.message);

    const customError = new Error(friendlyMessage);
    (customError as any).errorCode = code;
    (customError as any).originalError = error.response?.data?.error || error.message;
    throw customError;
};
