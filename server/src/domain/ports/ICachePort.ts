import { ICache } from '../../infrastructure/cache';

interface ICachePort extends ICache {
  set<T>(key: string, value: T, ttlMs?: number): Promise<void>;
}

export { ICachePort };
