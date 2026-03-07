
import admin from 'firebase-admin';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';
import { IHashtagRepository, HashtagGroup } from '@domain/ports/IHashtagRepository';

interface HashtagGroupDoc {
  userId: string;
  name: string;
  tags: string[];
  platform: string | null;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseHashtagRepository implements IHashtagRepository {
  private readonly collection: admin.firestore.CollectionReference;

  constructor(private readonly firestore: admin.firestore.Firestore) {
    this.collection = this.firestore.collection('hashtag_groups');
  }

  async getByUser(userId: string, platform?: string): Promise<HashtagGroup[]> {
    const query: admin.firestore.Query = this.collection.where('userId', '==', userId);

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    const groups = snapshot.docs.map((doc) => this.mapToEntity(doc));
    if (platform) {
      return groups.filter((g) => g.platform === platform || g.platform === null);
    }

    return groups;
  }

  async getById(userId: string, id: string): Promise<HashtagGroup | null> {
    const doc = await this.collection.doc(id).get();
    if (!doc.exists) {
      return null;
    }

    const data = doc.data() as HashtagGroupDoc;
    if (data.userId !== userId) {
      return null;
    } // B?o m?t: ch? owner m?i xem du?c

    return this.mapToEntity(doc);
  }

  async create(
    userId: string,
    data: Omit<HashtagGroup, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<HashtagGroup> {
    const now = admin.firestore.Timestamp.now();
    const docRef = this.collection.doc();

    const docData: HashtagGroupDoc = {
      userId,
      name: data.name,
      tags: data.tags,
      platform: data.platform,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(docData);

    return {
      id: docRef.id,
      userId,
      name: data.name,
      tags: data.tags,
      platform: data.platform,
      createdAt: now.toDate(),
      updatedAt: now.toDate(),
    };
  }

  async update(
    userId: string,
    id: string,
    data: Partial<Pick<HashtagGroup, 'name' | 'tags' | 'platform'>>
  ): Promise<void> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new ValidationError(
        { requestId: '', businessId: id, platform: 'hashtags', action: 'update_group' },
        'Group not found'
      );
    }
    if ((doc.data() as HashtagGroupDoc).userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized',
        context: { requestId: '', businessId: userId, platform: 'hashtags', action: 'update_group' },
        isRecoverable: false,
      });
    }

    await docRef.update({
      ...data,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async delete(userId: string, id: string): Promise<void> {
    const docRef = this.collection.doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new ValidationError(
        { requestId: '', businessId: id, platform: 'hashtags', action: 'delete_group' },
        'Group not found'
      );
    }
    if ((doc.data() as HashtagGroupDoc).userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized',
        context: { requestId: '', businessId: userId, platform: 'hashtags', action: 'delete_group' },
        isRecoverable: false,
      });
    }

    await docRef.delete();
  }

  private mapToEntity(doc: admin.firestore.DocumentSnapshot): HashtagGroup {
    const data = doc.data() as HashtagGroupDoc;
    return {
      id: doc.id,
      userId: data.userId,
      name: data.name,
      tags: data.tags,
      platform: data.platform,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    };
  }
}
