
export interface ICache {
  get<T = any>(key: string): Promise<T | null>;
  set<T = any>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
  invalidate(key: string): void;
  deleteByPattern?(pattern: string): Promise<void>;
  invalidatePattern?(pattern: string): void;
  clear(): Promise<void>;
  getStats?(): Promise<{
    hits: number;
    misses: number;
    sets: number;
    deletes: number;
  }>;
  destroy?(): void;
}