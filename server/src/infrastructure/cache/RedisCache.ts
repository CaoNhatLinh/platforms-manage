
import Redis from 'ioredis';
import { ICache } from './ICache';

export class RedisCache implements ICache {
  private client: Redis;
  private stats = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
  };

  constructor(redisUrl: string, password?: string) {
    this.client = new Redis(redisUrl, {
      password: password || undefined,
      retryStrategy: (times) => {
        return Math.min(times * 50, 2000);
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: false,
    });

    this.client.on('error', (err) => {
    });

    this.client.on('connect', () => {
    });
  }

  async get<T = any>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      if (!value) {
        this.stats.misses++;
        return null;
      }

      this.stats.hits++;
      return JSON.parse(value);
    } catch (error) {
      this.stats.misses++;
      return null;
    }
  }

  async set<T = any>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value);
      await this.client.setex(key, ttlSeconds, serializedValue);
      this.stats.sets++;
    } catch (error) {
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.del(key);
      this.stats.deletes++;
    } catch (error) {
      throw error;
    }
  }

  invalidate(key: string): void {
    this.delete(key).catch(error => {
    });
  }

  async deleteByPattern(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      throw error;
    }
  }

  invalidatePattern(pattern: string): void {
    this.deleteByPattern(pattern).catch(error => {
    });
  }

  async clear(): Promise<void> {
    try {
      await this.client.flushdb();
      this.stats = {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
      };
    } catch (error) {
      throw error;
    }
  }

  async getStats() {
    try {
      const info = await this.client.info();
      const dbSize = await this.client.dbsize();

      return {
        ...this.stats,
        redisDbSize: dbSize,
        redisInfo: info,
      };
    } catch (error) {
      return { ...this.stats };
    }
  }

  destroy(): void {
    this.client.quit().catch((error: unknown) => {
    });
  }
}