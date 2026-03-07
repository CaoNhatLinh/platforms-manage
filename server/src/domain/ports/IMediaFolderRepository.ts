import { MediaFolder, MediaFolderId } from '../entities/MediaFolder';

interface IMediaFolderRepository {
  save(folder: MediaFolder): Promise<void>;
  findById(id: MediaFolderId): Promise<MediaFolder | null>;
  findAllByUser(userId: string): Promise<MediaFolder[]>;
  findByUserId(userId: string): Promise<MediaFolder[]>;
  findChildren(parentId: MediaFolderId): Promise<MediaFolder[]>;
  findByParentId(parentId: string): Promise<MediaFolder[]>;
  findRootFolders(userId: string): Promise<MediaFolder[]>;
  delete(id: MediaFolderId): Promise<void>;
  updateAssetCount(id: MediaFolderId, count: number): Promise<void>;
  incrementAssetCount(id: MediaFolderId): Promise<void>;
  decrementAssetCount(id: MediaFolderId): Promise<void>;
  isEmpty(id: MediaFolderId): Promise<boolean>;
  getPath(id: MediaFolderId): Promise<MediaFolder[]>;
}

export { IMediaFolderRepository };
