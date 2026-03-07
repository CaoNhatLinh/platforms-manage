import { BulkContentRequest, BulkContentResult } from '../entities/BulkContent';
import { PublicationTask } from './ITaskPort';

interface RetryRequest {
  postId: string;
  failedAccountIds: string[];
  type: 'post' | 'reel' | 'story';
  userId: string;
}

interface IBulkContentPort {
  processBulk(request: BulkContentRequest): Promise<BulkContentResult>;
  enqueueBulk(request: BulkContentRequest, requestId: string): Promise<string>;
  retryFailed(request: RetryRequest, requestId: string): Promise<string>;
  getHistory(userId: string): Promise<PublicationTask[]>;
  deleteTask(taskId: string): Promise<void>;
  clearHistory(userId: string): Promise<void>;
}

export { IBulkContentPort, RetryRequest };
