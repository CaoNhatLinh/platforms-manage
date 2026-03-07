/**
 * BatchMoveAssetsUseCase
 *
 * Use Case for batch moving media assets between folders
 */

import { ROOT_FOLDER_ID } from '../../../constants/media.constants';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface BatchMoveAssetsRequest {
  assetIds: string[];
  userId: string;
  targetFolderId?: string; // Null to move to root
}

export interface BatchMoveAssetsResponse {
  success: boolean;
  data: {
    movedCount: number;
    failedCount: number;
    movedAssets: {
      assetId: string;
      oldFolderId: string | null;
      newFolderId: string | null;
    }[];
    failedAssets?: {
      assetId: string;
      error: string;
    }[];
  };
}

export class BatchMoveAssetsUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: BatchMoveAssetsRequest, requestId: string): Promise<BatchMoveAssetsResponse> {
    const { assetIds, userId, targetFolderId } = request;

    if (!assetIds || assetIds.length === 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'batch_move_assets',
          metadata: { assetIds },
        },
        'No asset IDs provided'
      );
    }

    // If target folder is specified AND NOT ROOT, verify it exists and belongs to user
    if (targetFolderId && targetFolderId !== ROOT_FOLDER_ID) {
      const targetFolder = await this.folderRepo.findById({ value: targetFolderId });
      if (!targetFolder) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Target folder not found: ${targetFolderId}`,
          context: {
            requestId,
            businessId: userId,
            platform: 'system',
            action: 'batch_move_assets',
            metadata: { targetFolderId },
          },
          isRecoverable: false,
        });
      }
      if (targetFolder.userId !== userId) {
        throw new DomainError({
          code: ErrorCode.UNAUTHORIZED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: 'Unauthorized to move to this folder',
          context: {
            requestId,
            businessId: userId,
            platform: 'system',
            action: 'batch_move_assets',
            metadata: { targetFolderId, targetFolderUserId: targetFolder.userId },
          },
          isRecoverable: false,
        });
      }
    }

    // Verify all assets exist and belong to user
    const assetIdsValues = assetIds.map((id) => ({ value: id }));
    const assets = await this.assetRepo.findByIds(assetIdsValues);

    const userAssets = assets.filter((asset) => asset.userId === userId);
    if (userAssets.length !== assetIds.length) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Some assets not found or unauthorized',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'batch_move_assets',
          metadata: { assetIds, foundCount: userAssets.length, requestedCount: assetIds.length },
        },
        isRecoverable: false,
      });
    }

    // Get current folder IDs for response
    const movedAssets = userAssets.map((asset) => ({
      assetId: asset.id.value,
      oldFolderId: asset.folderId,
      newFolderId: targetFolderId || null,
    }));

    // Perform batch move
    const finalTargetId = targetFolderId === ROOT_FOLDER_ID ? null : targetFolderId || null;
    await this.assetRepo.batchMoveToFolder(assetIdsValues, finalTargetId);

    this.logger.info('Batch moved assets', {
      userId,
      metadata: {
        count: assetIds.length,
        targetFolderId: finalTargetId || 'root',
      },
    });

    return {
      success: true,
      data: {
        movedCount: assetIds.length,
        failedCount: 0,
        movedAssets,
      },
    };
  }
}
