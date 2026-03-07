import * as admin from 'firebase-admin';

import { ICachePort } from '../../domain/ports/ICachePort';
import {
  ITaskPort,
  PublicationTask,
  TaskStatus,
  TaskType,
  ItemType,
} from '../../domain/ports/ITaskPort';
export class HybridTaskRepository implements ITaskPort {
  private readonly collection: admin.firestore.CollectionReference;
  private readonly CACHE_PREFIX = 'task_realtime:';

  constructor(
    firestore: admin.firestore.Firestore,
    private readonly cache: ICachePort,
    private readonly dbRepo: ITaskPort // Usually the FirebaseTaskRepository
  ) {
    this.collection = firestore.collection('tasks');
  }

  private getCacheKey(taskId: string): string {
    return `${this.CACHE_PREFIX}${taskId}`;
  }

  async create(
    userId: string,
    totalItems: number,
    type: TaskType = TaskType.CREATE,
    itemType: ItemType = ItemType.FEED,
    payload?: Record<string, unknown>
  ): Promise<PublicationTask> {
    const task = await this.dbRepo.create(userId, totalItems, type, itemType, payload);
    await this.cache.set(this.getCacheKey(task.id), task, 3600); // 1 hour TTL

    return task;
  }

  async update(taskId: string, data: Partial<PublicationTask>): Promise<void> {
    const cacheKey = this.getCacheKey(taskId);
    let task = await this.cache.get<PublicationTask>(cacheKey);

    if (!task) {
      task = await this.dbRepo.get(taskId);
    }

    if (task) {
      Object.assign(task, { ...data, updatedAt: new Date() });
      await this.cache.set(cacheKey, task, 3600);
      const isFinalState = [TaskStatus.COMPLETED, TaskStatus.FAILED, TaskStatus.PARTIAL].includes(
        task.status
      );
      if (isFinalState) {
        await this.dbRepo.update(taskId, task);
        await this.cache.invalidate(cacheKey);
      }
    }
  }

  async findStuckTasks(): Promise<PublicationTask[]> {
    return this.dbRepo.findStuckTasks();
  }

  async get(taskId: string): Promise<PublicationTask | null> {
    const cached = await this.cache.get<PublicationTask>(this.getCacheKey(taskId));
    if (cached) {
      return cached;
    }
    return this.dbRepo.get(taskId);
  }

  async listByUser(userId: string): Promise<PublicationTask[]> {
    return this.dbRepo.listByUser(userId);
  }

  async delete(taskId: string): Promise<void> {
    await this.cache.invalidate(this.getCacheKey(taskId));
    await this.dbRepo.delete(taskId);
  }

  async clearByUser(userId: string): Promise<void> {
    await this.dbRepo.clearByUser(userId);
  }
}
