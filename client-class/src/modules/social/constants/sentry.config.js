let sentryEnabled = false;
let SentryModule = null;

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn) {
    return;
  }

  try {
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
  }
}

export function captureException(error, context = {}) {
  if (!sentryEnabled || !SentryModule) return;

  SentryModule.withScope((scope) => {
    Object.entries(context).forEach(([key, value]) => {
      scope.setExtra(key, value);
    });
    SentryModule.captureException(error);
  });
}

export function setSentryUser(user) {
  if (!sentryEnabled || !SentryModule) return;
  SentryModule.setUser(user);
}
