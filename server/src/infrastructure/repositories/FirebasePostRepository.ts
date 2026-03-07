import admin from 'firebase-admin';

import {
  Post,
  PostId,
  UserId,
  PostStatus,
  AccountId,
  ContentSource,
  ApprovalStatus,
} from '../../domain/entities/Post';
import {
  IPostRepository,
  HourlyEngagementStats,
  GroupPostFilter,
} from '../../domain/ports/IPostRepository';
import { Media, MediaType } from '../../domain/value-objects/Media';
import { OriginalPayload } from '../../domain/value-objects/OriginalPayload';
import { PostContent } from '../../domain/value-objects/PostContent';
import { RepeatConfig } from '../../domain/value-objects/RepeatConfig';
import { ScheduledTime } from '../../domain/value-objects/ScheduledTime';

interface FirebasePost {
  userId: string;
  content: string;
  link: string | null;
  mediaUrls: (string | { url: string; type: string; mimeType?: string; thumbnail?: string; metadata?: Record<string, unknown>; originalUrl?: string })[];
  targetAccountIds: string[];
  socialAccountIds?: string[];
  platform?: string;
  scheduledTime: admin.firestore.Timestamp | null;
  status: string;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  isReel?: boolean;
  platformIds?: Record<string, string>;
  originalPayload?: OriginalPayload;
  repeatConfig?: RepeatConfig;
  firstComment?: string;
  firstCommentPosted?: boolean;
  firstCommentId?: string;
  groupId?: string;
  contentSource?: string;
  isDetachedSchedule?: boolean;
  displayTimezone?: string;
  deletedAt?: admin.firestore.Timestamp | null;
  deletedBy?: string | null;
  lastUpdatedBy?: string | null;
  updatedBy?: string | null;
  approvalStatus?: string;
  idempotencyKey?: string;
  publishAttempts?: number;
  lastPublishAttempt?: admin.firestore.Timestamp;
}

export class FirebasePostRepository implements IPostRepository {
  constructor(private readonly firestore: admin.firestore.Firestore) { }

  public async save(post: Post): Promise<void> {
    const data = this.mapToFirebase(post);

    await this.firestore.collection('posts').doc(post.id.value).set(data);
  }

  public async findById(postId: PostId): Promise<Post | null> {
    const doc = await this.firestore.collection('posts').doc(postId.value).get();

    if (!doc.exists) {
      return null;
    }

    return this.mapToDomain(doc.id, doc.data() as FirebasePost);
  }

  public async findByUserId(userId: UserId): Promise<Post[]> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('userId', '==', userId.value)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }

  public async updateStatus(postId: PostId, status: PostStatus): Promise<void> {
    await this.firestore.collection('posts').doc(postId.value).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
  public async findByDateRange(
    userId: UserId,
    startDate: Date,
    endDate: Date,
    accountIds?: AccountId[]
  ): Promise<Post[]> {
    const query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('userId', '==', userId.value)
      .where('scheduledTime', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .where('scheduledTime', '<=', admin.firestore.Timestamp.fromDate(endDate))
      .orderBy('scheduledTime', 'asc');

    const snapshot = await query.get();
    let posts = snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
    if (accountIds && accountIds.length > 0) {
      const accountIdValues = accountIds.map((acc) => acc.value);
      posts = posts.filter((post) =>
        post.targetAccounts.some((acc) => accountIdValues.includes(acc.value))
      );
    }

    return posts;
  }

  public async findPosts(options: {
    userId: UserId;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<Post[]> {
    let query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('userId', '==', options.userId.value);
    if (options.status) {
      query = query.where('status', '==', options.status);
    }
    if (options.startDate || options.endDate) {
      if (options.startDate) {
        query = query.where(
          'scheduledTime',
          '>=',
          admin.firestore.Timestamp.fromDate(options.startDate)
        );
      }
      if (options.endDate) {
        query = query.where(
          'scheduledTime',
          '<=',
          admin.firestore.Timestamp.fromDate(options.endDate)
        );
      }
      query = query.orderBy('scheduledTime', 'asc');
    } else {
      query = query.orderBy('createdAt', 'desc');
    }

    if (options.limit) {
      query = query.limit(options.limit);
    }

    try {
      const snapshot = await query.get();
      let posts = snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
      posts = posts.filter((p) => !p.deletedAt);

      return posts;
    } catch (error) {
      throw error;
    }
  }

  public async findDueScheduledPosts(until: Date): Promise<Post[]> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('status', '==', PostStatus.SCHEDULED)
      .where('scheduledTime', '<=', admin.firestore.Timestamp.fromDate(until))
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }

  public async delete(postId: PostId): Promise<void> {
    await this.firestore.collection('posts').doc(postId.value).delete();
  }
  public async tryIncrementPublishAttempts(
    postId: PostId,
    maxRetries: number
  ): Promise<Post | null> {
    const docRef = this.firestore.collection('posts').doc(postId.value);

    try {
      return await this.firestore.runTransaction(async (transaction) => {
        const doc = await transaction.get(docRef);

        if (!doc.exists) {
          return null;
        }

        const data = doc.data() as FirebasePost & {
          publishAttempts?: number;
          idempotencyKey?: string;
          lastPublishAttempt?: admin.firestore.Timestamp;
        };
        const currentAttempts = data.publishAttempts || 0;
        if (currentAttempts >= maxRetries) {
          return null;
        }
        if (data.status === PostStatus.PUBLISHING || data.status === PostStatus.PUBLISHED) {
          return null;
        }
        if (data.status === PostStatus.PAUSED) {
          return null;
        }
        transaction.update(docRef, {
          publishAttempts: currentAttempts + 1,
          status: PostStatus.PUBLISHING,
          lastPublishAttempt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return this.mapToDomain(doc.id, {
          ...data,
          publishAttempts: currentAttempts + 1,
          status: PostStatus.PUBLISHING,
          updatedAt: admin.firestore.Timestamp.now(),
        } as FirebasePost);
      });
    } catch (error) {
      return null;
    }
  }
  public async findByParentId(parentPostId: string): Promise<Post[]> {
    const childrenSnapshot = await this.firestore
      .collection('posts')
      .where('repeatConfig.parentPostId', '==', parentPostId)
      .get();

    const children = childrenSnapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebasePost)
    );
    const parentDoc = await this.firestore.collection('posts').doc(parentPostId).get();
    if (parentDoc.exists) {
      const parent = this.mapToDomain(parentDoc.id, parentDoc.data() as FirebasePost);
      return [parent, ...children];
    }

    return children;
  }
  public async findPublishedPostsForAnalysis(
    userId: UserId,
    platform: string,
    daysBack = 30,
    cursor?: Date,
    pageSize = 200
  ): Promise<{ posts: Post[]; nextCursor?: Date }> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);
    const safeLimitPageSize = Math.min(pageSize, 500);

    try {
      let query = this.firestore
        .collection('posts')
        .where('userId', '==', userId.value)
        .where('status', '==', PostStatus.PUBLISHED)
        .where('updatedAt', '>=', admin.firestore.Timestamp.fromDate(startDate))
        .orderBy('updatedAt', 'desc');
      if (cursor) {
        query = query.startAfter(admin.firestore.Timestamp.fromDate(cursor));
      }
      const snapshot = await query.limit(safeLimitPageSize + 1).get();

      const hasMore = snapshot.docs.length > safeLimitPageSize;
      const docs = hasMore ? snapshot.docs.slice(0, safeLimitPageSize) : snapshot.docs;

      let posts = docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
      if (platform && platform !== 'all') {
        posts = posts.filter((post) => {
          if (post.platform === platform) {
            return true;
          }
          return false;
        });
      }
      let nextCursor: Date | undefined;
      if (hasMore && docs.length > 0) {
        const lastDoc = docs[docs.length - 1];
        const lastDocData = lastDoc.data() as FirebasePost;
        nextCursor = lastDocData.updatedAt.toDate();
      }

      return { posts, nextCursor };
    } catch (error) {
      return { posts: [] };
    }
  }

  private mapToFirebase(post: Post): FirebasePost & {
    idempotencyKey?: string;
    publishAttempts?: number;
    lastPublishAttempt?: admin.firestore.Timestamp;
  } {
    return {
      userId: post.userId.value,
      content: post.content.text,
      link: post.content.link,
      mediaUrls: post.media.map((m) => ({
        url: m.url,
        originalUrl: m.originalUrl || undefined,
        type: m.type,
        mimeType: m.mimeType,
        thumbnail: m.thumbnail,
        metadata: m.metadata || {},
      })),
      targetAccountIds: post.targetAccounts.map((acc) => acc.value),
      scheduledTime: post.scheduledTime
        ? admin.firestore.Timestamp.fromDate(post.scheduledTime.value)
        : null,
      status: post.status,
      createdAt: admin.firestore.Timestamp.fromDate(post.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(post.updatedAt),
      platformIds: post.platformIds ? Object.fromEntries(post.platformIds) : {},
      idempotencyKey: post.idempotencyKey,
      publishAttempts: post.publishAttempts || 0,
      lastPublishAttempt: post.lastPublishAttempt
        ? admin.firestore.Timestamp.fromDate(post.lastPublishAttempt)
        : undefined,
      originalPayload: post.originalPayload
        ? JSON.parse(JSON.stringify(post.originalPayload))
        : null,
      repeatConfig: post.repeatConfig,
      firstComment: post.firstComment,
      firstCommentPosted: post.firstCommentPosted || false,
      firstCommentId: post.firstCommentId,
      groupId: post.groupId,
      contentSource: post.contentSource,
      isDetachedSchedule: post.isDetachedSchedule || false,
      displayTimezone: post.displayTimezone,
      deletedAt: post.deletedAt ? admin.firestore.Timestamp.fromDate(post.deletedAt) : null,
      deletedBy: post.deletedBy || null,
      lastUpdatedBy: post.lastUpdatedBy || null,
      approvalStatus: post.approvalStatus || 'none',
    };
  }

  private mapToDomain(id: string, data: FirebasePost): Post {
    const content = PostContent.create(data.content, data.link);

    const media = (data.mediaUrls || [])
      .map((m) => {
        if (typeof m === 'string') {
          if (!m || m.trim() === '') {
            return null;
          }
          const isVideo = /\.(mp4|mov|avi|webm)$/i.test(m);
          return Media.create(m, isVideo ? MediaType.VIDEO : MediaType.IMAGE);
        }
        if (!m.url || m.url.trim() === '') {
          return null;
        }
        return Media.create(
          m.url,
          m.type as MediaType,
          m.mimeType,
          m.thumbnail,
          m.metadata || {},
          m.originalUrl
        );
      })
      .filter((m): m is Media => m !== null);
    const scheduledTime = data.scheduledTime
      ? ScheduledTime.create(data.scheduledTime.toDate(), true)
      : null;
    const accountIds =
      data.targetAccountIds?.length > 0 ? data.targetAccountIds : data.socialAccountIds || [];
    const platformIds = new Map<string, string>(Object.entries(data.platformIds || {}));

    return Post.create({
      id: { value: id },
      userId: { value: data.userId },
      content,
      media,
      targetAccounts: accountIds.map((accId) => ({ value: accId })),
      scheduledTime,
      platform: data.platform,
      platformIds,
      idempotencyKey: data.idempotencyKey,
      publishAttempts: data.publishAttempts || 0,
      originalPayload: data.originalPayload,
      firstComment: data.firstComment,
      firstCommentPosted: data.firstCommentPosted || false,
      firstCommentId: data.firstCommentId,
      repeatConfig: data.repeatConfig,
      groupId: data.groupId,
      contentSource: data.contentSource as ContentSource,
      isDetachedSchedule: data.isDetachedSchedule,
      displayTimezone: data.displayTimezone,
      status: data.status as PostStatus,
      createdAt: data.createdAt?.toDate(),
      updatedAt: data.updatedAt?.toDate(),
      lastUpdatedBy: data.lastUpdatedBy || data.updatedBy || null,
      approvalStatus: data.approvalStatus as ApprovalStatus,
    });
  }

  public async findByGroupId(groupId: string, includeDeleted = false): Promise<Post[]> {
    let query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('groupId', '==', groupId);

    if (!includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }

  public async findByGroupFilter(filter: GroupPostFilter): Promise<Post[]> {
    let query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('groupId', '==', filter.groupId);

    if (filter.accountId) {
      query = query.where('targetAccountIds', 'array-contains', filter.accountId);
    }

    if (filter.status) {
      if (Array.isArray(filter.status)) {
        query = query.where('status', 'in', filter.status);
      } else {
        query = query.where('status', '==', filter.status);
      }
    }

    if (filter.contentSource != null) {
      query = query.where('contentSource', '==', filter.contentSource);
    }

    if (filter.isDetachedSchedule !== undefined) {
      query = query.where('isDetachedSchedule', '==', filter.isDetachedSchedule);
    }

    if (!filter.includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }

  public async updateGroupPosts(
    groupId: string,
    updates: Partial<{
      content: string;
      mediaUrls: string[];
      firstComment: string;
    }>,
    options?: {
      includeCustomized?: boolean;
      excludeStatuses?: PostStatus[];
    }
  ): Promise<number> {
    let query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('deletedAt', '==', null);
    if (!options?.includeCustomized) {
      query = query.where('contentSource', '==', ContentSource.GROUP);
    }

    const snapshot = await query.get();
    let postsToUpdate = snapshot.docs;
    if (options?.excludeStatuses?.length) {
      postsToUpdate = postsToUpdate.filter(
        (doc) => !options.excludeStatuses!.includes(doc.data().status as PostStatus)
      );
    }

    if (postsToUpdate.length === 0) {
      return 0;
    }
    const batchSize = 500;
    let updated = 0;

    for (let i = 0; i < postsToUpdate.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = postsToUpdate.slice(i, i + batchSize);

      for (const doc of chunk) {
        const updateData: Record<string, unknown> = {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        if (updates.content !== undefined) {
          updateData.content = updates.content;
        }
        if (updates.mediaUrls !== undefined) {
          updateData.mediaUrls = updates.mediaUrls.map((url) => ({
            url,
            type: 'image',
          }));
        }
        if (updates.firstComment !== undefined) {
          updateData.firstComment = updates.firstComment;
        }

        batch.update(doc.ref, updateData);
      }

      await batch.commit();
      updated += chunk.length;
    }

    return updated;
  }

  public async updateGroupPostsStatus(
    groupId: string,
    fromStatus: PostStatus | PostStatus[],
    toStatus: PostStatus
  ): Promise<number> {
    const fromStatuses = Array.isArray(fromStatus) ? fromStatus : [fromStatus];

    const query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('status', 'in', fromStatuses)
      .where('deletedAt', '==', null);

    const snapshot = await query.get();

    if (snapshot.empty) {
      return 0;
    }
    const batchSize = 500;
    let updated = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.update(doc.ref, {
          status: toStatus,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      updated += chunk.length;
    }

    return updated;
  }
  public async updateGroupPostsStructural(
    groupId: string,
    updates: Partial<{
      scheduledTime: Date;
      timezone: string;
      status: PostStatus;
    }>,
    options?: {
      excludeStatuses?: PostStatus[];
      scheduleTimeOffset?: number;
    }
  ): Promise<number> {
    const query: admin.firestore.Query = this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('deletedAt', '==', null);

    const snapshot = await query.get();

    if (snapshot.empty) {
      return 0;
    }
    let postsToUpdate = snapshot.docs;
    if (options?.excludeStatuses?.length) {
      postsToUpdate = postsToUpdate.filter(
        (doc) => !options.excludeStatuses!.includes(doc.data().status as PostStatus)
      );
    }

    if (postsToUpdate.length === 0) {
      return 0;
    }
    const batchSize = 500;
    let updated = 0;

    for (let i = 0; i < postsToUpdate.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = postsToUpdate.slice(i, i + batchSize);

      for (const doc of chunk) {
        const updateData: Record<string, unknown> = {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        if (updates.status !== undefined) {
          updateData.status = updates.status;
        }
        if (updates.timezone !== undefined) {
          updateData.displayTimezone = updates.timezone;
        }
        if (options?.scheduleTimeOffset !== undefined) {
          const existingTime = doc.data().scheduledTime;
          if (existingTime) {
            const existingDate = existingTime.toDate
              ? existingTime.toDate()
              : new Date(existingTime);
            const newDate = new Date(
              existingDate.getTime() + options.scheduleTimeOffset * 60 * 1000
            );
            updateData.scheduledTime = newDate;
          }
        } else if (updates.scheduledTime !== undefined) {
          updateData.scheduledTime = updates.scheduledTime;
        }

        batch.update(doc.ref, updateData);
      }

      await batch.commit();
      updated += chunk.length;
    }

    return updated;
  }

  public async softDeleteGroupAccountPosts(
    groupId: string,
    accountId: string,
    deletedBy: string
  ): Promise<number> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('targetAccountIds', 'array-contains', accountId)
      .where('deletedAt', '==', null)
      .get();

    if (snapshot.empty) {
      return 0;
    }

    const batchSize = 500;
    let deleted = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.update(doc.ref, {
          deletedAt: admin.firestore.FieldValue.serverTimestamp(),
          deletedBy,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      deleted += chunk.length;
    }

    return deleted;
  }

  public async softDeleteGroupPosts(groupId: string, deletedBy: string): Promise<number> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('deletedAt', '==', null)
      .get();

    if (snapshot.empty) {
      return 0;
    }

    const batchSize = 500;
    let deleted = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.update(doc.ref, {
          deletedAt: admin.firestore.FieldValue.serverTimestamp(),
          deletedBy,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      deleted += chunk.length;
    }

    return deleted;
  }

  public async hardDeleteGroupPosts(groupId: string): Promise<number> {
    const snapshot = await this.firestore.collection('posts').where('groupId', '==', groupId).get();

    if (snapshot.empty) {
      return 0;
    }

    const batchSize = 500;
    let deleted = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.delete(doc.ref);
      }

      await batch.commit();
      deleted += chunk.length;
    }

    return deleted;
  }

  public async hasPublishingPosts(groupId: string): Promise<boolean> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('status', '==', PostStatus.PUBLISHING)
      .limit(1)
      .get();

    return !snapshot.empty;
  }

  public async countPostsByStatus(groupId: string): Promise<Record<PostStatus, number>> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('deletedAt', '==', null)
      .get();

    const counts: Record<string, number> = {};

    for (const status of Object.values(PostStatus)) {
      counts[status] = 0;
    }

    for (const doc of snapshot.docs) {
      const status = doc.data().status as PostStatus;
      counts[status] = (counts[status] || 0) + 1;
    }

    return counts as Record<PostStatus, number>;
  }

  public async restoreGroupPosts(groupId: string): Promise<number> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('groupId', '==', groupId)
      .where('deletedAt', '!=', null)
      .get();

    if (snapshot.empty) {
      return 0;
    }

    const batchSize = 500;
    let restored = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.update(doc.ref, {
          deletedAt: null,
          deletedBy: null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      restored += chunk.length;
    }

    return restored;
  }

  public async cleanupExpiredPosts(retentionDays: number): Promise<number> {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - retentionDays);

    const snapshot = await this.firestore
      .collection('posts')
      .where('deletedAt', '!=', null)
      .where('deletedAt', '<', admin.firestore.Timestamp.fromDate(threshold))
      .get();

    if (snapshot.empty) {
      return 0;
    }

    const batchSize = 500;
    let deleted = 0;

    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = snapshot.docs.slice(i, i + batchSize);

      for (const doc of chunk) {
        batch.delete(doc.ref);
      }

      await batch.commit();
      deleted += chunk.length;
    }

    return deleted;
  }
  public async findStuckPublishingPosts(stuckThreshold: Date): Promise<Post[]> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('status', '==', PostStatus.PUBLISHING)
      .where('lastPublishAttempt', '<', admin.firestore.Timestamp.fromDate(stuckThreshold))
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }
  public async recoverStuckPublishingPosts(stuckThreshold: Date): Promise<number> {
    const stuckPosts = await this.findStuckPublishingPosts(stuckThreshold);

    if (stuckPosts.length === 0) {
      return 0;
    }

    const batchSize = 500;
    let recovered = 0;

    for (let i = 0; i < stuckPosts.length; i += batchSize) {
      const batch = this.firestore.batch();
      const chunk = stuckPosts.slice(i, i + batchSize);

      for (const post of chunk) {
        const docRef = this.firestore.collection('posts').doc(post.id.value);
        batch.update(docRef, {
          status: PostStatus.SCHEDULED,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await batch.commit();
      recovered += chunk.length;
    }

    return recovered;
  }

  public async update(post: Post): Promise<void> {
    const data = this.mapToFirebase(post);
    await this.firestore
      .collection('posts')
      .doc(post.id.value)
      .update(data as unknown as admin.firestore.UpdateData<FirebasePost>);
  }

  public async findByApprovalStatus(
    approvalStatuses: ApprovalStatus[],
    options?: { limit?: number; offset?: number }
  ): Promise<Post[]> {
    let query = this.firestore
      .collection('posts')
      .where('approvalStatus', 'in', approvalStatuses)
      .where('deletedAt', '==', null)
      .orderBy('updatedAt', 'desc');

    if (options?.limit) {
      query = query.limit(options.limit);
    } else {
      query = query.limit(100);
    }

    const snapshot = await query.get();

    const posts = snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
    const offset = options?.offset ?? 0;
    return offset > 0 ? posts.slice(offset) : posts;
  }
  public async findAllByStatusAndDate(statuses: PostStatus[], before: Date): Promise<Post[]> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('status', 'in', statuses)
      .where('updatedAt', '<=', admin.firestore.Timestamp.fromDate(before))
      .where('deletedAt', '==', null)
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }

  public async findAllByApprovalStatusAndDate(approvalStatuses: ApprovalStatus[], before: Date): Promise<Post[]> {
    const snapshot = await this.firestore
      .collection('posts')
      .where('approvalStatus', 'in', approvalStatuses)
      .where('updatedAt', '<=', admin.firestore.Timestamp.fromDate(before))
      .where('deletedAt', '==', null)
      .get();

    return snapshot.docs.map((doc) => this.mapToDomain(doc.id, doc.data() as FirebasePost));
  }
}
