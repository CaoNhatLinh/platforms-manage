import {
  IDistributedLock,
  LockHandle,
  LockOptions,
  LockResources,
} from '@domain/ports/IDistributedLock';
import { ILogger } from '@domain/ports/ILogger';
import { IdGenerator } from '@domain/services/IdGenerator';
import Redis from 'ioredis';

/**
 * RedisDistributedLock - Production-ready distributed lock using Redis
 *
 * Features:
 * - Atomic lock acquisition using SET NX EX
 * - Automatic expiration (TTL) to prevent deadlocks
 * - Unique lock tokens for safe release
 * - Retry with exponential backoff
 * - Graceful degradation if Redis unavailable
 *
 * @see https://redis.io/docs/manual/patterns/distributed-locks/
 */
export class RedisLockAdapter implements IDistributedLock {
  private readonly DEFAULT_TTL = 30000; // 30 seconds
  private readonly RETRY_DELAY = 100; // 100ms initial retry delay
  private readonly MAX_RETRY_ATTEMPTS = 30; // Max 3 seconds of retries

  constructor(
    private readonly redis: Redis,
    private readonly logger: ILogger
  ) {}

  async acquire(resource: string, options?: LockOptions): Promise<LockHandle | null> {
    const lockKey = this.getLockKey(resource);
    const lockValue = this.generateLockToken();
    const ttlMs = options?.ttlMs || this.DEFAULT_TTL;
    const expirySeconds = Math.ceil(ttlMs / 1000);
    const expiresAt = Date.now() + ttlMs;

    let attempts = 0;
    let backoffDelay = this.RETRY_DELAY;
    const maxAttempts = options?.waitTimeoutMs
      ? Math.ceil(options.waitTimeoutMs / this.RETRY_DELAY)
      : this.MAX_RETRY_ATTEMPTS;

    while (attempts < maxAttempts) {
      try {
        // Atomic lock acquisition: SET key value NX EX seconds
        const result = await this.redis.set(lockKey, lockValue, 'EX', expirySeconds, 'NX');

        if (result === 'OK') {
          this.logger.info(`✅ Distributed lock acquired: ${resource}`, {
            requestId: lockValue,
            businessId: 'distributed-lock',
            platform: 'redis',
            action: 'acquire-lock',
          });

          return {
            lockId: lockValue,
            resource: lockKey,
            expiresAt,
            release: async () => {
              await this.releaseLock(lockKey, lockValue);
            },
            extend: async (newTtlMs: number): Promise<boolean> => {
              return await this.extendLock(lockKey, lockValue, newTtlMs);
            },
          };
        }

        // Lock already held by another instance - retry with backoff
        attempts++;
        if (attempts < maxAttempts) {
          await this.sleep(backoffDelay);
          backoffDelay = Math.min(backoffDelay * 1.5, 1000); // Cap at 1 second
        }
      } catch (error) {
        this.logger.error(
          `Redis lock acquisition failed for ${resource}`,
          {
            requestId: lockValue,
            businessId: 'distributed-lock',
            platform: 'redis',
            action: 'acquire-lock',
          },
          error as Error
        );

        // Graceful degradation: Return null instead of crashing
        return null;
      }
    }

    this.logger.warn(`⏱️ Lock acquisition timeout for ${resource} after ${maxAttempts} attempts`, {
      requestId: lockValue,
      businessId: 'distributed-lock',
      platform: 'redis',
      action: 'acquire-lock-timeout',
    });

    return null;
  }

  private async releaseLock(lockKey: string, lockValue: string): Promise<void> {
    try {
      const script = `
                if redis.call("get", KEYS[1]) == ARGV[1] then
                    return redis.call("del", KEYS[1])
                else
                    return 0
                end
            `;

      const result = await this.redis.eval(script, 1, lockKey, lockValue);

      if (result === 1) {
        this.logger.info(`🔓 Distributed lock released: ${lockKey}`, {
          requestId: lockValue,
          businessId: 'distributed-lock',
          platform: 'redis',
          action: 'release-lock',
        });
      } else {
        this.logger.warn(`⚠️ Lock already expired or held by another instance: ${lockKey}`, {
          requestId: lockValue,
          businessId: 'distributed-lock',
          platform: 'redis',
          action: 'release-lock-failed',
        });
      }
    } catch (error) {
      this.logger.error(
        `Failed to release lock: ${lockKey}`,
        {
          requestId: lockValue,
          businessId: 'distributed-lock',
          platform: 'redis',
          action: 'release-lock-error',
        },
        error as Error
      );
    }
  }

  private getLockKey(resource: string): string {
    return `lock:${resource}`;
  }

  private generateLockToken(): string {
    // Generate unique token using nanoid for better entropy
    return IdGenerator.generateLockId();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async extendLock(lockKey: string, lockValue: string, newTtlMs: number): Promise<boolean> {
    try {
      // Use Lua script to atomically check ownership and extend TTL
      const script = `
                if redis.call("get", KEYS[1]) == ARGV[1] then
                    return redis.call("pexpire", KEYS[1], ARGV[2])
                else
                    return 0
                end
            `;

      const result = await this.redis.eval(script, 1, lockKey, lockValue, newTtlMs.toString());
      return result === 1;
    } catch (error) {
      this.logger.error(
        `Failed to extend lock: ${lockKey}`,
        {
          requestId: lockValue,
          businessId: 'distributed-lock',
          platform: 'redis',
          action: 'extend-lock-error',
        },
        error as Error
      );
      return false;
    }
  }

  async tryAcquire(resource: string, ttlMs?: number): Promise<LockHandle | null> {
    return this.acquire(resource, { ttlMs, waitTimeoutMs: 0 });
  }

  async isLocked(resource: string): Promise<boolean> {
    const lockKey = this.getLockKey(resource);
    const exists = await this.redis.exists(lockKey);
    return exists === 1;
  }

  async forceRelease(resource: string): Promise<void> {
    const lockKey = this.getLockKey(resource);
    await this.redis.del(lockKey);
    this.logger.warn(`🔓 Force released lock: ${resource}`, {
      requestId: 'force-release',
      businessId: 'distributed-lock',
      platform: 'redis',
      action: 'force-release',
    });
  }

  /**
   * Health check - Verify Redis connection
   */
  async isHealthy(): Promise<boolean> {
    try {
      const result = await this.redis.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }
}
