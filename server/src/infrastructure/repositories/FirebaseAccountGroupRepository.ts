
import admin from 'firebase-admin';

import { AccountGroup, AccountGroupId } from '../../domain/entities/AccountGroup';
import {
  IAccountGroupRepository,
  AccountGroupFilter,
  AccountGroupPaginationOptions,
  PaginatedAccountGroups,
} from '../../domain/ports/IAccountGroupRepository';

const COLLECTION_NAME = 'account_groups';

interface AccountGroupDocument {
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  accountIds: string[];
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class FirebaseAccountGroupRepository implements IAccountGroupRepository {
  private readonly collection: admin.firestore.CollectionReference;

  constructor(private readonly firestore: admin.firestore.Firestore) {
    this.collection = this.firestore.collection(COLLECTION_NAME);
  }

  async save(group: AccountGroup): Promise<void> {
    const doc = this.mapToFirebase(group);
    await this.collection.doc(group.id.value).set(doc);
  }

  async findById(id: AccountGroupId): Promise<AccountGroup | null> {
    const doc = await this.collection.doc(id.value).get();
    if (!doc.exists) {
      return null;
    }
    return this.mapFromFirebase(doc.id, doc.data() as AccountGroupDocument);
  }

  async update(group: AccountGroup): Promise<void> {
    const doc = this.mapToFirebase(group);
    await this.collection
      .doc(group.id.value)
      .update(doc as unknown as admin.firestore.UpdateData<admin.firestore.DocumentData>);
  }

  async delete(id: AccountGroupId): Promise<void> {
    await this.collection.doc(id.value).delete();
  }

  async addAccountAtomic(groupId: AccountGroupId, accountId: string): Promise<void> {
    await this.collection.doc(groupId.value).update({
      accountIds: admin.firestore.FieldValue.arrayUnion(accountId),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async removeAccountAtomic(groupId: AccountGroupId, accountId: string): Promise<void> {
    await this.collection.doc(groupId.value).update({
      accountIds: admin.firestore.FieldValue.arrayRemove(accountId),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async findByFilter(
    filter: AccountGroupFilter,
    options: AccountGroupPaginationOptions = { page: 1, limit: 20 }
  ): Promise<PaginatedAccountGroups> {
    let query: admin.firestore.Query = this.collection.where('userId', '==', filter.userId);
    if (filter.accountId) {
      query = query.where('accountIds', 'array-contains', filter.accountId);
    }
    const snapshot = await query.orderBy('createdAt', 'desc').get();

    let groups = snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as AccountGroupDocument)
    );
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      groups = groups.filter(
        (g) =>
          g.name.toLowerCase().includes(searchLower) ||
          (g.description && g.description.toLowerCase().includes(searchLower))
      );
    }

    const total = groups.length;
    const totalPages = Math.ceil(total / options.limit);
    const startIndex = (options.page - 1) * options.limit;
    const paginatedGroups = groups.slice(startIndex, startIndex + options.limit);

    return {
      groups: paginatedGroups,
      total,
      page: options.page,
      limit: options.limit,
      totalPages,
    };
  }

  async findByUserId(userId: string): Promise<AccountGroup[]> {
    const snapshot = await this.collection
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as AccountGroupDocument)
    );
  }

  async findByAccountId(userId: string, accountId: string): Promise<AccountGroup[]> {
    const snapshot = await this.collection
      .where('userId', '==', userId)
      .where('accountIds', 'array-contains', accountId)
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as AccountGroupDocument)
    );
  }

  async removeAccountFromAllGroups(userId: string, accountId: string): Promise<number> {
    const groups = await this.findByAccountId(userId, accountId);

    const batch = this.firestore.batch();
    let count = 0;

    for (const group of groups) {
      batch.update(this.collection.doc(group.id.value), {
        accountIds: admin.firestore.FieldValue.arrayRemove(accountId),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      count++;
    }

    if (count > 0) {
      await batch.commit();
    }

    return count;
  }

  private mapToFirebase(group: AccountGroup): AccountGroupDocument {
    return {
      userId: group.userId,
      name: group.name,
      description: group.description,
      color: group.color,
      accountIds: group.accountIds,
      createdAt: admin.firestore.Timestamp.fromDate(group.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(group.updatedAt),
    };
  }

  private mapFromFirebase(id: string, doc: AccountGroupDocument): AccountGroup {
    return AccountGroup.fromPersistence(id, {
      userId: doc.userId,
      name: doc.name,
      description: doc.description || null,
      color: doc.color || null,
      accountIds: doc.accountIds || [],
      createdAt: doc.createdAt?.toDate() || new Date(),
      updatedAt: doc.updatedAt?.toDate() || new Date(),
    });
  }
}
