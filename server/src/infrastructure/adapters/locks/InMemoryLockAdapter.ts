/**
 * InMemoryLockAdapter - Single-instance distributed lock implementation
 *
 * Purpose: Provide lock functionality for single-instance deployments
 * Note: For multi-instance production, use RedisLockAdapter instead
 *
 * This adapter is safe for:
 * - Development environments
 * - Single-server deployments
 * - Testing scenarios
 *
 * Limitations:
 * - Locks are lost on server restart
 * - No coordination between multiple server instances
 */

import { IDistributedLock, LockHandle, LockOptions } from '@domain/ports/IDistributedLock';
import { ILogger } from '@domain/ports/ILogger';
import { v4 as uuidv4 } from 'uuid';

interface InternalLock {
  lockId: string;
  resource: string;
  owner?: string;
  expiresAt: number;
}

export class InMemoryLockAdapter implements IDistributedLock {
  private readonly locks: Map<string, InternalLock> = new Map();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor(private readonly logger: ILogger) {
    this.cleanupInterval = setInterval(() => this.cleanupExpired(), 10000);
  }

  public async acquire(resource: string, options: LockOptions = {}): Promise<LockHandle | null> {
    const { ttlMs = 30000, waitTimeoutMs = 0, retryIntervalMs = 100, owner } = options;

    const deadline = Date.now() + waitTimeoutMs;
    do {
      const handle = await this.tryAcquire(resource, ttlMs);
      if (handle) {
        return handle;
      }

      if (waitTimeoutMs > 0 && Date.now() < deadline) {
        await this.sleep(retryIntervalMs);
      } else {
        break;
      }
    } while (Date.now() < deadline);

    this.logger.warn('Failed to acquire lock', {
      metadata: { resource, waitTimeoutMs, owner },
    });
    return null;
  }

  public async tryAcquire(resource: string, ttlMs = 30000): Promise<LockHandle | null> {
    this.cleanupExpired();

    const existingLock = this.locks.get(resource);
    if (existingLock && existingLock.expiresAt > Date.now()) {
      return null;
    }

    const lockId = uuidv4();
    const expiresAt = Date.now() + ttlMs;

    const internalLock: InternalLock = {
      lockId,
      resource,
      expiresAt,
    };

    this.locks.set(resource, internalLock);

    this.logger.debug('Lock acquired', {
      metadata: { resource, lockId, ttlMs },
    });
    const handle: LockHandle = {
      lockId,
      resource,
      expiresAt,
      release: async () => {
        const current = this.locks.get(resource);
        if (current?.lockId === lockId) {
          this.locks.delete(resource);
          this.logger.debug('Lock released', {
            metadata: { resource, lockId },
          });
        }
      },
      extend: async (newTtlMs: number) => {
        const current = this.locks.get(resource);
        if (current && current.lockId === lockId) {
          current.expiresAt = Date.now() + newTtlMs;
          this.logger.debug('Lock extended', {
            metadata: { resource, lockId, newTtlMs },
          });
          return true;
        }
        return false;
      },
    };

    return handle;
  }

  public async isLocked(resource: string): Promise<boolean> {
    const lock = this.locks.get(resource);
    return lock !== undefined && lock.expiresAt > Date.now();
  }

  public async forceRelease(resource: string): Promise<void> {
    this.locks.delete(resource);
    this.logger.warn('Lock force released', {
      metadata: { resource },
    });
  }

  private cleanupExpired(): void {
    const now = Date.now();
    for (const [resource, lock] of this.locks) {
      if (lock.expiresAt <= now) {
        this.locks.delete(resource);
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Cleanup on shutdown
   */
  public destroy(): void {
    clearInterval(this.cleanupInterval);
    this.locks.clear();
  }
}
