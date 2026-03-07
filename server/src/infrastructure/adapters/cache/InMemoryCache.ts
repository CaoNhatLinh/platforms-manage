import { ICache } from '../../cache/ICache';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class InMemoryCache implements ICache {
  private readonly store: Map<string, CacheEntry<unknown>> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
  }

  public async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  public async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    const entry: CacheEntry<T> = {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    };
    this.store.set(key, entry);
  }

  public async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  public invalidate(key: string): void {
    this.store.delete(key);
  }

  public async deleteByPattern(pattern: string): Promise<void> {
    const keysToDelete: string[] = [];

    for (const key of this.store.keys()) {
      if (key.startsWith(pattern)) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      this.store.delete(key);
    }
  }

  public invalidatePattern(pattern: string): void {
    this.deleteByPattern(pattern);
  }

  public async clear(): Promise<void> {
    this.store.clear();
  }

  public async getStats() {
    return {
      hits: 0, 
      misses: 0,
      sets: this.store.size,
      deletes: 0,
    };
  }

  public destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.store.clear();
  }

  private cleanup(): void {
    const now = Date.now();

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }
}
