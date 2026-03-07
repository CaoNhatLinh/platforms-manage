/**
 * Logger Service
 * Thay thế console.log với structured logging
 * Sử dụng winston cho production-ready logging
 */

/* eslint-disable no-console */

import { ILogger, LogContext } from '../domain/ports/ILogger';
export { ILogger, LogContext };

/**
 * Simple Logger implementation
 * Có thể swap với winston/pino trong production
 */
class Logger implements ILogger {
  private readonly prefix: string;
  private readonly isDev: boolean;

  constructor(prefix = 'App') {
    this.prefix = prefix;
    this.isDev =
      process.env.NODE_ENV === null ||
      process.env.NODE_ENV === undefined ||
      process.env.NODE_ENV !== 'production';
  }

  private formatMessage(level: string, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` ${JSON.stringify(context)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] [${this.prefix}] ${message}${contextStr}`;
  }

  public info(message: string, context?: LogContext): void {
    if (this.isDev) {
      console.info(this.formatMessage('info', message, context));
    }
  }

  public warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage('warn', message, context));
  }

  public error(message: string, context?: LogContext, error?: Error): void {
    console.error(this.formatMessage('error', message, context), error);
  }

  public debug(message: string, context?: LogContext): void {
    if (this.isDev) {
      console.debug(this.formatMessage('debug', message, context));
    }
  }

  public fatal(message: string, context?: LogContext, error?: Error): void {
    console.error(this.formatMessage('fatal', message, context), error);
  }
}
export const logger: ILogger = new Logger();

/**
 * Factory function để tạo logger với prefix
 * @example const postsLogger = createLogger('PostsService');
 */
export const createLogger = (prefix: string): ILogger => {
  return new Logger(prefix);
};
