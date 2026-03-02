/**
 * Sentry Configuration (Client)
 *
 * Error tracking and performance monitoring for production.
 * To enable, install @sentry/react and set VITE_SENTRY_DSN in .env.
 *
 * Usage:
 *   import { initSentry, captureException } from '@/shared/config/sentry.config';
 *   initSentry(); // Call once in main.jsx
 *   captureException(error); // Report errors
 */

let sentryEnabled = false;
let SentryModule = null;

/**
 * Initialize Sentry (no-op if not installed or DSN not set)
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn) {
    if (import.meta.env.DEV) {
      console.info('[Sentry] VITE_SENTRY_DSN not set — error tracking disabled');
    }
    return;
  }

  try {
    // @sentry/react must be installed: npm install @sentry/react
    SentryModule = require('@sentry/react');
    SentryModule.init({
      dsn,
      environment: import.meta.env.MODE,
      release: import.meta.env.VITE_APP_VERSION || '1.0.0',
      tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: import.meta.env.PROD ? 1.0 : 0,
    });
    sentryEnabled = true;
  } catch {
    // @sentry/react not installed — silently continue
  }
}

/**
 * Capture an exception
 */
export function captureException(error, context = {}) {
  if (!sentryEnabled || !SentryModule) return;

  SentryModule.withScope((scope) => {
    Object.entries(context).forEach(([key, value]) => {
      scope.setExtra(key, value);
    });
    SentryModule.captureException(error);
  });
}

/**
 * Set user context for Sentry events
 */
export function setSentryUser(user) {
  if (!sentryEnabled || !SentryModule) return;
  SentryModule.setUser(user);
}
