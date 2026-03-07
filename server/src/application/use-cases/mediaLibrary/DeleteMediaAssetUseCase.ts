/**
 * DeleteMediaAssetUseCase
 *
 * Use Case for permanently deleting media assets
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { IMediaStoragePort } from '../../../domain/ports/IMediaStoragePort';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface DeleteMediaAssetRequest {
  assetId: string;
  userId: string;
}

export interface DeleteMediaAssetResponse {
  success: boolean;
  message: string;
}

export class DeleteMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly folderRepo: IMediaFolderRepository,
    private readonly storagePort: IMediaStoragePort,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteMediaAssetRequest, requestId: string): Promise<DeleteMediaAssetResponse> {
    const { assetId, userId } = request;

    const asset = await this.assetRepo.findById({ value: assetId });
    if (!asset) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Asset not found: ${assetId}`,
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'delete_media_asset',
          metadata: { assetId },
        },
        isRecoverable: false,
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to delete this asset',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'delete_media_asset',
          metadata: { assetId, assetUserId: asset.userId },
        },
        isRecoverable: false,
      });
    }

    // Delete from Cloudinary if exists
    if (asset.publicId) {
      try {
        await this.storagePort.delete(asset.publicId);
        this.logger.info('Deleted file from storage', {
          userId,
          metadata: { publicId: asset.publicId },
        });
      } catch (error) {
        this.logger.error('Failed to delete file from storage', {
          userId,
          metadata: { publicId: asset.publicId, error },
        });
      }
    }

    // Update folder count before deleting
    if (asset.folderId) {
      await this.folderRepo.decrementAssetCount({ value: asset.folderId });
    }

    // Delete from repository
    await this.assetRepo.delete({ value: assetId });

    this.logger.info('Media asset deleted', {
      userId,
      metadata: {
        assetId,
        action: 'DELETE_ASSET',
      },
    });

    return {
      success: true,
      message: 'Asset permanently deleted',
    };
  }
}
