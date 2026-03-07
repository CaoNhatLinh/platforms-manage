/**
 * RestoreMediaAssetUseCase
 *
 * Use Case for restoring archived media assets
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';

export interface RestoreMediaAssetRequest {
  assetId: string;
  userId: string;
}

export interface RestoreMediaAssetResponse {
  success: boolean;
  message: string;
}

export class RestoreMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: RestoreMediaAssetRequest): Promise<RestoreMediaAssetResponse> {
    const { assetId, userId } = request;

    const asset = await this.assetRepo.findById({ value: assetId });
    if (!asset) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Asset not found: ${assetId}`,
        context: { requestId: '', businessId: assetId, platform: 'media', action: 'restore_asset' },
        isRecoverable: false
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to restore this asset',
        context: { requestId: '', businessId: assetId, platform: 'media', action: 'restore_asset' },
        isRecoverable: false
      });
    }

    if (!asset.isArchived) {
      throw new ValidationError(
        { requestId: '', businessId: assetId, platform: 'media', action: 'restore_asset' },
        'Asset is not archived'
      );
    }

    // Restore the asset
    // Check if the old folder still exists
    let restored = asset.restore();

    if (restored.folderId) {
      const folder = await this.folderRepo.findById({ value: restored.folderId });
      // If folder deleted or doesn't exist, remove folderId (move to root)
      if (!folder) {
        restored = restored.moveToFolder(null); // Move to root
      }
    }

    await this.assetRepo.save(restored);

    this.logger.info('Media asset restored', {
      userId,
      metadata: { assetId, originalFolderId: asset.folderId, restoredFolderId: restored.folderId },
    });

    return {
      success: true,
      message:
        restored.folderId === asset.folderId
          ? 'Asset restored to original folder'
          : 'Asset restored to root (original folder deleted)',
    };
  }
}
