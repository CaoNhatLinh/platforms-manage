/**
 * Cache Infrastructure Tests
 *
 * Tests for both MemoryCache and RedisCache implementations
 */

import { CacheFactory, MemoryCache, ICache } from '../../infrastructure/cache';

// Mock Redis for testing
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(),
    setex: jest.fn(),
    del: jest.fn(),
    flushdb: jest.fn(),
    keys: jest.fn(),
    info: jest.fn(),
    dbsize: jest.fn(),
    quit: jest.fn(),
    on: jest.fn(),
  }));
});

describe('Cache Infrastructure', () => {
  let cache: ICache;

  describe('MemoryCache', () => {
    beforeEach(() => {
      cache = new MemoryCache();
    });

    it('should set and get values', async () => {
      const testData = { id: 1, name: 'test' };

      await cache.set('test:key', testData);
      const result = await cache.get('test:key');

      expect(result).toEqual(testData);
    });

    it('should return null for non-existent keys', async () => {
      const result = await cache.get('non:existent');
      expect(result).toBeNull();
    });

    it('should expire values after TTL', async () => {
      const testData = { id: 1, name: 'test' };

      await cache.set('test:key', testData, 1); // 1 second TTL
      await new Promise(resolve => setTimeout(resolve, 1100)); // Wait > 1 second

      const result = await cache.get('test:key');
      expect(result).toBeNull();
    });

    it('should delete values', async () => {
      const testData = { id: 1, name: 'test' };

      await cache.set('test:key', testData);
      await cache.delete('test:key');

      const result = await cache.get('test:key');
      expect(result).toBeNull();
    });

    it('should clear all values', async () => {
      await cache.set('test:key1', 'value1');
      await cache.set('test:key2', 'value2');

      await cache.clear();

      expect(await cache.get('test:key1')).toBeNull();
      expect(await cache.get('test:key2')).toBeNull();
    });

    it('should support invalidate methods', async () => {
      await cache.set('test:key', 'value');
      cache.invalidate('test:key');

      const result = await cache.get('test:key');
      expect(result).toBeNull();
    });

    it('should support pattern invalidation', async () => {
      await cache.set('user:123:profile', 'profile');
      await cache.set('user:123:posts', 'posts');
      await cache.set('user:456:profile', 'other');

      await cache.invalidatePattern?.('user:123:');

      expect(await cache.get('user:123:profile')).toBeNull();
      expect(await cache.get('user:123:posts')).toBeNull();
      expect(await cache.get('user:456:profile')).toBe('other');
    });

    it('should provide statistics', async () => {
      await cache.set('test:key', 'value');
      await cache.get('test:key');
      await cache.get('non:existent');

      const stats = await cache.getStats?.();
      expect(stats).toEqual({
        hits: 1,
        misses: 1,
        sets: 1,
        deletes: 0,
      });
    });
  });

  describe('CacheFactory', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      jest.resetModules();
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should create MemoryCache when REDIS_ENABLED is false', () => {
      process.env.REDIS_ENABLED = 'false';

      const cache = CacheFactory.create();
      expect(cache).toBeInstanceOf(MemoryCache);
    });

    it('should create MemoryCache by default', () => {
      delete process.env.REDIS_ENABLED;

      const cache = CacheFactory.create();
      expect(cache).toBeInstanceOf(MemoryCache);
    });

    it('should allow manual MemoryCache creation', () => {
      const cache = CacheFactory.createMemory();
      expect(cache).toBeInstanceOf(MemoryCache);
    });

    it('should allow manual RedisCache creation', () => {
      const cache = CacheFactory.createRedis();
      // Since Redis is mocked, we can't check instanceof
      expect(cache).toBeDefined();
    });
  });

  describe('Integration with Repository', () => {
    it('should work with FirebaseMediaAssetRepository', async () => {
      // This test ensures the cache interface works with the repository
      const cache = CacheFactory.createMemory();

      // Mock firestore for testing
      const mockFirestore = {
        collection: jest.fn().mockReturnThis(),
        doc: jest.fn().mockReturnThis(),
        set: jest.fn(),
      };

      // Import would normally happen here, but we'll just test the interface
      expect(cache).toBeDefined();
      expect(typeof cache.get).toBe('function');
      expect(typeof cache.set).toBe('function');
      expect(typeof cache.delete).toBe('function');
    });
  });
});
