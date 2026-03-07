import { ILogger, LogContext } from '@domain/ports/ILogger';

import { getCurrentRequestId } from '../../../middlewares/correlationId.middleware';

interface StructuredLog {
  timestamp: string;
  level: string;
  message: string;
  requestId?: string;
  businessId?: string;
  platform?: string;
  action?: string;
  internalErrorCode?: string;
  metadata?: Record<string, unknown>;
  error?: {
    message: string;
    stack?: string;
  };
}

export class StructuredLogger implements ILogger {
  constructor(
    private readonly logFn: (log: StructuredLog) => void = (log) => {
      if (process.env.NODE_ENV === 'production') {
        console.log(JSON.stringify(log));
      } else {
      }
    }
  ) {}

  public info(message: string, context: LogContext): void {
    this.log('INFO', message, context);
  }

  public warn(message: string, context: LogContext): void {
    this.log('WARN', message, context);
  }

  public error(message: string, context: LogContext, error?: Error): void {
    this.log('ERROR', message, context, error);
  }

  public fatal(message: string, context: LogContext, error?: Error): void {
    this.log('FATAL', message, context, error);
  }

  public debug(message: string, context: LogContext): void {
    if (process.env.NODE_ENV !== 'production') {
      this.log('DEBUG', message, context);
    }
  }

  private log(level: string, message: string, context: LogContext, error?: Error): void {
    const requestId = context.requestId || getCurrentRequestId();

    const structuredLog: StructuredLog = {
      timestamp: new Date().toISOString(),
      level,
      message,
      requestId,
      businessId: context.businessId,
      platform: context.platform,
      action: context.action,
      internalErrorCode: context.internalErrorCode,
      metadata: this.sanitizeMetadata(context.metadata),
    };

    if (error) {
      structuredLog.error = {
        message: error.message,
        stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
      };
    }

    this.logFn(structuredLog);
  }

  private sanitizeMetadata(
    metadata?: Record<string, unknown>
  ): Record<string, unknown> | undefined {
    if (!metadata) {
      return undefined;
    }

    const sanitized = { ...metadata };
    const sensitiveKeys = ['accessToken', 'token', 'secret', 'password', 'refreshToken'];

    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some((sk) => key.toLowerCase().includes(sk))) {
        sanitized[key] = '[REDACTED]';
      }
    }

    return sanitized;
  }
}
