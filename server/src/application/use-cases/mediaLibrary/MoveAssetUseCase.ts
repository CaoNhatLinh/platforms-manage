/**
 * MoveAssetUseCase
 *
 * Use Case for moving media assets between folders
 */

import { ROOT_FOLDER_ID } from '../../../constants/media.constants';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';

export interface MoveAssetRequest {
  assetId: string;
  userId: string;
  targetFolderId?: string; // Null to move to root
}

export interface MoveAssetResponse {
  success: boolean;
  data: {
    assetId: string;
    oldFolderId: string | null;
    newFolderId: string | null;
    movedAt: string;
  };
}

export class MoveAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: MoveAssetRequest): Promise<MoveAssetResponse> {
    const { assetId, userId, targetFolderId } = request;

    const asset = await this.assetRepo.findById({ value: assetId });
    if (!asset) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Asset not found: ${assetId}`,
        context: { requestId: '', businessId: assetId, platform: 'media', action: 'move_asset' },
        isRecoverable: false
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to move this asset',
        context: { requestId: '', businessId: assetId, platform: 'media', action: 'move_asset' },
        isRecoverable: false
      });
    }

    // If target folder is specified AND NOT ROOT, verify it exists and belongs to user
    if (targetFolderId && targetFolderId !== ROOT_FOLDER_ID) {
      const targetFolder = await this.folderRepo.findById({ value: targetFolderId });
      if (!targetFolder) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Target folder not found: ${targetFolderId}`,
          context: { requestId: '', businessId: targetFolderId, platform: 'media', action: 'move_asset' },
          isRecoverable: false
        });
      }

      if (targetFolder.userId !== userId) {
        throw new DomainError({
          code: ErrorCode.UNAUTHORIZED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: 'Unauthorized to move asset to this folder',
          context: { requestId: '', businessId: targetFolderId, platform: 'media', action: 'move_asset' },
          isRecoverable: false
        });
      }
    }

    const oldFolderId = asset.folderId;

    // Move the asset
    const finalTargetId = targetFolderId === ROOT_FOLDER_ID ? null : targetFolderId || null;
    const movedAsset = asset.moveToFolder(finalTargetId);
    await this.assetRepo.save(movedAsset);

    // Update asset counts for folders
    if (oldFolderId) {
      const oldFolder = await this.folderRepo.findById({ value: oldFolderId });
      if (oldFolder) {
        const updatedOldFolder = oldFolder.decrementAssetCount();
        await this.folderRepo.save(updatedOldFolder);
      }
    }

    if (targetFolderId && targetFolderId !== ROOT_FOLDER_ID) {
      const newFolder = await this.folderRepo.findById({ value: targetFolderId });
      if (newFolder) {
        const updatedNewFolder = newFolder.incrementAssetCount();
        await this.folderRepo.save(updatedNewFolder);
      }
    }

    this.logger.info('Media asset moved', {
      userId,
      metadata: {
        assetId,
        oldFolderId,
        newFolderId: targetFolderId || null,
      },
    });

    return {
      success: true,
      data: {
        assetId,
        oldFolderId,
        newFolderId: targetFolderId || null,
        movedAt: new Date().toISOString(),
      },
    };
  }
}
