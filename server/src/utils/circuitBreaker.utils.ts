
const MILLISECONDS_PER_SECOND = 1000;

import { EventEmitter } from 'events';

import { createLogger, ILogger } from './logger';

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerOptions {
  failureThreshold: number;
  resetTimeout: number;
  halfOpenRequests: number;
  failureWindow: number;
}

export interface CircuitStats {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure?: Date;
  lastSuccess?: Date;
  totalRequests: number;
  totalFailures: number;
}

export const CIRCUIT_EVENTS = {
  STATE_CHANGE: 'circuit:state:change',
  FAILURE: 'circuit:failure',
  SUCCESS: 'circuit:success',
  REJECTED: 'circuit:rejected',
} as const;

export class CircuitBreaker extends EventEmitter {
  private state: CircuitState = CircuitState.CLOSED;
  private failures = 0;
  private successes = 0;
  private halfOpenAttempts = 0;
  private lastFailure?: Date;
  private lastSuccess?: Date;
  private totalRequests = 0;
  private totalFailures = 0;
  private failureTimestamps: number[] = [];
  private readonly logger: ILogger;
  private readonly options: CircuitBreakerOptions;

  constructor(
    private readonly name: string,
    options: Partial<CircuitBreakerOptions> = {}
  ) {
    super();
    this.options = {
      failureThreshold: 5,
      resetTimeout: 60000, // 1 minute
      halfOpenRequests: 3,
      failureWindow: 60000, // 1 minute
      ...options,
    };
    this.logger = createLogger(`CircuitBreaker:${name}`);
  }
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.totalRequests++;
    if (this.state === CircuitState.OPEN) {
      if (this.shouldTryHalfOpen()) {
        this.transitionTo(CircuitState.HALF_OPEN);
      } else {
        this.emit(CIRCUIT_EVENTS.REJECTED, { name: this.name });
        throw new CircuitOpenError(this.name, this.getRetryAfter());
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error as Error);
      throw error;
    }
  }
  private onSuccess(): void {
    this.successes++;
    this.lastSuccess = new Date();

    this.emit(CIRCUIT_EVENTS.SUCCESS, { name: this.name, state: this.state });

    if (this.state === CircuitState.HALF_OPEN) {
      this.halfOpenAttempts++;
      if (this.halfOpenAttempts >= this.options.halfOpenRequests) {
        this.transitionTo(CircuitState.CLOSED);
      }
    } else {
      this.failures = 0;
      this.failureTimestamps = [];
    }
  }
  private onFailure(error: Error): void {
    const now = Date.now();
    this.failures++;
    this.totalFailures++;
    this.lastFailure = new Date();
    this.failureTimestamps.push(now);
    const windowStart = now - this.options.failureWindow;
    this.failureTimestamps = this.failureTimestamps.filter((t) => t > windowStart);

    this.emit(CIRCUIT_EVENTS.FAILURE, {
      name: this.name,
      state: this.state,
      error: error.message,
      failureCount: this.failureTimestamps.length,
    });

    if (this.state === CircuitState.HALF_OPEN) {
      this.transitionTo(CircuitState.OPEN);
    } else if (this.failureTimestamps.length >= this.options.failureThreshold) {
      this.transitionTo(CircuitState.OPEN);
    }
  }
  private shouldTryHalfOpen(): boolean {
    if (this.lastFailure === undefined || this.lastFailure === null) {
      return true;
    }
    return Date.now() - this.lastFailure.getTime() >= this.options.resetTimeout;
  }
  private transitionTo(newState: CircuitState): void {
    const oldState = this.state;
    this.state = newState;

    if (newState === CircuitState.HALF_OPEN) {
      this.halfOpenAttempts = 0;
    } else if (newState === CircuitState.CLOSED) {
      this.failures = 0;
      this.failureTimestamps = [];
    }

    this.logger.info('Circuit state changed', {
      requestId: 'circuit-breaker',
      businessId: 'system',
      action: 'stateChange',
      metadata: {
        name: this.name,
        from: oldState,
        to: newState,
      },
    });

    this.emit(CIRCUIT_EVENTS.STATE_CHANGE, {
      name: this.name,
      from: oldState,
      to: newState,
    });
  }
  private getRetryAfter(): number {
    if (this.lastFailure === null || this.lastFailure === undefined) {
      return 0;
    }
    const elapsed = Date.now() - this.lastFailure.getTime();
    return Math.max(0, Math.ceil((this.options.resetTimeout - elapsed) / MILLISECONDS_PER_SECOND));
  }

  getState(): CircuitState {
    return this.state;
  }

  getStats(): CircuitStats {
    return {
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      lastFailure: this.lastFailure,
      lastSuccess: this.lastSuccess,
      totalRequests: this.totalRequests,
      totalFailures: this.totalFailures,
    };
  }
  forceOpen(): void {
    this.transitionTo(CircuitState.OPEN);
  }
  forceClose(): void {
    this.transitionTo(CircuitState.CLOSED);
  }
  reset(): void {
    this.state = CircuitState.CLOSED;
    this.failures = 0;
    this.successes = 0;
    this.halfOpenAttempts = 0;
    this.failureTimestamps = [];
    this.lastFailure = undefined;
    this.lastSuccess = undefined;
  }
}

export class CircuitOpenError extends Error {
  public retryAfter: number;

  constructor(circuitName: string, retryAfter = 60) {
    super(`Circuit breaker "${circuitName}" is open. Retry after ${retryAfter}s`);
    this.name = 'CircuitOpenError';
    this.retryAfter = retryAfter;
  }
}

const circuitBreakers = new Map<string, CircuitBreaker>();

export function getCircuitBreaker(
  name: string,
  options?: Partial<CircuitBreakerOptions>
): CircuitBreaker {
  if (!circuitBreakers.has(name)) {
    circuitBreakers.set(name, new CircuitBreaker(name, options));
  }
  return circuitBreakers.get(name)!;
}

export function getAllCircuitStats(): Record<string, CircuitStats> {
  const stats: Record<string, CircuitStats> = {};
  circuitBreakers.forEach((breaker, name) => {
    stats[name] = breaker.getStats();
  });
  return stats;
}
