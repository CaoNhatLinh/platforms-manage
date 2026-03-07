
const pendingRequests = new Map<string, Promise<unknown>>();
export function deduplicate<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key) as Promise<T>;
  }
  const promise = fn().finally(() => {
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
}
export function clearPendingRequests(): void {
  pendingRequests.clear();
}
export function getPendingRequestCount(): number {
  return pendingRequests.size;
}
export function isRequestPending(key: string): boolean {
  return pendingRequests.has(key);
}
