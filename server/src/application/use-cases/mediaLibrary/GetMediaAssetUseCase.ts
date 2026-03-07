/**
 * GetMediaAssetUseCase
 *
 * Use Case for fetching a single media asset with full details
 * (including caption, hashtags, and tag details)
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';

export interface TagDTO {
  id: string;
  name: string;
  color: string | null;
}

export interface GetMediaAssetRequest {
  assetId: string;
  userId: string;
}

export interface MediaAssetDetailDTO {
  id: string;
  type: string;
  url: string;
  thumbnailUrl: string | null;
  fileName: string;
  fileSize: string;
  mimeType: string;
  dimensions: string | null;
  duration: string | null;
  aspectRatio: string | null;
  tags: TagDTO[];
  folderId: string | null;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
  uploadedBy: string | null;
  isArchived: boolean;
}

export class GetMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetMediaAssetRequest): Promise<MediaAssetDetailDTO> {
    const { assetId, userId } = request;

    const asset = await this.assetRepo.findById({ value: assetId });
    if (!asset) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Asset not found: ${assetId}`,
        context: {
          requestId: `get_${assetId}`,
          businessId: userId,
          platform: 'system',
          action: 'get_media_asset',
          metadata: { assetId },
        },
        isRecoverable: false,
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to view this asset',
        context: {
          requestId: `get_${assetId}`,
          businessId: userId,
          platform: 'system',
          action: 'get_media_asset',
          metadata: { assetId },
        },
        isRecoverable: false,
      });
    }

    // Batch-fetch tag details
    const tags: TagDTO[] = [];
    if (asset.tagIds.length > 0 && this.tagRepo) {
      try {
        const tagEntities = await this.tagRepo.findByIds(
          asset.tagIds.map((id) => ({ value: id }))
        );
        for (const tag of tagEntities) {
          tags.push({
            id: tag.id.value,
            name: tag.name,
            color: tag.color,
          });
        }
      } catch (err) {
        this.logger.warn('Failed to fetch tag details', {
          metadata: { assetId, error: String(err) },
        });
      }
    }

    return {
      id: asset.id.value,
      type: asset.type,
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl,
      fileName: asset.metadata.fileName,
      fileSize: asset.fileSizeFormatted,
      mimeType: asset.metadata.mimeType,
      dimensions: asset.metadata.dimensions
        ? `${asset.metadata.dimensions.width}x${asset.metadata.dimensions.height}`
        : null,
      duration: asset.durationFormatted,
      aspectRatio: asset.metadata.aspectRatio || null,
      tags,
      folderId: asset.folderId,
      usageCount: asset.usageCount,
      createdAt: asset.createdAt.toISOString(),
      updatedAt: asset.updatedAt.toISOString(),
      uploadedBy: asset.uploadedBy,
      isArchived: asset.isArchived,
    };
  }
}
