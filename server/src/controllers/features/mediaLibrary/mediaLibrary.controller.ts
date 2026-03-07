
import { Response } from 'express';

import { ArchiveMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/ArchiveMediaAssetUseCase';
import { DeleteFolderUseCase } from '../../../application/use-cases/mediaLibrary/DeleteFolderUseCase';
import { ListFoldersUseCase } from '../../../application/use-cases/mediaLibrary/ListFoldersUseCase';
import { MoveAssetUseCase } from '../../../application/use-cases/mediaLibrary/MoveAssetUseCase';
import { MoveFolderUseCase } from '../../../application/use-cases/mediaLibrary/MoveFolderUseCase';
import { BatchMoveAssetsUseCase } from '../../../application/use-cases/mediaLibrary/BatchMoveAssetsUseCase';
import { CreateFolderUseCase } from '../../../application/use-cases/mediaLibrary/CreateFolderUseCase';
import { CreateMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/CreateMediaAssetUseCase';
import { CreateTagUseCase } from '../../../application/use-cases/mediaLibrary/CreateTagUseCase';
import { DeleteMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/DeleteMediaAssetUseCase';
import { GetMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/GetMediaAssetUseCase';
import { DeleteTagUseCase } from '../../../application/use-cases/mediaLibrary/DeleteTagUseCase';
import { GetFolderTreeUseCase } from '../../../application/use-cases/mediaLibrary/GetFolderTreeUseCase';
import { GetMediaTagsUseCase } from '../../../application/use-cases/mediaLibrary/GetMediaTagsUseCase';
import { ListMediaAssetsUseCase } from '../../../application/use-cases/mediaLibrary/ListMediaAssetsUseCase';
import { RestoreMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/RestoreMediaAssetUseCase';
import { SearchTagsUseCase } from '../../../application/use-cases/mediaLibrary/SearchTagsUseCase';
import { UpdateFolderUseCase } from '../../../application/use-cases/mediaLibrary/UpdateFolderUseCase';
import { UpdateMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/UpdateMediaAssetUseCase';
import { UpdateTagUseCase } from '../../../application/use-cases/mediaLibrary/UpdateTagUseCase';
import { RecordUsageMediaAssetUseCase } from '../../../application/use-cases/mediaLibrary/RecordUsageMediaAssetUseCase';
import { ROOT_FOLDER_ID } from '../../../constants/media.constants';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class MediaLibraryController extends BaseController {
  constructor(
    private readonly listMediaAssetsUseCase: ListMediaAssetsUseCase,
    private readonly getMediaAssetUseCase: GetMediaAssetUseCase,
    private readonly createMediaAssetUseCase: CreateMediaAssetUseCase,
    private readonly updateMediaAssetUseCase: UpdateMediaAssetUseCase,
    private readonly archiveMediaAssetUseCase: ArchiveMediaAssetUseCase,
    private readonly restoreMediaAssetUseCase: RestoreMediaAssetUseCase,
    private readonly deleteMediaAssetUseCase: DeleteMediaAssetUseCase,
    private readonly createFolderUseCase: CreateFolderUseCase,
    private readonly updateFolderUseCase: UpdateFolderUseCase,
    private readonly deleteFolderUseCase: DeleteFolderUseCase,
    private readonly listFoldersUseCase: ListFoldersUseCase,
    private readonly moveAssetUseCase: MoveAssetUseCase,
    private readonly moveFolderUseCase: MoveFolderUseCase,
    private readonly batchMoveAssetsUseCase: BatchMoveAssetsUseCase,
    private readonly getFolderTreeUseCase: GetFolderTreeUseCase,
    private readonly getMediaTagsUseCase: GetMediaTagsUseCase,
    private readonly createTagUseCase: CreateTagUseCase,
    private readonly deleteTagUseCase: DeleteTagUseCase,
    private readonly searchTagsUseCase: SearchTagsUseCase,
    private readonly updateTagUseCase: UpdateTagUseCase,
    private readonly recordUsageMediaAssetUseCase: RecordUsageMediaAssetUseCase
  ) {
    super();
  }
  public listAssets = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const {
        folderId,
        search,
        type,
        tagIds, // Changed from tags
        hashtags, // New field
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 20,
      } = req.query;
      const resolvedFolderId =
        folderId === 'root' || !folderId ? ROOT_FOLDER_ID : (folderId as string);

      const result = await this.listMediaAssetsUseCase.execute({
        userId,
        folderId: resolvedFolderId,
        search: search as string,
        type: type as 'image' | 'video',
        tagIds: tagIds as string, // Changed from tags
        hashtags: hashtags as string, // New field
        sortBy: sortBy as 'createdAt' | 'updatedAt' | 'fileName' | 'fileSize' | 'usageCount',
        sortDir: sortOrder as 'asc' | 'desc',
        page: Number(page),
        pageSize: Number(limit),
        includeArchived: req.query.includeArchived === 'true',
      });

      this.sendPaginated(res, result.items, {
        page: result.pagination.page,
        limit: result.pagination.pageSize,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
      });
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public getAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };
      const result = await this.getMediaAssetUseCase.execute({ assetId, userId });
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public createAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { url, folderId, name, tagIds } = req.body;
      const filePath = req.file?.path;

      if (!url && !filePath) {
        this.sendBadRequest(res, 'File or URL is required');
        return;
      }

      const result = await this.createMediaAssetUseCase.execute({
        userId,
        filePath,
        file: url
          ? {
            url,
            fileName: name || 'asset',
            fileSize: 0,
            mimeType: 'image/jpeg',
          }
          : {
            url: '', // Will be ignored in favor of filePath
            fileName: name || req.file?.originalname || 'asset',
            fileSize: req.file?.size || 0,
            mimeType: req.file?.mimetype || 'application/octet-stream',
          },
        tagIds: tagIds ? (typeof tagIds === 'string' ? tagIds.split(',') : tagIds) : [],
        folderId: folderId || ROOT_FOLDER_ID,
      });

      this.sendSuccess(res, result.data, 'Media asset created successfully', 201);
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public updateAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };
      const { caption, hashtags, tagIds } = req.body;
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      const result = await this.updateMediaAssetUseCase.execute(
        {
          assetId,
          userId,
          caption,
          hashtags,
          tagIds,
        },
        requestId
      );

      this.sendSuccess(res, result.data, 'Media asset updated successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public archiveAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.archiveMediaAssetUseCase.execute(
        {
          assetId,
          userId,
        },
        requestId
      );

      this.sendSuccess(res, null, 'Media asset archived successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public restoreAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };

      const result = await this.restoreMediaAssetUseCase.execute({
        assetId,
        userId,
      });

      this.sendSuccess(res, null, 'Media asset restored successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public deleteAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      const result = await this.deleteMediaAssetUseCase.execute(
        {
          assetId,
          userId,
        },
        requestId
      );

      this.sendSuccess(res, null, 'Media asset deleted successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public listFolders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { parentId, includeAssetCount } = req.query;

      const result = await this.listFoldersUseCase.execute({
        userId,
        parentId: parentId as string,
        includeAssetCount: includeAssetCount === 'true',
      });

      this.sendSuccess(res, result.data, 'Folders retrieved successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public getFolderTree = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const result = await this.getFolderTreeUseCase.execute({
        userId,
      });

      this.sendSuccess(res, result.data, 'Folder tree retrieved successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public getTags = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { page, pageSize } = req.query;

      const result = await this.getMediaTagsUseCase.execute({
        userId,
        page: page ? parseInt(page as string, 10) : undefined,
        pageSize: pageSize ? parseInt(pageSize as string, 10) : undefined,
      });
      if (result.pagination) {
        this.sendPaginated(res, result.data, result.pagination);
      } else {
        this.sendSuccess(res, result.data, 'Tags retrieved successfully');
      }
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public createTag = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { name, color } = req.body;
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      if (!name) {
        this.sendBadRequest(res, 'Tag name is required');
        return;
      }

      const result = await this.createTagUseCase.execute(
        {
          userId,
          name,
          color,
        },
        requestId
      );

      this.sendSuccess(res, result.data, 'Tag created successfully', 201);
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public deleteTag = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { tagId } = req.params as { tagId: string };

      const result = await this.deleteTagUseCase.execute({
        tagId,
        userId,
      });

      this.sendSuccess(res, result, 'Tag deleted successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public updateTag = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { tagId } = req.params as { tagId: string };
      const { name, color } = req.body;

      const result = await this.updateTagUseCase.execute(
        {
          tagId,
          userId,
          name,
          color,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result.data, 'Tag updated successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public searchTags = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { q, limit } = req.query;

      const result = await this.searchTagsUseCase.execute({
        userId,
        query: (q as string) || '',
        limit: limit ? parseInt(limit as string, 10) : 10,
      });

      this.sendSuccess(res, result.data, 'Tags found');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public createFolder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { name, parentId, color, icon } = req.body;

      if (!name) {
        this.sendBadRequest(res, 'Folder name is required');
        return;
      }

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.createFolderUseCase.execute(
        {
          userId,
          name,
          parentId,
          color,
          icon,
        },
        requestId
      );

      this.sendSuccess(res, result.data, 'Folder created successfully', 201);
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public updateFolder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { folderId } = req.params as { folderId: string };
      const { name, color, icon } = req.body;

      const result = await this.updateFolderUseCase.execute({
        folderId,
        userId,
        name,
        color,
        icon,
      });

      this.sendSuccess(res, result.data, 'Folder updated successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public deleteFolder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { folderId } = req.params as { folderId: string };
      const { forceDelete } = req.query;
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      const result = await this.deleteFolderUseCase.execute(
        {
          folderId,
          userId,
          forceDelete: forceDelete === 'true',
        },
        requestId
      );

      this.sendSuccess(res, result.data, 'Folder deleted successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public moveAsset = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params as { assetId: string };
      const { targetFolderId } = req.body;

      const result = await this.moveAssetUseCase.execute({
        assetId,
        userId,
        targetFolderId,
      });

      this.sendSuccess(res, result.data, 'Asset moved successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public batchMoveAssets = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetIds, folderId } = req.body;

      if (!assetIds || !Array.isArray(assetIds) || assetIds.length === 0) {
        this.sendBadRequest(res, 'assetIds array is required');
        return;
      }

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.batchMoveAssetsUseCase.execute(
        {
          assetIds,
          userId,
          targetFolderId: folderId,
        },
        requestId
      );

      this.sendSuccess(res, result.data, 'Assets moved successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public moveFolder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { folderId } = req.params as { folderId: string };
      const { targetParentId, referenceId, position, newOrder } = req.body;
      const normalizedTargetId = targetParentId === 'root' ? ROOT_FOLDER_ID : targetParentId;

      const result = await this.moveFolderUseCase.execute({
        folderId,
        userId,
        targetParentId: normalizedTargetId,
        referenceId, // Folder to insert before/after
        position, // 'before' or 'after'
        newOrder, // Legacy support
      });

      this.sendSuccess(res, result.data, 'Folder moved successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
  public recordUsage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { assetId } = req.params;
      const { postId, postType, platform } = req.body;

      if (!postId || !postType || !platform) {
        this.sendBadRequest(res, 'Missing required fields: postId, postType, platform');
        return;
      }

      const result = await this.recordUsageMediaAssetUseCase.execute({
        assetId: assetId as string,
        postId,
        postType,
        platform
      });

      this.sendSuccess(res, result, 'Usage recorded successfully');
    } catch (error) {
      this.sendError(res, error as Error);
    }
  };
}
