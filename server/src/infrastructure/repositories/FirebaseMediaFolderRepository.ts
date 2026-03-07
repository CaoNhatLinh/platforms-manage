
import admin from 'firebase-admin';

import { MediaFolder, MediaFolderId } from '../../domain/entities/MediaFolder';
import { IMediaFolderRepository } from '../../domain/ports/IMediaFolderRepository';
import { ValidationError } from '../../domain/errors/DomainError';

interface FirebaseMediaFolder {
  userId: string;
  name: string;
  parentId: string | null;
  color: string | null;
  icon: string | null;
  assetCount: number;
  order?: string | number;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseMediaFolderRepository implements IMediaFolderRepository {
  private readonly collection = 'media_folders';

  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async save(folder: MediaFolder): Promise<void> {
    const data = this.mapToFirebase(folder);
    await this.firestore.collection(this.collection).doc(folder.id.value).set(data);
  }

  async findById(id: MediaFolderId): Promise<MediaFolder | null> {
    const doc = await this.firestore.collection(this.collection).doc(id.value).get();

    if (!doc.exists) {
      return null;
    }
    return this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaFolder);
  }

  async findAllByUser(userId: string): Promise<MediaFolder[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .orderBy('order', 'asc')
      .orderBy('name', 'asc')
      .get();

    return this.processSnapshotWithMigration(snapshot);
  }

  async findChildren(parentId: MediaFolderId): Promise<MediaFolder[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('parentId', '==', parentId.value)
      .orderBy('order', 'asc')
      .orderBy('name', 'asc')
      .get();

    return this.processSnapshotWithMigration(snapshot);
  }

  async findRootFolders(userId: string): Promise<MediaFolder[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .where('parentId', '==', null)
      .orderBy('order', 'asc')
      .orderBy('name', 'asc')
      .get();

    return this.processSnapshotWithMigration(snapshot);
  }

  private async processSnapshotWithMigration(
    snapshot: admin.firestore.QuerySnapshot
  ): Promise<MediaFolder[]> {
    const batch = this.firestore.batch();
    let migrationNeeded = false;
    let batchCount = 0;

    const results: { id: string; data: FirebaseMediaFolder }[] = [];

    snapshot.docs.forEach((doc) => {
      const data = doc.data() as FirebaseMediaFolder;
      if (typeof data.order === 'number') {
        const newOrder = data.order.toString().padStart(10, '0');
        batch.update(doc.ref, { order: newOrder });
        data.order = newOrder;

        migrationNeeded = true;
        batchCount++;
      }

      results.push({ id: doc.id, data });
    });

    if (migrationNeeded && batchCount > 0) {
      try {
        await batch.commit();
      } catch (error) {
      }
    }
    results.sort((a, b) => {
      const orderA = String(a.data.order || '');
      const orderB = String(b.data.order || '');
      const orderCompare = orderA.localeCompare(orderB);
      if (orderCompare !== 0) {
        return orderCompare;
      }
      return a.data.name.localeCompare(b.data.name);
    });

    return results.map((item) => this.mapFromFirebase(item.id, item.data));
  }

  async delete(id: MediaFolderId): Promise<void> {
    await this.firestore.collection(this.collection).doc(id.value).delete();
  }

  async updateAssetCount(id: MediaFolderId, count: number): Promise<void> {
    await this.firestore.collection(this.collection).doc(id.value).update({
      assetCount: count,
      updatedAt: admin.firestore.Timestamp.now(),
    });
  }

  async isEmpty(id: MediaFolderId): Promise<boolean> {
    const subFolders = await this.firestore
      .collection(this.collection)
      .where('parentId', '==', id.value)
      .limit(1)
      .get();

    if (!subFolders.empty) {
      return false;
    }
    const assets = await this.firestore
      .collection('media_assets')
      .where('folderId', '==', id.value)
      .limit(1)
      .get();

    return assets.empty;
  }

  async getPath(id: MediaFolderId): Promise<MediaFolder[]> {
    const path: MediaFolder[] = [];
    let currentId: MediaFolderId | null = id;

    while (currentId) {
      const folder = await this.findById(currentId);
      if (!folder) {
        break;
      }
      path.unshift(folder);
      currentId = folder.parentId;
    }

    return path;
  }

  async findByUserId(userId: string): Promise<MediaFolder[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .orderBy('order', 'asc')
      .orderBy('name', 'asc')
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaFolder)
    );
  }

  async findByParentId(parentId: string): Promise<MediaFolder[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('parentId', '==', parentId)
      .orderBy('order', 'asc')
      .orderBy('name', 'asc')
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaFolder)
    );
  }

  async incrementAssetCount(id: MediaFolderId): Promise<void> {
    const folderRef = this.firestore.collection(this.collection).doc(id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(folderRef);
      if (!doc.exists) {
        throw new ValidationError(
          { requestId: '', businessId: id.value, platform: 'media', action: 'increment_asset_count' },
          `Folder not found: ${id.value}`
        );
      }
      const currentCount = doc.data()?.assetCount || 0;
      transaction.update(folderRef, {
        assetCount: currentCount + 1,
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });
  }

  async decrementAssetCount(id: MediaFolderId): Promise<void> {
    const folderRef = this.firestore.collection(this.collection).doc(id.value);
    await this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(folderRef);
      if (!doc.exists) {
        throw new ValidationError(
          { requestId: '', businessId: id.value, platform: 'media', action: 'decrement_asset_count' },
          `Folder not found: ${id.value}`
        );
      }
      const currentCount = doc.data()?.assetCount || 0;
      transaction.update(folderRef, {
        assetCount: Math.max(0, currentCount - 1),
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });
  }

  private mapToFirebase(folder: MediaFolder): FirebaseMediaFolder {
    return {
      userId: folder.userId,
      name: folder.name,
      parentId: folder.parentId?.value || null,
      color: folder.color,
      icon: folder.icon,
      assetCount: folder.assetCount,
      order: folder.order,
      createdAt: admin.firestore.Timestamp.fromDate(folder.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(folder.updatedAt),
    };
  }

  private mapFromFirebase(id: string, data: FirebaseMediaFolder): MediaFolder {
    return MediaFolder.reconstitute({
      id: { value: id },
      userId: data.userId,
      name: data.name,
      parentId: data.parentId ? { value: data.parentId } : null,
      color: data.color,
      icon: data.icon,
      assetCount: data.assetCount || 0,
      order:
        typeof data.order === 'string'
          ? data.order
          : typeof data.order === 'number'
            ? data.order.toString().padStart(10, '0')
            : 'a0',
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
    });
  }
}
