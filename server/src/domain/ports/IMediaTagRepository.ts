import { MediaTag, MediaTagId } from '../entities/MediaTag';

interface IMediaTagRepository {
  save(tag: MediaTag): Promise<void>;
  findById(id: MediaTagId): Promise<MediaTag | null>;
  findByName(userId: string, name: string): Promise<MediaTag | null>;
  findAllByUser(userId: string): Promise<MediaTag[]>;
  delete(id: MediaTagId): Promise<void>;
  incrementUsageCount(id: MediaTagId): Promise<void>;
  decrementUsageCount(id: MediaTagId): Promise<void>;
  batchIncrementUsage(ids: MediaTagId[]): Promise<void>;
  batchDecrementUsage(ids: MediaTagId[]): Promise<void>;
  findByIds(ids: MediaTagId[]): Promise<MediaTag[]>;
  searchByName(userId: string, query: string, limit?: number): Promise<MediaTag[]>;
}

export { IMediaTagRepository };
