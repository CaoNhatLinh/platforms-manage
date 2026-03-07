/**
 * Simple Logger
 *
 * Infrastructure Layer - Simple console logger v?i flexible context
 * Wrapper don gi?n hon cho development
 */

import { ILogger, LogContext } from '@domain/ports/ILogger';

export class SimpleLogger implements ILogger {
  public info(message: string, context: LogContext | Record<string, unknown> = {}): void {
    console.log(`[INFO] ${message}`, this.formatContext(context));
  }

  public debug(message: string, context: LogContext | Record<string, unknown> = {}): void {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEBUG] ${message}`, this.formatContext(context));
    }
  }

  public warn(message: string, context: LogContext | Record<string, unknown> = {}): void {
    console.warn(`[WARN] ${message}`, this.formatContext(context));
  }

  public error(
    message: string,
    context: LogContext | Record<string, unknown> = {},
    error?: Error
  ): void {
    console.error(`[ERROR] ${message}`, this.formatContext(context));
    if (error) {
      console.error(error.stack);
    }
  }

  public fatal(
    message: string,
    context: LogContext | Record<string, unknown> = {},
    error?: Error
  ): void {
    console.error(`[FATAL] ${message}`, this.formatContext(context));
    if (error) {
      console.error(error.stack);
    }
  }

  private formatContext(context: LogContext | Record<string, unknown>): Record<string, unknown> {
    if (typeof context === 'object') {
      return { ...context };
    }
    return {};
  }
}
export { SimpleLogger as ConsoleLogger };
