enum TaskStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  PARTIAL = 'PARTIAL',
}

enum TaskType {
  CREATE = 'create',
  EDIT = 'edit',
  DELETE = 'delete',
}

enum ItemType {
  FEED = 'feed',
  REEL = 'reel',
  STORIES = 'stories',
  SCHEDULE = 'schedule',
}

interface PublicationTask {
  id: string;
  userId: string;
  status: TaskStatus;
  totalItems: number;
  processedItems: number;
  successCount: number;
  failureCount: number;
  results: unknown[];
  error?: string;
  message?: string;
  createdAt: Date;
  updatedAt: Date;
  type?: TaskType;
  itemType?: ItemType;
  originalPayload?: Record<string, unknown>;
}

interface ITaskPort {
  create(
    userId: string,
    totalItems: number,
    type?: TaskType,
    itemType?: ItemType,
    payload?: Record<string, unknown>
  ): Promise<PublicationTask>;
  update(taskId: string, data: Partial<PublicationTask>): Promise<void>;
  get(taskId: string): Promise<PublicationTask | null>;
  listByUser(userId: string): Promise<PublicationTask[]>;
  findStuckTasks(): Promise<PublicationTask[]>;
  delete(taskId: string): Promise<void>;
  clearByUser(userId: string): Promise<void>;
}

export { ItemType, ITaskPort, PublicationTask, TaskStatus, TaskType };
