interface LockHandle {
  readonly lockId: string;
  readonly resource: string;
  readonly expiresAt: number;
  release(): Promise<void>;
  extend(ttlMs: number): Promise<boolean>;
}

interface LockOptions {
  ttlMs?: number;
  waitTimeoutMs?: number;
  retryIntervalMs?: number;
  owner?: string;
}

interface IDistributedLock {
  acquire(resource: string, options?: LockOptions): Promise<LockHandle | null>;
  tryAcquire(resource: string, ttlMs?: number): Promise<LockHandle | null>;
  isLocked(resource: string): Promise<boolean>;
  forceRelease(resource: string): Promise<void>;
}

const LockResources = {
  cronPublish: () => 'cron:scheduled-posts',
  cronStories: () => 'cron:scheduled-stories',
  group: (groupId: string) => `group:${groupId}`,
  account: (accountId: string) => `account:${accountId}`,
  user: (userId: string) => `user:${userId}`,
  post: (postId: string) => `post:${postId}`,
  bulkSaga: (taskId: string) => `saga:bulk:${taskId}`,
} as const;

export {
  IDistributedLock,
  LockHandle,
  LockOptions,
  LockResources
};
