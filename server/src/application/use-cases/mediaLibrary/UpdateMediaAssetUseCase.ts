/**
 * UpdateMediaAssetUseCase
 *
 * Use Case for updating media asset metadata
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';
import { BusinessValidationService } from '../../../domain/services/BusinessValidationService';

export interface TagDTO {
  id: string;
  name: string;
  color: string | null;
}

export interface UpdateMediaAssetRequest {
  assetId: string;
  userId: string;
  caption?: string;
  hashtags?: string[];
  tagIds?: string[]; // Changed from tags to tagIds
}

export interface UpdateMediaAssetResponse {
  success: boolean;
  data: {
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
    caption: string | null;
    hashtags: string[];
    tags: TagDTO[]; // Changed from tagIds to tags
    folderId: string | null;
    usageCount: number;
    createdAt: string;
    updatedAt: string;
    uploadedBy: string | null;
    isArchived: boolean;
  };
}

export class UpdateMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger,
    private readonly businessValidation: BusinessValidationService
  ) {}

  async execute(request: UpdateMediaAssetRequest, requestId: string): Promise<UpdateMediaAssetResponse> {
    const { assetId, userId, caption, hashtags, tagIds } = request;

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
          action: 'update_media_asset',
          metadata: { assetId },
        },
        isRecoverable: false,
      });
    }

    if (asset.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to update this asset',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'update_media_asset',
          metadata: { assetId, assetUserId: asset.userId },
        },
        isRecoverable: false,
      });
    }

    // Update asset content (caption, hashtags)
    let updated = asset;

    if (caption !== undefined || hashtags !== undefined) {
      updated = updated.updateContent(
        caption !== undefined ? caption : updated.caption,
        hashtags !== undefined ? hashtags : updated.hashtags
      );
    }

    // Update organization (tags)
    if (tagIds !== undefined) {
      updated = updated.updateOrganization(tagIds, updated.folderId);

      // Validate tags limit
      const validation = this.businessValidation.validateMediaAssetTags(userId, assetId, tagIds);
      if (validation.errors.length > 0) {
        throw validation.errors[0]; // Throw first error
      }
      // Log warnings if any
      validation.warnings.forEach(warning => this.logger.warn(warning, {}));
    }

    await this.assetRepo.save(updated);

    // Fetch tag details for response
    const tags: TagDTO[] = [];
    if (updated.tagIds.length > 0) {
      for (const tagId of updated.tagIds) {
        const tagEntity = await this.tagRepo.findById({ value: tagId });
        if (tagEntity) {
          tags.push({
            id: tagEntity.id.value,
            name: tagEntity.name,
            color: tagEntity.color,
          });
        }
      }
    }

    this.logger.info('Media asset updated', {
      userId,
      metadata: { assetId },
    });

    return {
      success: true,
      data: {
        id: updated.id.value,
        type: updated.type,
        url: updated.url,
        thumbnailUrl: updated.thumbnailUrl,
        fileName: updated.metadata.fileName,
        fileSize: updated.fileSizeFormatted,
        mimeType: updated.metadata.mimeType,
        dimensions: updated.metadata.dimensions
          ? `${updated.metadata.dimensions.width}x${updated.metadata.dimensions.height}`
          : null,
        duration: updated.durationFormatted,
        aspectRatio: updated.metadata.aspectRatio || null,
        caption: updated.caption,
        hashtags: updated.hashtags,
        tags, // Changed from tagIds: updated.tagIds
        folderId: updated.folderId,
        usageCount: updated.usageCount,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        uploadedBy: updated.uploadedBy,
        isArchived: updated.isArchived,
      },
    };
  }
}
