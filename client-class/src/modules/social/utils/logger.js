import { captureException } from '../constants/sentry.config';

export const logError = (context, error) => {
    if (import.meta.env.DEV) {
        console.error(`[${context}]:`, error);
    }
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
