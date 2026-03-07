
import admin from 'firebase-admin';

import { MediaTag, MediaTagId } from '../../domain/entities/MediaTag';
import { IMediaTagRepository } from '../../domain/ports/IMediaTagRepository';

interface FirebaseMediaTag {
  userId: string;
  name: string;
  color: string | null;
  usageCount: number;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseMediaTagRepository implements IMediaTagRepository {
  private readonly collection = 'media_tags';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async save(tag: MediaTag): Promise<void> {
    const data = this.mapToFirebase(tag);
    await this.firestore.collection(this.collection).doc(tag.id.value).set(data);
  }

  async findById(id: MediaTagId): Promise<MediaTag | null> {
    const doc = await this.firestore.collection(this.collection).doc(id.value).get();

    if (!doc.exists) {
      return null;
    }
    return this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaTag);
  }

  async findByName(userId: string, name: string): Promise<MediaTag | null> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .where('name', '==', name.trim().toLowerCase())
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }
    const doc = snapshot.docs[0];
    return this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaTag);
  }

  async findAllByUser(userId: string): Promise<MediaTag[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .orderBy('name', 'asc')
      .get();

    return snapshot.docs.map((doc) => this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaTag));
  }

  async delete(id: MediaTagId): Promise<void> {
    await this.firestore.collection(this.collection).doc(id.value).delete();
  }

  async incrementUsageCount(id: MediaTagId): Promise<void> {
    const ref = this.firestore.collection(this.collection).doc(id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      if (!doc.exists) {
        return;
      }

      const currentCount = doc.data()?.usageCount || 0;
      transaction.update(ref, {
        usageCount: currentCount + 1,
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });
  }

  async decrementUsageCount(id: MediaTagId): Promise<void> {
    const ref = this.firestore.collection(this.collection).doc(id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      if (!doc.exists) {
        return;
      }

      const currentCount = doc.data()?.usageCount || 0;
      transaction.update(ref, {
        usageCount: Math.max(0, currentCount - 1),
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });
  }

  async batchIncrementUsage(ids: MediaTagId[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    const batch = this.firestore.batch();
    for (const id of ids) {
      const ref = this.firestore.collection(this.collection).doc(id.value);
      batch.update(ref, {
        usageCount: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.Timestamp.now(),
      });
    }
    await batch.commit();
  }

  async batchDecrementUsage(ids: MediaTagId[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    for (const id of ids) {
      await this.decrementUsageCount(id);
    }
  }

  async findByIds(ids: MediaTagId[]): Promise<MediaTag[]> {
    if (ids.length === 0) return [];
    const chunks: MediaTagId[][] = [];
    for (let i = 0; i < ids.length; i += 30) {
      chunks.push(ids.slice(i, i + 30));
    }

    const results: MediaTag[] = [];
    for (const chunk of chunks) {
      const snapshot = await this.firestore
        .collection(this.collection)
        .where(
          admin.firestore.FieldPath.documentId(),
          'in',
          chunk.map((id) => id.value)
        )
        .get();

      snapshot.docs.forEach((doc) => {
        results.push(this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaTag));
      });
    }

    return results;
  }

  async searchByName(userId: string, query: string, limit = 10): Promise<MediaTag[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const queryLower = query.trim().toLowerCase();
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .where('name', '>=', queryLower)
      .where('name', '<=', `${queryLower}\uf8ff`)
      .orderBy('name', 'asc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaTag));
  }

  private mapToFirebase(tag: MediaTag): FirebaseMediaTag {
    return {
      userId: tag.userId,
      name: tag.name.toLowerCase(), // Lưu lowercase để tìm kiếm
      color: tag.color,
      usageCount: tag.usageCount,
      createdAt: admin.firestore.Timestamp.fromDate(tag.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(tag.updatedAt),
    };
  }

  private mapFromFirebase(id: string, data: FirebaseMediaTag): MediaTag {
    return MediaTag.reconstitute({
      id: { value: id },
      userId: data.userId,
      name: data.name,
      color: data.color,
      usageCount: data.usageCount || 0,
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    });
  }
}
