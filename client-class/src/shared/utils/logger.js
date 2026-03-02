/**
 * Simple Logger Utility
 * Wraps console methods to only log in development environment.
 * In production, errors are reported to Sentry (if configured).
 */

import { captureException } from '@/shared/config/sentry.config';

export const logError = (context, error) => {
    if (import.meta.env.DEV) {
        console.error(`[${context}]:`, error);
    }
    // Report to Sentry in production
    if (import.meta.env.PROD && error instanceof Error) {
        captureException(error, { context });
    }
};

export const logWarn = (context, ...args) => {
    if (import.meta.env.DEV) {
        console.warn(`[${context}]:`, ...args);
    }
};

export const logInfo = (context, data) => {
    if (import.meta.env.DEV) {
        console.log(`[${context}]:`, data);
    }
};
