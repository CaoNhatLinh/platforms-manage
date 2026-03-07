interface LogContext {
  readonly requestId?: string;
  readonly businessId?: string;
  readonly userId?: string;
  readonly platform?: string;
  readonly action?: string;
  readonly accountId?: string;
  readonly internalErrorCode?: string;
  readonly metadata?: Record<string, unknown>;
}

interface ILogger {
  info(message: string, context: LogContext): void;
  debug(message: string, context: LogContext): void;
  warn(message: string, context: LogContext): void;
  error(message: string, context: LogContext, error?: Error): void;
  fatal(message: string, context: LogContext, error?: Error): void;
}

export { ILogger, LogContext };
