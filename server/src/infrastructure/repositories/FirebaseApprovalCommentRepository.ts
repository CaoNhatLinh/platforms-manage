
import admin from 'firebase-admin';

import {
  ApprovalComment,
  CommentId,
  CommentType,
  ApprovalAction,
  CommentAttachment,
} from '../../domain/entities/ApprovalComment';
import {
  IApprovalCommentRepository,
  ApprovalCommentFilter,
  PaginatedComments,
  CommentParticipant,
} from '../../domain/ports/IApprovalCommentRepository';

interface FirebaseApprovalComment {
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  type: string;
  text: string;
  action?: string;
  attachments?: CommentAttachment[];
  mentions?: string[];
  isEdited: boolean;
  deletedAt: admin.firestore.Timestamp | null;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseApprovalCommentRepository implements IApprovalCommentRepository {
  private readonly collectionName = 'approval_comments';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  public async save(comment: ApprovalComment): Promise<void> {
    const data = this.mapToFirebase(comment);
    await this.firestore
      .collection(this.collectionName)
      .doc(comment.id.value)
      .set(data);
  }

  public async findById(commentId: CommentId): Promise<ApprovalComment | null> {
    const doc = await this.firestore
      .collection(this.collectionName)
      .doc(commentId.value)
      .get();

    if (!doc.exists) {
      return null;
    }

    return this.mapToDomain(doc.id, doc.data() as FirebaseApprovalComment);
  }

  public async findByPostId(
    postId: string,
    includeDeleted = false
  ): Promise<ApprovalComment[]> {
    let query: admin.firestore.Query = this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId);
    if (!includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }

    const snapshot = await query.orderBy('createdAt', 'asc').get();

    return snapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseApprovalComment)
    );
  }

  public async findByFilter(filter: ApprovalCommentFilter): Promise<ApprovalComment[]> {
    let query: admin.firestore.Query = this.firestore
      .collection(this.collectionName)
      .where('postId', '==', filter.postId);

    if (filter.userId) {
      query = query.where('userId', '==', filter.userId);
    }
    if (!filter.includeDeleted) {
      query = query.where('deletedAt', '==', null);
    }

    if (filter.afterDate) {
      query = query.where(
        'createdAt',
        '>',
        admin.firestore.Timestamp.fromDate(filter.afterDate)
      );
    }

    if (filter.beforeDate) {
      query = query.where(
        'createdAt',
        '<',
        admin.firestore.Timestamp.fromDate(filter.beforeDate)
      );
    }

    query = query.orderBy('createdAt', 'asc');

    if (filter.limit) {
      query = query.limit(filter.limit);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseApprovalComment)
    );
  }

  public async update(comment: ApprovalComment): Promise<void> {
    const data = this.mapToFirebase(comment);
    await this.firestore
      .collection(this.collectionName)
      .doc(comment.id.value)
      .update(data as FirebaseFirestore.UpdateData<FirebaseApprovalComment>);
  }

  public async deleteByPostId(postId: string): Promise<number> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .get();

    if (snapshot.empty) return 0;
    const chunks = this.chunkArray(snapshot.docs, 500);
    let totalDeleted = 0;

    for (const chunk of chunks) {
      const batch = this.firestore.batch();
      chunk.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
      totalDeleted += chunk.length;
    }

    return totalDeleted;
  }

  public async countByPostId(postId: string): Promise<number> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('deletedAt', '==', null)
      .get();

    return snapshot.size;
  }
  public async countByPostIds(postIds: string[]): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (postIds.length === 0) return result;
    postIds.forEach(id => result.set(id, 0));
    const chunks = this.chunkArray(postIds, 10);

    for (const chunk of chunks) {
      const snapshot = await this.firestore
        .collection(this.collectionName)
        .where('postId', 'in', chunk)
        .where('deletedAt', '==', null)
        .get();
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const postId = data.postId as string;
        const current = result.get(postId) || 0;
        result.set(postId, current + 1);
      });
    }

    return result;
  }

  public async batchSave(comments: ApprovalComment[]): Promise<void> {
    if (comments.length === 0) return;

    const chunks = this.chunkArray(comments, 500);

    for (const chunk of chunks) {
      const batch = this.firestore.batch();
      chunk.forEach((comment) => {
        const docRef = this.firestore
          .collection(this.collectionName)
          .doc(comment.id.value);
        batch.set(docRef, this.mapToFirebase(comment));
      });
      await batch.commit();
    }
  }

  public async findLatestByPostIds(
    postIds: string[]
  ): Promise<Map<string, ApprovalComment>> {
    const result = new Map<string, ApprovalComment>();
    if (postIds.length === 0) return result;
    const chunks = this.chunkArray(postIds, 30);

    for (const chunk of chunks) {
      const snapshot = await this.firestore
        .collection(this.collectionName)
        .where('postId', 'in', chunk)
        .where('deletedAt', '==', null)
        .orderBy('createdAt', 'desc')
        .get();
      snapshot.docs.forEach((doc) => {
        const data = doc.data() as FirebaseApprovalComment;
        if (!result.has(data.postId)) {
          result.set(data.postId, this.mapToDomain(doc.id, data));
        }
      });
    }

    return result;
  }
  public async findPaginated(
    postId: string,
    limit: number,
    beforeDate?: Date
  ): Promise<PaginatedComments> {
    let query: admin.firestore.Query = this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('deletedAt', '==', null);

    if (beforeDate) {
      query = query.where(
        'createdAt',
        '<',
        admin.firestore.Timestamp.fromDate(beforeDate)
      );
    }
    query = query.orderBy('createdAt', 'desc').limit(limit + 1);

    const snapshot = await query.get();
    const docs = snapshot.docs;
    const hasMore = docs.length > limit;
    const resultDocs = hasMore ? docs.slice(0, limit) : docs;
    const comments = resultDocs.map((doc) =>
      this.mapToDomain(doc.id, doc.data() as FirebaseApprovalComment)
    );
    comments.reverse();
    const total = await this.countByPostId(postId);

    return {
      comments,
      total,
      hasMore,
      oldestDate: comments.length > 0 ? comments[0].createdAt : undefined,
      newestDate: comments.length > 0 ? comments[comments.length - 1].createdAt : undefined,
    };
  }
  public async findParticipantsByPostId(postId: string): Promise<CommentParticipant[]> {
    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('postId', '==', postId)
      .where('deletedAt', '==', null)
      .orderBy('createdAt', 'desc')
      .get();

    const participantsMap = new Map<string, CommentParticipant>();

    snapshot.docs.forEach((doc) => {
      const data = doc.data() as FirebaseApprovalComment;
      if (!participantsMap.has(data.userId)) {
        participantsMap.set(data.userId, {
          userId: data.userId,
          userName: data.userName,
          userAvatar: data.userAvatar,
          lastActive: data.createdAt.toDate(),
        });
      }
    });

    return Array.from(participantsMap.values());
  }
  public async findAllParticipants(limit = 100): Promise<CommentParticipant[]> {
    const fetchLimit = Math.min(limit * 5, 300);

    const snapshot = await this.firestore
      .collection(this.collectionName)
      .where('deletedAt', '==', null)
      .orderBy('createdAt', 'desc')
      .limit(fetchLimit)
      .get();

    const participantsMap = new Map<string, CommentParticipant>();

    for (const doc of snapshot.docs) {
      const data = doc.data() as FirebaseApprovalComment;
      if (!participantsMap.has(data.userId)) {
        participantsMap.set(data.userId, {
          userId: data.userId,
          userName: data.userName,
          userAvatar: data.userAvatar,
          lastActive: data.createdAt.toDate(),
        });
        if (participantsMap.size >= limit) break;
      }
    }
    return Array.from(participantsMap.values()).slice(0, limit);
  }

  private mapToFirebase(comment: ApprovalComment): FirebaseApprovalComment {
    return {
      postId: comment.postId,
      userId: comment.userId,
      userName: comment.userName,
      userAvatar: comment.userAvatar || undefined,
      type: comment.type,
      text: comment.text,
      action: comment.action || undefined,
      attachments:
        comment.attachments.length > 0 ? comment.attachments : undefined,
      mentions: comment.mentions.length > 0 ? comment.mentions : undefined,
      isEdited: comment.isEdited,
      deletedAt: comment.deletedAt
        ? admin.firestore.Timestamp.fromDate(comment.deletedAt)
        : null,
      createdAt: admin.firestore.Timestamp.fromDate(comment.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(comment.updatedAt),
    };
  }

  private mapToDomain(
    id: string,
    data: FirebaseApprovalComment
  ): ApprovalComment {
    return ApprovalComment.create({
      id: { value: id },
      postId: data.postId,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar,
      type: (data.type as CommentType) || CommentType.TEXT,
      text: data.text || '',
      action: data.action as ApprovalAction | undefined,
      attachments: data.attachments || [],
      mentions: data.mentions || [],
      isEdited: data.isEdited || false,
      deletedAt: data.deletedAt ? data.deletedAt.toDate() : null,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    });
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}
