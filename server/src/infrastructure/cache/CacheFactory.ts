
import { ICache } from './ICache';
import { MemoryCache } from './MemoryCache';
import { RedisCache } from './RedisCache';

export class CacheFactory {
  static create(): ICache {
    const redisEnabled = process.env.REDIS_ENABLED === 'true';
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    const redisPassword = process.env.REDIS_PASSWORD;

    if (redisEnabled) {
      try {
        return new RedisCache(redisUrl, redisPassword);
      } catch (error) {
        return new MemoryCache();
      }
    } else {
      return new MemoryCache();
    }
  }
  static createMemory(): ICache {
    return new MemoryCache();
  }

  static createRedis(url?: string, password?: string): ICache {
    const redisUrl = url || process.env.REDIS_URL || 'redis://localhost:6379';
    const redisPassword = password || process.env.REDIS_PASSWORD;

    return new RedisCache(redisUrl, redisPassword);
  }
}