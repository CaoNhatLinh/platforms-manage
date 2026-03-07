/**
 * ArchiveMediaAssetUseCase
 *
 * Use Case for archiving media assets (soft delete)
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface ArchiveMediaAssetRequest {
  assetId: string;
  userId: string;
}

export interface ArchiveMediaAssetResponse {
  success: boolean;
  message: string;
}

export class ArchiveMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: ArchiveMediaAssetRequest, requestId: string): Promise<ArchiveMediaAssetResponse> {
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
          action: 'archive_media_asset',
          metadata: { assetId },
        },
        isRecoverable: false,
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to archive this asset',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'archive_media_asset',
          metadata: { assetId, assetUserId: asset.userId },
        },
        isRecoverable: false,
      });
    }

    if (asset.isArchived) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'archive_media_asset',
          metadata: { assetId, isArchived: asset.isArchived },
        },
        'Asset is already archived'
      );
    }

    // Archive the asset
    const archived = asset.archive();
    await this.assetRepo.save(archived);

    this.logger.info('Media asset archived', {
      userId,
      metadata: { assetId },
    });

    return {
      success: true,
      message: 'Asset archived',
    };
  }
}
