
import admin from 'firebase-admin';

import { ROOT_FOLDER_ID } from '../../constants/media.constants';
import {
  MediaAsset,
  MediaAssetId,
  MediaAssetType,
  MediaMetadata,
  MediaUsageRecord,
} from '../../domain/entities/MediaAsset';
import {
  IMediaAssetRepository,
  MediaAssetFilter,
  MediaAssetSort,
  PaginatedResult,
} from '../../domain/ports/IMediaAssetRepository';
import { CacheFactory, ICache, RedisCache } from '../cache';

interface FirebaseMediaAsset {
  userId: string;
  type: MediaAssetType;
  url: string;
  thumbnailUrl: string | null;
  metadata: MediaMetadata;
  publicId: string | null;
  caption: string | null;
  hashtags: string[];
  tagIds: string[];
  folderId: string | null;
  usageHistory: {
    postId: string;
    postType: string;
    platform: string;
    usedAt: admin.firestore.Timestamp;
    caption?: string;
  }[];
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  uploadedBy: string | null;
  isArchived: boolean;
}

export class FirebaseMediaAssetRepository implements IMediaAssetRepository {
  private readonly collection = 'media_assets';
  private readonly MAX_PAGE_BASED_LIMIT = 5000;
  private readonly MAX_CURSOR_BATCH_SIZE = 50;
  private readonly MAX_CURSOR_ITERATIONS = 10;
  private static readonly SORT_FIELD_MAP: Record<string, string | null> = {
    createdAt: 'createdAt',
    updatedAt: 'updatedAt',
    fileName: null,
    fileSize: null,
    usageCount: null,
  };
  private resolveFirestoreSortField(field: string): string | null {
    return FirebaseMediaAssetRepository.SORT_FIELD_MAP[field] ?? field;
  }
  private sortClientSide(items: MediaAsset[], sort: MediaAssetSort): MediaAsset[] {
    const dir = sort.direction === 'asc' ? 1 : -1;

    return [...items].sort((a, b) => {
      let valA: string | number | Date = 0;
      let valB: string | number | Date = 0;

      switch (sort.field) {
        case 'usageCount':
          valA = a.usageCount;
          valB = b.usageCount;
          break;
        case 'fileName':
          valA = a.metadata.fileName.toLowerCase();
          valB = b.metadata.fileName.toLowerCase();
          break;
        case 'fileSize':
          valA = a.metadata.fileSize;
          valB = b.metadata.fileSize;
          break;
        default:
          valA = (a as unknown as Record<string, string | number | Date>)[sort.field] ?? 0;
          valB = (b as unknown as Record<string, string | number | Date>)[sort.field] ?? 0;
      }

      if (valA < valB) return -1 * dir;
      if (valA > valB) return 1 * dir;
      return 0;
    });
  }

  constructor(
    private readonly firestore: admin.firestore.Firestore,
    private readonly cache: ICache = CacheFactory.create()
  ) {}

  async save(asset: MediaAsset): Promise<void> {
    try {
      const data = this.mapToFirebase(asset);
      await this.firestore.collection(this.collection).doc(asset.id.value).set(data);
      await this.invalidateUserCache(asset.userId);
    } catch (error) {
      throw error;
    }
  }

  async findById(id: MediaAssetId): Promise<MediaAsset | null> {
    const doc = await this.firestore.collection(this.collection).doc(id.value).get();

    if (!doc.exists) {
      return null;
    }
    return this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset);
  }

  async findByIds(ids: MediaAssetId[]): Promise<MediaAsset[]> {
    if (ids.length === 0) {
      return [];
    }
    const chunks: MediaAssetId[][] = [];
    for (let i = 0; i < ids.length; i += 30) {
      chunks.push(ids.slice(i, i + 30));
    }

    const results: MediaAsset[] = [];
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
        results.push(this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset));
      });
    }

    return results;
  }

  async findByUserId(userId: string): Promise<MediaAsset[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .where('isArchived', '==', false)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset)
    );
  }

  async findByFolderId(folderId: string): Promise<MediaAsset[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('folderId', '==', folderId)
      .where('isArchived', '==', false)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset)
    );
  }
  async findAll(
    filter: MediaAssetFilter,
    sort: MediaAssetSort = { field: 'createdAt', direction: 'desc' },
    page = 1,
    pageSize = 24,
    cursor?: string
  ): Promise<PaginatedResult<MediaAsset>> {
    const startTime = Date.now();
    try {
      if (!filter.userId) {
        throw new Error('userId is required in filter');
      }
      if (pageSize > this.MAX_CURSOR_BATCH_SIZE) {
        pageSize = this.MAX_CURSOR_BATCH_SIZE;
      }
      const result = cursor
        ? await this.findAllWithCursor(filter, sort, pageSize, cursor)
        : await this.findAllWithPage(filter, sort, page, pageSize);
      const duration = Date.now() - startTime;
      if (duration > 5000) {
      }

      return result;

    } catch (error) {
      throw error;
    }
  }
  private hasClientSideFilters(
    filter: MediaAssetFilter,
    clientSideFilters: { tagIds?: string[]; hashtags?: string[] }
  ): boolean {
    return !!(
      filter.search?.trim() ||
      clientSideFilters.tagIds?.length ||
      clientSideFilters.hashtags?.length
    );
  }
  private needsClientSideSort(sort: MediaAssetSort): boolean {
    return this.resolveFirestoreSortField(sort.field) === null;
  }
  private applyClientSideFilters(
    items: MediaAsset[],
    filter: MediaAssetFilter,
    clientSideFilters: { tagIds?: string[]; hashtags?: string[] }
  ): MediaAsset[] {
    let result = items;

    if (clientSideFilters.tagIds) {
      result = result.filter(item =>
        clientSideFilters.tagIds!.some(tagId => item.tagIds.includes(tagId))
      );
    }

    if (clientSideFilters.hashtags) {
      result = result.filter(item =>
        clientSideFilters.hashtags!.some(hashtag => item.hashtags.includes(hashtag))
      );
    }

    if (filter.search) {
      const searchTerm = filter.search.toLowerCase().trim();
      if (searchTerm.length > 0) {
        result = result.filter((item) => {
          const filenameMatch = item.metadata.fileName.toLowerCase().includes(searchTerm);
          const captionMatch = item.caption ? item.caption.toLowerCase().includes(searchTerm) : false;
          const hashtagMatch = item.hashtags.some(hashtag =>
            hashtag.toLowerCase().includes(searchTerm) ||
            hashtag.toLowerCase().replace('#', '').includes(searchTerm)
          );
          return filenameMatch || captionMatch || hashtagMatch;
        });
      }
    }

    return result;
  }

  private async findAllWithCursor(
    filter: MediaAssetFilter,
    sort: MediaAssetSort,
    pageSize: number,
    cursor: string
  ): Promise<PaginatedResult<MediaAsset>> {
    try {
      let baseQuery: admin.firestore.Query = this.firestore.collection(this.collection);
      const clientSideFilters: {
        tagIds?: string[];
        hashtags?: string[];
      } = {};
      baseQuery = baseQuery.where('userId', '==', filter.userId);

      if (filter.isArchived !== undefined) {
        baseQuery = baseQuery.where('isArchived', '==', filter.isArchived);
      } else {
        baseQuery = baseQuery.where('isArchived', '==', false);
      }
      if (filter.folderId !== undefined && filter.isArchived !== true) {
        if (filter.folderId === ROOT_FOLDER_ID) {
          baseQuery = baseQuery.where('folderId', '==', null);
        } else {
          baseQuery = baseQuery.where('folderId', '==', filter.folderId);
        }
      }

      if (filter.type) {
        if (Array.isArray(filter.type)) {
          baseQuery = baseQuery.where('type', 'in', filter.type);
        } else {
          baseQuery = baseQuery.where('type', '==', filter.type);
        }
      }
      const hasTagIds = filter.tagIds && filter.tagIds.length > 0;
      const hasHashtags = filter.hashtags && filter.hashtags.length > 0;

      if (hasTagIds && hasHashtags) {
        if (filter.tagIds!.length <= filter.hashtags!.length) {
          baseQuery = baseQuery.where('tagIds', 'array-contains-any', filter.tagIds);
          clientSideFilters.hashtags = filter.hashtags;
        } else {
          baseQuery = baseQuery.where('hashtags', 'array-contains-any', filter.hashtags);
          clientSideFilters.tagIds = filter.tagIds;
        }
      } else if (hasTagIds) {
        baseQuery = baseQuery.where('tagIds', 'array-contains-any', filter.tagIds);
      } else if (hasHashtags) {
        baseQuery = baseQuery.where('hashtags', 'array-contains-any', filter.hashtags);
      }
      const clientSideSort = this.needsClientSideSort(sort);
      const firestoreSortField = this.resolveFirestoreSortField(sort.field);

      if (!clientSideSort && firestoreSortField) {
        baseQuery = baseQuery.orderBy(firestoreSortField, sort.direction);
      } else {
        baseQuery = baseQuery.orderBy('createdAt', 'desc');
      }
      if (cursor) {
        try {
          const cursorDoc = await this.firestore.collection(this.collection).doc(cursor).get();
          if (cursorDoc.exists) {
            baseQuery = baseQuery.startAfter(cursorDoc);
          } else {
          }
        } catch (error) {
        }
      }

      const needsClientFilter = this.hasClientSideFilters(filter, clientSideFilters);

      if (!needsClientFilter && !clientSideSort) {
        const snapshot = await baseQuery.limit(pageSize + 1).get();
        let items = snapshot.docs.map((doc) =>
          this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset)
        );

        const hasMore = items.length > pageSize;
        if (hasMore) items = items.slice(0, pageSize);

        const nextCursor = hasMore && items.length > 0 ? items[items.length - 1].id.value : undefined;

        return {
          items,
          total: -1,
          page: -1,
          pageSize,
          totalPages: -1,
          hasMore,
          nextCursor,
        };
      }
      const collected: MediaAsset[] = [];
      let lastDoc: admin.firestore.QueryDocumentSnapshot | null = null;
      let exhausted = false;
      const batchSize = Math.max(pageSize * 3, this.MAX_CURSOR_BATCH_SIZE);

      for (let iteration = 0; iteration < this.MAX_CURSOR_ITERATIONS; iteration++) {
        let batchQuery = baseQuery.limit(batchSize);
        if (lastDoc) {
          batchQuery = baseQuery.startAfter(lastDoc).limit(batchSize);
        }

        const snapshot = await batchQuery.get();
        if (snapshot.empty) {
          exhausted = true;
          break;
        }

        lastDoc = snapshot.docs[snapshot.docs.length - 1];

        const batchItems = snapshot.docs.map((doc) =>
          this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset)
        );

        const filtered = this.applyClientSideFilters(batchItems, filter, clientSideFilters);
        collected.push(...filtered);
        if (collected.length > pageSize || snapshot.docs.length < batchSize) {
          exhausted = snapshot.docs.length < batchSize;
          break;
        }
      }
      const sorted = clientSideSort ? this.sortClientSide(collected, sort) : collected;

      const hasMore = !exhausted || sorted.length > pageSize;
      const items = sorted.slice(0, pageSize);
      const nextCursor = hasMore && items.length > 0 ? items[items.length - 1].id.value : undefined;

      return {
        items,
        total: -1,
        page: -1,
        pageSize,
        totalPages: -1,
        hasMore,
        nextCursor,
      };
    } catch (error) {
      throw error;
    }
  }

  private async findAllWithPage(
    filter: MediaAssetFilter,
    sort: MediaAssetSort,
    page: number,
    pageSize: number
  ): Promise<PaginatedResult<MediaAsset>> {
    try {
      let query: admin.firestore.Query = this.firestore.collection(this.collection);
      const clientSideFilters: {
        tagIds?: string[];
        hashtags?: string[];
      } = {};
      query = query.where('userId', '==', filter.userId);

      if (filter.isArchived !== undefined) {
        query = query.where('isArchived', '==', filter.isArchived);
      } else {
        query = query.where('isArchived', '==', false);
      }
      if (filter.folderId !== undefined && filter.isArchived !== true) {
        if (filter.folderId === ROOT_FOLDER_ID) {
          query = query.where('folderId', '==', null);
        } else {
          query = query.where('folderId', '==', filter.folderId);
        }
      }

      if (filter.type) {
        if (Array.isArray(filter.type)) {
          query = query.where('type', 'in', filter.type);
        } else {
          query = query.where('type', '==', filter.type);
        }
      }
      const hasTagIds = filter.tagIds && filter.tagIds.length > 0;
      const hasHashtags = filter.hashtags && filter.hashtags.length > 0;

      if (hasTagIds && hasHashtags) {
        if (filter.tagIds!.length <= filter.hashtags!.length) {
          query = query.where('tagIds', 'array-contains-any', filter.tagIds);
          clientSideFilters.hashtags = filter.hashtags;
        } else {
          query = query.where('hashtags', 'array-contains-any', filter.hashtags);
          clientSideFilters.tagIds = filter.tagIds;
        }
      } else if (hasTagIds) {
        query = query.where('tagIds', 'array-contains-any', filter.tagIds);
      } else if (hasHashtags) {
        query = query.where('hashtags', 'array-contains-any', filter.hashtags);
      }
      const clientSideSort = this.needsClientSideSort(sort);
      const firestoreSortField = this.resolveFirestoreSortField(sort.field);

      if (!clientSideSort && firestoreSortField) {
        query = query.orderBy(firestoreSortField, sort.direction);
      } else {
        query = query.orderBy('createdAt', 'desc');
      }

      const needsClientFilter = this.hasClientSideFilters(filter, clientSideFilters);
      const requestedLimit = (needsClientFilter || clientSideSort)
        ? this.MAX_PAGE_BASED_LIMIT
        : Math.min((page * pageSize) + pageSize, this.MAX_PAGE_BASED_LIMIT);

      query = query.limit(requestedLimit);

      const snapshot = await query.get();
      let allItems = snapshot.docs.map((doc) =>
        this.mapFromFirebase(doc.id, doc.data() as FirebaseMediaAsset)
      );
      if (allItems.length >= this.MAX_PAGE_BASED_LIMIT) {
      }
      allItems = this.applyClientSideFilters(allItems, filter, clientSideFilters);
      if (clientSideSort) {
        allItems = this.sortClientSide(allItems, sort);
      }
      const total = allItems.length;
      const totalPages = Math.ceil(total / pageSize);
      const startIndex = (page - 1) * pageSize;
      const endIndex = startIndex + pageSize;
      const paginatedItems = allItems.slice(startIndex, endIndex);
      const nextCursor = paginatedItems.length > 0 ? paginatedItems[paginatedItems.length - 1].id.value : undefined;
      const prevCursor = page > 1 && paginatedItems.length > 0 ? paginatedItems[0].id.value : undefined;

      return {
        items: paginatedItems,
        total,
        page,
        pageSize,
        totalPages,
        hasMore: page < totalPages,
        nextCursor,
        prevCursor,
      };
    } catch (error) {
      throw error;
    }
  }

  async count(filter: MediaAssetFilter): Promise<number> {
    const cacheKey = `count:${filter.userId}:${JSON.stringify(filter)}`;

    try {
      const cached = await this.cache.get(cacheKey);
      if (cached !== null) {
        return cached;
      }

      let query: admin.firestore.Query = this.firestore.collection(this.collection);

      query = query.where('userId', '==', filter.userId);

      if (filter.isArchived !== undefined) {
        query = query.where('isArchived', '==', filter.isArchived);
      }

      if (filter.folderId !== undefined) {
        query = query.where('folderId', '==', filter.folderId);
      }

      const snapshot = await query.count().get();
      const count = snapshot.data().count;
      await this.cache.set(cacheKey, count, 300);

      return count;
    } catch (error) {
      throw error;
    }
  }

  async delete(id: MediaAssetId): Promise<void> {
    try {
      const doc = await this.firestore.collection(this.collection).doc(id.value).get();
      const userId = doc.exists ? doc.data()?.userId : null;

      await this.firestore.collection(this.collection).doc(id.value).delete();
      if (userId) {
        await this.invalidateUserCache(userId);
      }
    } catch (error) {
      throw error;
    }
  }

  async recordUsage(id: MediaAssetId, usage: MediaUsageRecord): Promise<void> {
    await this.firestore
      .collection(this.collection)
      .doc(id.value)
      .update({
        usageHistory: admin.firestore.FieldValue.arrayUnion({
          postId: usage.postId,
          postType: usage.postType,
          platform: usage.platform,
          usedAt: admin.firestore.Timestamp.fromDate(usage.usedAt),
          caption: usage.caption,
        }),
        updatedAt: admin.firestore.Timestamp.now(),
      });
  }

  async getAllTags(userId: string): Promise<string[]> {
    const snapshot = await this.firestore
      .collection(this.collection)
      .where('userId', '==', userId)
      .where('isArchived', '==', false)
      .select('tagIds')
      .get();

    const tagSet = new Set<string>();
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.tagIds && Array.isArray(data.tagIds)) {
        data.tagIds.forEach((tag: string) => tagSet.add(tag));
      }
    });

    return Array.from(tagSet).sort();
  }

  async batchMoveToFolder(ids: MediaAssetId[], folderId: string | null): Promise<void> {
    const batch = this.firestore.batch();

    ids.forEach((id) => {
      const ref = this.firestore.collection(this.collection).doc(id.value);
      batch.update(ref, {
        folderId,
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });

    await batch.commit();
  }

  async batchAddTags(ids: MediaAssetId[], tags: string[]): Promise<void> {
    const batch = this.firestore.batch();

    ids.forEach((id) => {
      const ref = this.firestore.collection(this.collection).doc(id.value);
      batch.update(ref, {
        tags: admin.firestore.FieldValue.arrayUnion(...tags),
        updatedAt: admin.firestore.Timestamp.now(),
      });
    });

    await batch.commit();
  }

  async batchArchive(ids: MediaAssetId[]): Promise<void> {
    try {
      const batch = this.firestore.batch();
      const userIds = new Set<string>();
      for (const id of ids) {
        const doc = await this.firestore.collection(this.collection).doc(id.value).get();
        if (doc.exists && doc.data()?.userId) {
          userIds.add(doc.data()!.userId);
        }

        const ref = this.firestore.collection(this.collection).doc(id.value);
        batch.update(ref, {
          isArchived: true,
          updatedAt: admin.firestore.Timestamp.now(),
        });
      }

      await batch.commit();
      for (const userId of userIds) {
        await this.invalidateUserCache(userId);
      }
    } catch (error) {
      throw error;
    }
  }

  async batchDelete(ids: MediaAssetId[]): Promise<void> {
    const batch = this.firestore.batch();

    ids.forEach((id) => {
      const ref = this.firestore.collection(this.collection).doc(id.value);
      batch.delete(ref);
    });

    await batch.commit();
  }

  private async invalidateUserCache(userId: string): Promise<void> {
    try {
      const cacheKeys = [
        `count:${userId}:*`, 
        `assets:${userId}:*`,
      ];

      if (this.cache instanceof RedisCache) {
        for (const pattern of cacheKeys) {
          await (this.cache as RedisCache).deleteByPattern(pattern);
        }
      } else {
      }
    } catch (error) {
    }
  }

  private mapToFirebase(asset: MediaAsset): FirebaseMediaAsset {
    return {
      userId: asset.userId,
      type: asset.type,
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl,
      metadata: asset.metadata,
      publicId: asset.publicId,
      caption: asset.caption,
      hashtags: asset.hashtags,
      tagIds: asset.tagIds,
      folderId: asset.folderId,
      usageHistory: asset.usageHistory.map((u) => ({
        postId: u.postId,
        postType: u.postType,
        platform: u.platform,
        usedAt: admin.firestore.Timestamp.fromDate(u.usedAt),
        caption: u.caption,
      })),
      createdAt: admin.firestore.Timestamp.fromDate(asset.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(asset.updatedAt),
      uploadedBy: asset.uploadedBy,
      isArchived: asset.isArchived,
    };
  }

  private mapFromFirebase(id: string, data: FirebaseMediaAsset): MediaAsset {
    return MediaAsset.reconstitute({
      id: { value: id },
      userId: data.userId,
      type: data.type,
      url: data.url,
      thumbnailUrl: data.thumbnailUrl,
      metadata: data.metadata,
      publicId: data.publicId || null,
      caption: data.caption,
      hashtags: data.hashtags || [],
      tagIds: data.tagIds || [],
      folderId: data.folderId,
      usageHistory: (data.usageHistory || []).map((u) => ({
        postId: u.postId,
        postType: u.postType as 'post' | 'reel' | 'story',
        platform: u.platform,
        usedAt: u.usedAt.toDate(),
        caption: u.caption,
      })),
      createdAt: data.createdAt.toDate(),
      updatedAt: data.updatedAt.toDate(),
      uploadedBy: data.uploadedBy,
      isArchived: data.isArchived || false,
    });
  }
}
