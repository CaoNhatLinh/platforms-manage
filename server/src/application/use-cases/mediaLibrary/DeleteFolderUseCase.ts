/**
 * DeleteFolderUseCase
 *
 * Use Case for deleting media folders
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface DeleteFolderRequest {
  folderId: string;
  userId: string;
  forceDelete?: boolean; // If true, delete folder and all contents permanently
}

export interface DeleteFolderResponse {
  success: boolean;
  data: {
    deletedFolderId: string;
    deletedAssetIds: string[];
    archivedAssetIds: string[];
  };
}

export class DeleteFolderUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly assetRepo: IMediaAssetRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteFolderRequest, requestId: string): Promise<DeleteFolderResponse> {
    const { folderId, userId, forceDelete = false } = request;

    const folder = await this.folderRepo.findById({ value: folderId });
    if (!folder) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Folder not found: ${folderId}`,
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'delete_folder',
          metadata: { folderId },
        },
        isRecoverable: false,
      });
    }

    if (folder.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to delete this folder',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'delete_folder',
          metadata: { folderId, folderUserId: folder.userId },
        },
        isRecoverable: false,
      });
    }

    // Check if folder has subfolders
    const subfolders = await this.folderRepo.findByParentId(folderId);
    if (subfolders.length > 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'delete_folder',
          metadata: { folderId, subfolderCount: subfolders.length },
        },
        'Cannot delete folder with subfolders. Please delete subfolders first.'
      );
    }

    // Get all assets in this folder
    const assets = await this.assetRepo.findByFolderId(folderId);
    const deletedAssetIds: string[] = [];
    const archivedAssetIds: string[] = [];

    if (forceDelete) {
      // Permanently delete all assets in the folder
      for (const asset of assets) {
        await this.assetRepo.delete(asset.id);
        deletedAssetIds.push(asset.id.value);
      }
    } else {
      // Archive all assets in the folder
      for (const asset of assets) {
        const archived = asset.archive();
        await this.assetRepo.save(archived);
        archivedAssetIds.push(asset.id.value);
      }
    }

    // Delete the folder
    await this.folderRepo.delete(folder.id);

    this.logger.info('Media folder deleted', {
      userId,
      metadata: {
        folderId,
        forceDelete,
        deletedAssetCount: deletedAssetIds.length,
        archivedAssetCount: archivedAssetIds.length,
      },
    });

    return {
      success: true,
      data: {
        deletedFolderId: folderId,
        deletedAssetIds,
        archivedAssetIds,
      },
    };
  }
}
