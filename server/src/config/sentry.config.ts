let sentryEnabled = false;
let SentryModule: Record<string, unknown> | null = null;

export function initSentry(): void {
  const dsn = process.env.SENTRY_DSN;

  if (!dsn) {
    return;
  }

  try {
    SentryModule = require('@sentry/node');
    (SentryModule as Record<string, Function>).init({
      dsn,
      environment: process.env.NODE_ENV || 'development',
      release: process.env.APP_VERSION || '1.0.0',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
      integrations: [],
      beforeSend(event: Record<string, unknown>) {
        const request = event?.request as Record<string, unknown> | undefined;
        if (request?.url && String(request.url).includes('/health')) {
          return null;
        }
        return event;
      },
    });
    sentryEnabled = true;
  } catch {
  }
}

export function captureException(error: Error, context?: Record<string, unknown>): void {
  if (!sentryEnabled || !SentryModule) return;

  const withScope = SentryModule.withScope as (callback: (scope: Record<string, Function>) => void) => void;
  withScope((scope) => {
    if (context) {
      scope.setExtras(context);
    }
    (SentryModule as Record<string, Function>).captureException(error);
  });
}

export function setSentryUser(user: { id: string; email?: string }): void {
  if (!sentryEnabled || !SentryModule) return;
  (SentryModule as Record<string, Function>).setUser(user);
}
