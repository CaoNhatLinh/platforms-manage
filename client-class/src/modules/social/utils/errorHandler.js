import { logError } from './logger';

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_SERVER_ERROR_MIN = 500;
const DEFAULT_ERROR_MESSAGE = 'An unexpected error occurred';

const isAuthError = (status) =>
    status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN;

const isServerError = (status) =>
    status >= HTTP_SERVER_ERROR_MIN;

const isNetworkError = (error) =>
    error?.message === 'Network Error' || !navigator.onLine;

const formatErrorMessage = (error, options = {}) => {
    const { defaultMessage = DEFAULT_ERROR_MESSAGE } = options;
    const status = error?.response?.status;

    if (status && isAuthError(status)) {
        return 'Your session has expired. Please log in again.';
    }

    if (status && isServerError(status)) {
        return 'Server error. Please try again later.';
    }

    if (isNetworkError(error)) {
        return 'No internet connection. Please check your network.';
    }

    return error?.response?.data?.message || error?.message || defaultMessage;
};

const handleError = (error, context = {}, options = {}) => {
    const { showNotification = true } = options;

    logError('ErrorHandler', { error, context });

    if (!showNotification) {
        return { error };
    }

    const message = formatErrorMessage(error);
    return { message, type: 'error', error };
};

export { formatErrorMessage, handleError };
