
export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeout: number;
  halfOpenRequests: number;
  name: string;
}

export interface CircuitBreakerStats {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailureTime: number | null;
  totalRequests: number;
  totalFailures: number;
}

const DEFAULT_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  resetTimeout: 30000, // 30 seconds
  halfOpenRequests: 3,
  name: 'default',
};

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failures = 0;
  private successes = 0;
  private lastFailureTime: number | null = null;
  private halfOpenAttempts = 0;
  private totalRequests = 0;
  private totalFailures = 0;
  private readonly config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }
  public async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.totalRequests++;
    if (this.state === CircuitState.OPEN) {
      if (this.shouldAttemptReset()) {
        this.transitionToHalfOpen();
      } else {
        throw new CircuitBreakerOpenError(
          `Circuit breaker [${this.config.name}] is OPEN. Rejecting request.`
        );
      }
    }
    if (this.state === CircuitState.HALF_OPEN) {
      if (this.halfOpenAttempts >= this.config.halfOpenRequests) {
        throw new CircuitBreakerOpenError(
          `Circuit breaker [${this.config.name}] is testing recovery. Please wait.`
        );
      }
      this.halfOpenAttempts++;
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  private onSuccess(): void {
    this.successes++;

    if (this.state === CircuitState.HALF_OPEN) {
      if (this.successes >= this.config.halfOpenRequests) {
        this.transitionToClosed();
      }
    } else if (this.state === CircuitState.CLOSED) {
      this.failures = 0;
    }
  }
  private onFailure(): void {
    this.failures++;
    this.totalFailures++;
    this.lastFailureTime = Date.now();

    if (this.state === CircuitState.HALF_OPEN) {
      this.transitionToOpen();
    } else if (
      this.state === CircuitState.CLOSED &&
      this.failures >= this.config.failureThreshold
    ) {
      this.transitionToOpen();
    }
  }
  private shouldAttemptReset(): boolean {
    if (
      this.lastFailureTime === undefined ||
      this.lastFailureTime === null ||
      this.lastFailureTime <= 0
    ) {
      return true;
    }
    return Date.now() - this.lastFailureTime >= this.config.resetTimeout;
  }

  private transitionToOpen(): void {
    this.state = CircuitState.OPEN;
    this.halfOpenAttempts = 0;
    this.successes = 0;
  }

  private transitionToHalfOpen(): void {
    this.state = CircuitState.HALF_OPEN;
    this.halfOpenAttempts = 0;
    this.successes = 0;
    this.failures = 0;
  }

  private transitionToClosed(): void {
    this.state = CircuitState.CLOSED;
    this.failures = 0;
    this.successes = 0;
    this.halfOpenAttempts = 0;
  }
  public getStats(): CircuitBreakerStats {
    return {
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      lastFailureTime: this.lastFailureTime,
      totalRequests: this.totalRequests,
      totalFailures: this.totalFailures,
    };
  }
  public reset(): void {
    this.state = CircuitState.CLOSED;
    this.failures = 0;
    this.successes = 0;
    this.lastFailureTime = null;
    this.halfOpenAttempts = 0;
  }

  public getState(): CircuitState {
    return this.state;
  }

  public getConfig(): CircuitBreakerConfig {
    return { ...this.config };
  }
}
export class CircuitBreakerOpenError extends Error {
  public readonly isCircuitBreakerError = true;

  constructor(message: string) {
    super(message);
    this.name = 'CircuitBreakerOpenError';
  }
}
export class CircuitBreakerRegistry {
  private static readonly breakers = new Map<string, CircuitBreaker>();
  public static getBreaker(name: string, config?: Partial<CircuitBreakerConfig>): CircuitBreaker {
    if (!this.breakers.has(name)) {
      this.breakers.set(name, new CircuitBreaker({ ...config, name }));
    }
    return this.breakers.get(name)!;
  }
  public static getAllStats(): Record<string, CircuitBreakerStats> {
    const stats: Record<string, CircuitBreakerStats> = {};
    this.breakers.forEach((breaker, name) => {
      stats[name] = breaker.getStats();
    });
    return stats;
  }
  public static resetAll(): void {
    this.breakers.forEach((breaker) => breaker.reset());
  }
}
