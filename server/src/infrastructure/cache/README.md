# Cache Infrastructure

This directory provides **unified caching implementations** for the application, supporting both in-memory and Redis-based distributed caching.

## ⚠️ Important: Cache Consolidation

Previously, there were two separate cache systems:
- `ICachePort` (domain layer) - for domain services
- `ICache` (infrastructure layer) - for infrastructure components

**As of this refactor, `ICache` is the unified interface.** The old `ICachePort` now extends `ICache` for backward compatibility, but new code should use `ICache` directly.

### Migration Path

**Old (deprecated):**
```typescript
import { ICachePort } from '@domain/ports/ICachePort';
import { InMemoryCache } from '../adapters/cache/InMemoryCache';
```

**New (recommended):**
```typescript
import { ICache, CacheFactory } from '../infrastructure/cache';
const cache = CacheFactory.create();
```

## Overview

The cache infrastructure is designed to:
- Support both single-instance (MemoryCache) and multi-instance (RedisCache) deployments
- Provide a unified interface for all cache operations
- Enable easy switching between cache implementations via environment configuration
- Include monitoring and statistics capabilities

## Architecture

```
ICache (Interface)
├── MemoryCache (Single-instance)
└── RedisCache (Multi-instance)
```

## Usage

### Automatic Selection (Recommended)

The `CacheFactory` automatically selects the appropriate cache implementation based on environment variables:

```typescript
import { CacheFactory } from '../infrastructure/cache';

// Automatically chooses MemoryCache or RedisCache based on REDIS_ENABLED
const cache = CacheFactory.create();
```

### Environment Configuration

```env
# Use Redis cache (multi-instance deployments)
REDIS_ENABLED=true
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=your_password

# Use Memory cache (single-instance deployments)
REDIS_ENABLED=false
```

### Manual Selection

For testing or specific requirements:

```typescript
import { CacheFactory } from '../infrastructure/cache';

// Force Memory cache
const memoryCache = CacheFactory.createMemory();

// Force Redis cache
const redisCache = CacheFactory.createRedis('redis://localhost:6379', 'password');
```

### Cache Operations

```typescript
// Set a value with TTL (default 300 seconds)
await cache.set('user:123:profile', userProfile, 600);

// Get a value
const profile = await cache.get('user:123:profile');

// Delete a specific key
await cache.delete('user:123:profile');

// Pattern deletion (Redis only)
if (cache instanceof RedisCache) {
  await cache.deleteByPattern('user:123:*');
}

// Get cache statistics
const stats = await cache.getStats();
console.log(`Cache hits: ${stats.hits}, misses: ${stats.misses}`);
```

## Implementations

### MemoryCache
- **Use Case**: Single-instance deployments, development
- **Pros**: Fast, no external dependencies, simple
- **Cons**: Not shared across instances, data lost on restart
- **Storage**: In-memory Map with TTL expiration

### RedisCache
- **Use Case**: Multi-instance deployments, production
- **Pros**: Distributed, persistent, advanced features (patterns, pub/sub)
- **Cons**: External dependency, network latency
- **Storage**: Redis server with automatic serialization

## Cache Key Patterns

Standard cache key patterns used in the application:

```
count:{userId}:*           # Count operations for a user
assets:{userId}:*          # Asset queries for a user
assets:{userId}:cursor:*   # Cursor-based pagination
assets:{userId}:page:*     # Page-based pagination
```

## Cache Invalidation

Cache invalidation is handled automatically on data mutations:

```typescript
// In repository methods
await this.invalidateUserCache(userId); // Clears all user-related cache
```

For Redis, this uses pattern matching. For Memory cache, invalidation is skipped (limitation of in-memory storage).

## Monitoring

Both implementations provide statistics:

```typescript
const stats = await cache.getStats();
// MemoryCache: { hits, misses, sets, deletes }
// RedisCache: { hits, misses, sets, deletes, redisDbSize, redisInfo }
```

## Best Practices

1. **Use meaningful TTLs**: Set appropriate expiration times based on data freshness requirements
2. **Handle cache misses gracefully**: Always have fallback logic for cache misses
3. **Monitor cache performance**: Use `getStats()` to monitor hit/miss ratios
4. **Use pattern invalidation carefully**: Pattern operations can be expensive on large datasets
5. **Test with both implementations**: Ensure code works with both Memory and Redis cache

## Error Handling

Cache operations should not break application flow:

```typescript
try {
  await cache.set(key, value);
} catch (error) {
  console.warn('Cache operation failed:', error.message);
  // Continue with application logic
}
```

## Migration Guide

### From Inline Cache to Infrastructure

**Before:**
```typescript
class MyRepository {
  private cache = new Map();
  // Inline cache logic...
}
```

**After:**
```typescript
import { CacheFactory } from '../infrastructure/cache';

class MyRepository {
  constructor(private cache = CacheFactory.create()) {}
  // Use ICache interface...
}
```

### Environment Setup

For production deployments with multiple instances:

```env
REDIS_ENABLED=true
REDIS_URL=redis://your-redis-server:6379
REDIS_PASSWORD=your-secure-password
```

For development/single-instance:

```env
REDIS_ENABLED=false
```

## Legacy Support

### ICachePort (Deprecated)

The old `ICachePort` interface is still supported for backward compatibility but should be migrated to `ICache`:

```typescript
// Old way (still works)
import { ICachePort } from '@domain/ports/ICachePort';

// New way (recommended)
import { ICache } from '../infrastructure/cache';
```

### InMemoryCache in adapters/cache (Removed)

The old `InMemoryCache` in `adapters/cache/` has been removed. Use `MemoryCache` from this directory instead:

```typescript
// New (recommended)
import { CacheFactory } from '../infrastructure/cache';
const cache = CacheFactory.createMemory();
```