/**
 * Error Handling Utilities
 * Centralized error processing for consistent UX
 */

import { logError } from './logger';

/**
 * Format error message for user display
 * @param {Error} error - The error to format
 * @param {Object} options - Formatting options
 * @returns {string} User-friendly error message
 */
export function formatErrorMessage(error, options = {}) {
  const { defaultMessage = 'An unexpected error occurred' } = options;

  // Axios-style API errors
  const status = error?.response?.status;
  if (status) {
    if (status === 401 || status === 403) {
      return 'Your session has expired. Please log in again.';
    }
    if (status >= 500) {
      return 'Server error. Please try again later.';
    }
  }

  // Network errors
  if (error?.message === 'Network Error' || !navigator.onLine) {
    return 'No internet connection. Please check your network.';
  }

  return error?.response?.data?.message || error?.message || defaultMessage;
}

/**
 * Global error handler for consistent error processing
 * @param {Error} error - The error to handle
 * @param {Object} context - Additional context (component name, action, etc.)
 * @param {Object} options - Handler options
 * @returns {Object} Error info with user-friendly message
 */
export function handleError(error, context = {}, options = {}) {
  const { showNotification = true } = options;

  logError('ErrorHandler', { error, context });

  if (showNotification) {
    const message = formatErrorMessage(error);
    return { message, type: 'error', error };
  }

  return { error };
}
