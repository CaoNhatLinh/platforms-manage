
import admin from 'firebase-admin';

import { PostStatus } from '../../domain/entities/Post';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';
import {
  ScheduleGroup,
  ScheduleGroupId,
  GroupStatus,
  GROUP_CONSTRAINTS,
  ScheduleTimeEntry,
} from '../../domain/entities/ScheduleGroup';
import {
  IScheduleGroupRepository,
  ScheduleGroupFilter,
  ScheduleGroupQueryOptions,
  PaginatedScheduleGroups,
  VersionConflictError,
} from '../../domain/ports/IScheduleGroupRepository';
interface ScheduleTimeEntryDoc {
  time: admin.firestore.Timestamp;
  status: string;
  publishedAt?: admin.firestore.Timestamp | null;
  platformPostId?: string | null;
  accountPostIds?: Record<string, string> | null;
}

interface ScheduleGroupDoc {
  userId: string;
  platform: string;
  status: string;
  content: string;
  title?: string;
  mediaUrls: string[];
  scheduleTimes: (admin.firestore.Timestamp | ScheduleTimeEntryDoc)[];
  timezone: string;
  accountIds: string[];
  version: number;
  firstComment?: string;
  platformOptions?: Record<string, unknown>;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  deletedAt?: admin.firestore.Timestamp | null;
  deletedBy?: string | null;
}

export class FirebaseScheduleGroupRepository implements IScheduleGroupRepository {
  private readonly collection = 'scheduleGroups';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async create(group: ScheduleGroup): Promise<void> {
    const docRef = this.firestore.collection(this.collection).doc(group.id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const existing = await transaction.get(docRef);
      if (existing.exists) {
        throw new ValidationError(
          { requestId: '', businessId: group.id.value, platform: 'scheduling', action: 'create_group' },
          `Schedule group ${group.id.value} already exists`
        );
      }

      const data = this.toFirestoreDoc(group);
      transaction.set(docRef, data);
    });
  }

  async update(group: ScheduleGroup): Promise<void> {
    const docRef = this.firestore.collection(this.collection).doc(group.id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(docRef);

      if (!doc.exists) {
        throw new ValidationError(
          { requestId: '', businessId: group.id.value, platform: 'scheduling', action: 'update_group' },
          `Schedule group ${group.id.value} not found`
        );
      }

      const currentData = doc.data() as ScheduleGroupDoc;
      const expectedVersion = group.version - 1; // Entity already has incremented version

      if (currentData.version !== expectedVersion) {
        throw new VersionConflictError(group.id.value, expectedVersion, currentData.version);
      }

      const data = this.toFirestoreDoc(group);
      transaction.update(
        docRef,
        data as unknown as admin.firestore.UpdateData<admin.firestore.DocumentData>
      );
    });
  }

  async findById(groupId: ScheduleGroupId, includeDeleted = false): Promise<ScheduleGroup | null> {
    const doc = await this.firestore.collection(this.collection).doc(groupId.value).get();

    if (!doc.exists) {
      return null;
    }

    const group = this.toDomainEntity(doc.id, doc.data() as ScheduleGroupDoc);
    if (!includeDeleted && group.isDeleted()) {
      return null;
    }

    return group;
  }

  async findByFilter(
    filter: ScheduleGroupFilter,
    options: ScheduleGroupQueryOptions = {}
  ): Promise<PaginatedScheduleGroups> {
    let query: admin.firestore.Query = this.firestore.collection(this.collection);
    if (filter.userId) {
      query = query.where('userId', '==', filter.userId);
    }
    if (filter.platform) {
      query = query.where('platform', '==', filter.platform);
    }
    if (filter.status) {
      if (Array.isArray(filter.status)) {
        query = query.where('status', 'in', filter.status);
      } else {
        query = query.where('status', '==', filter.status);
      }
    }
    if (filter.accountId) {
      query = query.where('accountIds', 'array-contains', filter.accountId);
    }
    if (!filter.includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }
    const sortBy = options.sortBy || 'createdAt';
    const sortOrder = options.sortOrder || 'desc';
    query = query.orderBy(sortBy, sortOrder);
    const limit = options.limit || 20;
    query = query.limit(limit + 1); // Fetch one extra to check hasMore

    if (options.cursor) {
      const cursorDoc = await this.firestore.collection(this.collection).doc(options.cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    const snapshot = await query.get();
    const docs = snapshot.docs;
    const hasMore = docs.length > limit;

    const groups = docs
      .slice(0, limit)
      .map((doc) => this.toDomainEntity(doc.id, doc.data() as ScheduleGroupDoc));

    return {
      groups,
      nextCursor: hasMore ? docs[limit - 1].id : undefined,
      hasMore,
    };
  }

  async findByUserId(userId: string, includeDeleted = false): Promise<ScheduleGroup[]> {
    const result = await this.findByFilter({ userId, includeDeleted }, { limit: 1000 });
    return result.groups;
  }

  async findByUserAndPlatform(
    userId: string,
    platform: string,
    includeDeleted = false
  ): Promise<ScheduleGroup[]> {
    const result = await this.findByFilter({ userId, platform, includeDeleted }, { limit: 1000 });
    return result.groups;
  }

  async softDelete(groupId: ScheduleGroupId, deletedBy: string): Promise<void> {
    await this.firestore.collection(this.collection).doc(groupId.value).update({
      status: GroupStatus.ARCHIVED,
      deletedAt: admin.firestore.FieldValue.serverTimestamp(),
      deletedBy,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async restore(groupId: ScheduleGroupId): Promise<void> {
    const doc = await this.firestore.collection(this.collection).doc(groupId.value).get();

    if (!doc.exists) {
      throw new ValidationError(
        { requestId: '', businessId: groupId.value, platform: 'scheduling', action: 'restore_group' },
        `Schedule group ${groupId.value} not found`
      );
    }

    const data = doc.data() as ScheduleGroupDoc;

    if (!data.deletedAt) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Group is not deleted',
        context: { requestId: '', businessId: groupId.value, platform: 'scheduling', action: 'restore_group' },
        isRecoverable: false,
      });
    }
    const deletedAt = data.deletedAt.toDate();
    const hoursSinceDelete = (Date.now() - deletedAt.getTime()) / (1000 * 60 * 60);

    if (hoursSinceDelete > GROUP_CONSTRAINTS.RECOVERY_WINDOW_HOURS) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Recovery window expired',
        context: { requestId: '', businessId: groupId.value, platform: 'scheduling', action: 'restore_group' },
        isRecoverable: false,
      });
    }

    await this.firestore.collection(this.collection).doc(groupId.value).update({
      status: GroupStatus.ACTIVE,
      deletedAt: null,
      deletedBy: null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async hardDelete(groupId: ScheduleGroupId): Promise<void> {
    await this.firestore.collection(this.collection).doc(groupId.value).delete();
  }

  async cleanupExpiredGroups(retentionDays: number): Promise<number> {
    const expiredGroups = await this.findExpiredSoftDeleted(retentionDays);

    if (expiredGroups.length === 0) {
      return 0;
    }
    const batchSize = 500;
    let deleted = 0;

    for (let i = 0; i < expiredGroups.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = expiredGroups.slice(i, i + batchSize);

      for (const group of chunk) {
        const docRef = this.firestore.collection(this.collection).doc(group.id.value);
        batch.delete(docRef);
      }

      await batch.commit();
      deleted += chunk.length;
    }

    return deleted;
  }

  async findExpiredSoftDeleted(retentionDays: number): Promise<ScheduleGroup[]> {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - retentionDays);

    const snapshot = await this.firestore
      .collection(this.collection)
      .where('deletedAt', '!=', null)
      .where('deletedAt', '<', admin.firestore.Timestamp.fromDate(threshold))
      .get();

    return snapshot.docs.map((doc) => this.toDomainEntity(doc.id, doc.data() as ScheduleGroupDoc));
  }

  async updateStatus(groupId: ScheduleGroupId, status: GroupStatus): Promise<void> {
    await this.firestore.collection(this.collection).doc(groupId.value).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async findGroupsNeedingStatusUpdate(userId?: string): Promise<ScheduleGroup[]> {
    let query: admin.firestore.Query = this.firestore
      .collection(this.collection)
      .where('status', 'in', [GroupStatus.ACTIVE, GroupStatus.PARTIAL])
      .where('deletedAt', '==', null);

    if (userId) {
      query = query.where('userId', '==', userId);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) => this.toDomainEntity(doc.id, doc.data() as ScheduleGroupDoc));
  }

  async getCurrentVersion(groupId: ScheduleGroupId): Promise<number | null> {
    const doc = await this.firestore.collection(this.collection).doc(groupId.value).get();

    if (!doc.exists) {
      return null;
    }

    return (doc.data() as ScheduleGroupDoc).version;
  }

  async count(filter: ScheduleGroupFilter): Promise<number> {
    let query: admin.firestore.Query = this.firestore.collection(this.collection);

    if (filter.userId) {
      query = query.where('userId', '==', filter.userId);
    }
    if (filter.platform) {
      query = query.where('platform', '==', filter.platform);
    }
    if (filter.status) {
      if (Array.isArray(filter.status)) {
        query = query.where('status', 'in', filter.status);
      } else {
        query = query.where('status', '==', filter.status);
      }
    }
    if (!filter.includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }

    const snapshot = await query.count().get();
    return snapshot.data().count;
  }

  async hasPublishingPosts(groupId: ScheduleGroupId): Promise<boolean> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId.value)
      .where('status', '==', PostStatus.PUBLISHING)
      .limit(1)
      .get();

    return !snapshot.empty;
  }

  private toFirestoreDoc(group: ScheduleGroup): ScheduleGroupDoc {
    return {
      userId: group.userId,
      platform: group.platform,
      status: group.status,
      content: group.content,
      title: group.title,
      mediaUrls: group.mediaUrls,
      scheduleTimes: group.scheduleTimes.map((entry) => ({
        time: admin.firestore.Timestamp.fromDate(entry.time),
        status: entry.status,
        publishedAt: entry.publishedAt
          ? admin.firestore.Timestamp.fromDate(entry.publishedAt)
          : null,
        platformPostId: entry.platformPostId || null,
        accountPostIds: entry.accountPostIds || null,
      })),
      timezone: group.timezone,
      accountIds: group.accountIds,
      version: group.version,
      firstComment: group.firstComment,
      platformOptions: group.platformOptions,
      createdAt: admin.firestore.Timestamp.fromDate(group.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(group.updatedAt),
      deletedAt: group.deletedAt ? admin.firestore.Timestamp.fromDate(group.deletedAt) : null,
      deletedBy: group.deletedBy,
    };
  }

  private toDomainEntity(id: string, doc: ScheduleGroupDoc): ScheduleGroup {
    const scheduleTimes: ScheduleTimeEntry[] = (doc.scheduleTimes || []).map((entry) => {
      if (entry && typeof (entry as unknown as { toDate?: () => Date }).toDate === 'function' && !(entry as ScheduleTimeEntryDoc).time) {
        return {
          time: (entry as admin.firestore.Timestamp).toDate(),
          status: 'pending' as const,
        };
      }
      const entryDoc = entry as ScheduleTimeEntryDoc;
      return {
        time: entryDoc.time?.toDate ? entryDoc.time.toDate() : new Date(),
        status: (entryDoc.status || 'pending') as ScheduleTimeEntry['status'],
        publishedAt: entryDoc.publishedAt?.toDate ? entryDoc.publishedAt.toDate() : undefined,
        platformPostId: entryDoc.platformPostId || undefined,
        accountPostIds: entryDoc.accountPostIds || undefined,
      };
    });

    return ScheduleGroup.reconstitute({
      id: { value: id },
      userId: doc.userId,
      platform: doc.platform,
      status: doc.status as GroupStatus,
      content: doc.content,
      title: doc.title,
      mediaUrls: doc.mediaUrls || [],
      scheduleTimes,
      timezone: doc.timezone,
      accountIds: doc.accountIds || [],
      version: doc.version || 1,
      firstComment: doc.firstComment,
      platformOptions: doc.platformOptions,
      createdAt: doc.createdAt?.toDate() || new Date(),
      updatedAt: doc.updatedAt?.toDate() || new Date(),
      deletedAt: doc.deletedAt?.toDate() || null,
      deletedBy: doc.deletedBy || null,
    });
  }
}
