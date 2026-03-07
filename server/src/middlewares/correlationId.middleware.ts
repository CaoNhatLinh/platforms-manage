
import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

import { Request, Response, NextFunction } from 'express';
export interface RequestContext {
  requestId: string;
  userId?: string;
  startTime: number;
}
export const requestContextStorage = new AsyncLocalStorage<RequestContext>();
export function getRequestContext(): RequestContext | undefined {
  return requestContextStorage.getStore();
}
export function getCurrentRequestId(): string {
  return requestContextStorage.getStore()?.requestId ?? 'unknown';
}
export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const correlationIdFromHeader = req.headers['x-correlation-id'] as string;
  const requestIdFromHeader = req.headers['x-request-id'] as string;

  let correlationId: string;
  if (
    correlationIdFromHeader !== null &&
    correlationIdFromHeader !== undefined &&
    correlationIdFromHeader.trim() !== ''
  ) {
    correlationId = correlationIdFromHeader;
  } else if (
    requestIdFromHeader !== null &&
    requestIdFromHeader !== undefined &&
    requestIdFromHeader.trim() !== ''
  ) {
    correlationId = requestIdFromHeader;
  } else {
    correlationId = randomUUID();
  }
  const context: RequestContext = {
    requestId: correlationId,
    userId: (req as unknown as { userId?: string }).userId, // Sẽ được set bởi auth middleware
    startTime: Date.now(),
  };

  res.setHeader('X-Correlation-ID', correlationId);
  requestContextStorage.run(context, () => {
    next();
  });
}
export function setUserIdInContext(userId: string): void {
  const context = requestContextStorage.getStore();
  if (context !== null && context !== undefined) {
    context.userId = userId;
  }
}
