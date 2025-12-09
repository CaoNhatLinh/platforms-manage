import { META_GRAPH_API } from '../../../../constants/api.constants';

export const BASE_URL = META_GRAPH_API.BASE_URL;

export const FB_ERROR_CODES = {
    RATE_LIMIT: 'RATE_LIMIT',
    INVALID_TOKEN: 'INVALID_TOKEN',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    DUPLICATE_POST: 'DUPLICATE_POST',
    UNKNOWN: 'UNKNOWN'
};

export const detectFacebookErrorType = (error: any): { code: string; friendlyMessage: string } => {
    const errorMessage = error.response?.data?.error?.message || error.message || '';
    const errorCode = error.response?.data?.error?.code;

    if (errorMessage.includes('giới hạn tần suất') ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('spam') ||
        errorCode === 17 || errorCode === 4) {
        return {
            code: FB_ERROR_CODES.RATE_LIMIT,
            friendlyMessage: 'Facebook đang giới hạn tần suất đăng bài. Vui lòng đợi vài phút và thử lại.'
        };
    }

    if (errorCode === 190 || errorMessage.includes('access token') || errorMessage.includes('token')) {
        return {
            code: FB_ERROR_CODES.INVALID_TOKEN,
            friendlyMessage: 'Token truy cập đã hết hạn. Vui lòng kết nối lại tài khoản.'
        };
    }

    if (errorCode === 200 || errorMessage.includes('permission')) {
        return {
            code: FB_ERROR_CODES.PERMISSION_DENIED,
            friendlyMessage: 'Không có quyền thực hiện hành động này. Vui lòng kiểm tra quyền ứng dụng.'
        };
    }

    if (errorMessage.includes('duplicate') || errorCode === 506) {
        return {
            code: FB_ERROR_CODES.DUPLICATE_POST,
            friendlyMessage: 'Nội dung này đã được đăng trước đó.'
        };
    }

    return {
        code: FB_ERROR_CODES.UNKNOWN,
        friendlyMessage: errorMessage || 'Lỗi không xác định từ Facebook'
    };
};

export const handleFacebookError = (error: any, context: string) => {
    const { code, friendlyMessage } = detectFacebookErrorType(error);
    console.error(`[FB Service] ${context} failed:`, error.response?.data || error.message);

    const customError = new Error(friendlyMessage);
    (customError as any).errorCode = code;
    (customError as any).originalError = error.response?.data?.error || error.message;
    throw customError;
};

