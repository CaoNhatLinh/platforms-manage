import * as admin from 'firebase-admin';

import {
  ITaskPort,
  PublicationTask,
  TaskStatus,
  TaskType,
  ItemType,
} from '../../domain/ports/ITaskPort';

export class FirebaseTaskRepository implements ITaskPort {
  private readonly collection: admin.firestore.CollectionReference;

  constructor(firestore: admin.firestore.Firestore) {
    this.collection = firestore.collection('tasks');
  }

  async create(
    userId: string,
    totalItems: number,
    type: TaskType = TaskType.CREATE,
    itemType: ItemType = ItemType.FEED,
    payload?: Record<string, unknown>
  ): Promise<PublicationTask> {
    const id = this.collection.doc().id;
    const now = new Date();

    const task: PublicationTask = {
      id,
      userId,
      status: TaskStatus.PENDING,
      totalItems,
      processedItems: 0,
      successCount: 0,
      failureCount: 0,
      results: [],
      createdAt: now,
      updatedAt: now,
      type,
      itemType,
      originalPayload: payload,
    };
    const dbData = {
      ...task,
      createdAt: admin.firestore.Timestamp.fromDate(now),
      updatedAt: admin.firestore.Timestamp.fromDate(now),
    };
    if (payload === undefined) {
      delete (dbData as Partial<typeof dbData>).originalPayload;
    }

    await this.collection.doc(id).set(dbData);

    return task;
  }

  async update(taskId: string, data: Partial<PublicationTask>): Promise<void> {
    const updateData: Record<string, unknown> = { ...data };
    updateData.updatedAt = admin.firestore.Timestamp.fromDate(new Date());
    Object.keys(updateData).forEach(
      (key) => updateData[key] === undefined && delete updateData[key]
    );

    await this.collection.doc(taskId).update(updateData);
  }

  async get(taskId: string): Promise<PublicationTask | null> {
    const doc = await this.collection.doc(taskId).get();
    if (!doc.exists) {
      return null;
    }

    const data = doc.data();
    if (!data) {
      return null;
    }

    return this.mapToDomain(data);
  }

  async listByUser(userId: string): Promise<PublicationTask[]> {
    const snapshot = await this.collection
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.data()));
  }

  async findStuckTasks(): Promise<PublicationTask[]> {
    const snapshot = await this.collection
      .where('status', 'in', [TaskStatus.PENDING, TaskStatus.PROCESSING])
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.data()));
  }

  async delete(taskId: string): Promise<void> {
    await this.collection.doc(taskId).delete();
  }

  async clearByUser(userId: string): Promise<void> {
    const snapshot = await this.collection.where('userId', '==', userId).get();

    if (snapshot.empty) {
      return;
    }

    const batch = this.collection.firestore.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  private mapToDomain(data: admin.firestore.DocumentData): PublicationTask {
    return {
      id: data.id,
      userId: data.userId,
      status: data.status,
      totalItems: data.totalItems,
      processedItems: data.processedItems,
      successCount: data.successCount,
      failureCount: data.failureCount,
      results: (data.results || []).map((r: Record<string, unknown>) => {
        let error = r.error;
        if (
          typeof error === 'string' &&
          (error.trim().startsWith('{') || error.trim().startsWith('['))
        ) {
          try {
            error = JSON.parse(error);
          } catch (e) {
            /* keep as string if parse fails */
          }
        }
        return {
          ...r,
          timestamp:
            r.timestamp && typeof (r.timestamp as Record<string, unknown>).toDate === 'function'
              ? (r.timestamp as { toDate: () => Date }).toDate()
              : r.timestamp,
          error,
        };
      }),
      error: data.error,
      createdAt:
        data.createdAt && typeof (data.createdAt as Record<string, unknown>).toDate === 'function'
          ? (data.createdAt as { toDate: () => Date }).toDate()
          : data.createdAt,
      updatedAt:
        data.updatedAt && typeof (data.updatedAt as Record<string, unknown>).toDate === 'function'
          ? (data.updatedAt as { toDate: () => Date }).toDate()
          : data.updatedAt,
      type: data.type,
      itemType: data.itemType,
      originalPayload: data.originalPayload,
    };
  }
}
