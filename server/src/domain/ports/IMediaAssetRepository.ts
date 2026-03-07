import { MediaAsset, MediaAssetId, MediaAssetType, MediaUsageRecord } from '../entities/MediaAsset';

interface MediaAssetFilter {
  userId: string;
  folderId?: string;
  type?: MediaAssetType | MediaAssetType[];
  tagIds?: string[];
  hashtags?: string[];
  search?: string;
  isArchived?: boolean;
}

interface MediaAssetSort {
  field: 'createdAt' | 'updatedAt' | 'fileName' | 'fileSize' | 'usageCount';
  direction: 'asc' | 'desc';
}

interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  nextCursor?: string;
  prevCursor?: string;
}

interface IMediaAssetRepository {
  save(asset: MediaAsset): Promise<void>;
  findById(id: MediaAssetId): Promise<MediaAsset | null>;
  findByIds(ids: MediaAssetId[]): Promise<MediaAsset[]>;
  findByUserId(userId: string): Promise<MediaAsset[]>;
  findByFolderId(folderId: string): Promise<MediaAsset[]>;
  findAll(
    filter: MediaAssetFilter,
    sort?: MediaAssetSort,
    page?: number,
    pageSize?: number,
    cursor?: string
  ): Promise<PaginatedResult<MediaAsset>>;
  count(filter: MediaAssetFilter): Promise<number>;
  delete(id: MediaAssetId): Promise<void>;
  recordUsage(id: MediaAssetId, usage: MediaUsageRecord): Promise<void>;
  getAllTags(userId: string): Promise<string[]>;
  batchMoveToFolder(ids: MediaAssetId[], folderId: string | null): Promise<void>;
  batchAddTags(ids: MediaAssetId[], tags: string[]): Promise<void>;
  batchArchive(ids: MediaAssetId[]): Promise<void>;
  batchDelete(ids: MediaAssetId[]): Promise<void>;
}

export {
  IMediaAssetRepository,
  MediaAssetFilter,
  MediaAssetSort,
  PaginatedResult
};
