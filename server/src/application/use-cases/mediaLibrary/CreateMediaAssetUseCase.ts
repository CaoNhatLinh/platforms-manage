/**
 * CreateMediaAssetUseCase
 *
 * Use Case for creating new media assets
 */

import { ROOT_FOLDER_ID } from '../../../constants/media.constants';
import { MediaAsset } from '../../../domain/entities/MediaAsset';
import { ValidationError, DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { IMediaStoragePort } from '../../../domain/ports/IMediaStoragePort';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { BusinessValidationService } from '../../../domain/services/BusinessValidationService';
import { IdGenerator } from '../../../domain/services/IdGenerator';

export interface TagDTO {
  id: string;
  name: string;
  color: string | null;
}

export interface CreateMediaAssetRequest {
  userId: string;
  filePath?: string; // Local path for upload
  file?: {
    url: string;
    thumbnailUrl?: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    width?: number;
    height?: number;
    duration?: number;
  };
  caption?: string;
  hashtags?: string[];
  tagIds?: string[]; // Changed from tags to tagIds
  folderId?: string;
  uploadedBy?: string;
}

export interface CreateMediaAssetResponse {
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
    tags: TagDTO[]; // Changed from tagIds to tags with full tag objects
    folderId: string | null;
    usageCount: number;
    createdAt: string;
    updatedAt: string;
    uploadedBy: string | null;
    isArchived: boolean;
  };
}

export class CreateMediaAssetUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly folderRepo: IMediaFolderRepository,
    private readonly tagRepo: IMediaTagRepository,
    private readonly storagePort: IMediaStoragePort,
    private readonly logger: ILogger,
    private readonly businessValidation: BusinessValidationService
  ) {}

  async execute(request: CreateMediaAssetRequest): Promise<CreateMediaAssetResponse> {
    const { userId, filePath, file, caption, hashtags, tagIds, folderId, uploadedBy } = request;

    // Validate folder exists if provided and NOT ROOT
    if (folderId && folderId !== ROOT_FOLDER_ID) {
      const folder = await this.folderRepo.findById({ value: folderId });
      if (!folder) {
        throw new ValidationError(
          { requestId: '', businessId: userId, platform: 'media', action: 'create_asset' },
          `Folder not found: ${folderId}`
        );
      }
    }

    // Validate tags limit
    if (tagIds && tagIds.length > 0) {
      const validation = this.businessValidation.validateMediaAssetTags(userId, 'new-asset', tagIds);
      if (validation.errors.length > 0) {
        throw validation.errors[0]; // Throw first error
      }
      // Log warnings if any
      validation.warnings.forEach(warning => this.logger.warn(warning, {}));
    }

    let assetData;

    // Case 1: Upload from local file
    if (filePath) {
      const uploadResult = await this.storagePort.upload(filePath, {
        folder: 'media-library',
        resourceType: 'auto',
      });

      assetData = {
        url: uploadResult.url,
        fileName: file?.fileName || `upload_${Date.now()}`,
        fileSize: file?.fileSize || 0, // Should typically update this if possible, or get from storage result
        mimeType:
          file?.mimeType || (uploadResult.resourceType === 'video' ? 'video/mp4' : 'image/jpeg'),
        dimensions:
          uploadResult.width && uploadResult.height
            ? { width: uploadResult.width, height: uploadResult.height }
            : undefined,
        aspectRatio:
          uploadResult.width && uploadResult.height
            ? `${uploadResult.width}:${uploadResult.height}`
            : undefined,
        duration: undefined, // Duration might come from upload result if video
      };
    }
    // Case 2: Use provided URL/Metadata
    else if (file?.url) {
      assetData = {
        url: file.url,
        fileName: file.fileName,
        fileSize: file.fileSize,
        mimeType: file.mimeType,
        dimensions:
          file.width && file.height ? { width: file.width, height: file.height } : undefined,
        aspectRatio: file.width && file.height ? `${file.width}:${file.height}` : undefined,
        duration: file.duration,
      };
    } else {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'media', action: 'create_asset' },
        'Either filePath or valid file object with URL is required'
      );
    }

    // Create media asset
    const assetId = IdGenerator.generateAssetId();
    const metadata = {
      fileName: assetData.fileName,
      mimeType: assetData.mimeType,
      fileSize: assetData.fileSize,
      ...(assetData.dimensions && {
        dimensions: assetData.dimensions,
        aspectRatio: assetData.aspectRatio,
      }),
      ...(assetData.duration && { duration: assetData.duration }),
    };

    const asset = MediaAsset.create({
      id: { value: assetId },
      userId,
      type:
        assetData.mimeType.startsWith('video/') || assetData.mimeType === 'video'
          ? 'video'
          : 'image',
      url: assetData.url,
      thumbnailUrl: null, // Could generate thumbnail here
      metadata,
      caption: caption || null,
      hashtags: hashtags || [],
      tagIds: tagIds || [], // Changed from tags: tags || []
      folderId: folderId === ROOT_FOLDER_ID ? null : folderId || null,
      uploadedBy: uploadedBy || null,
    });

    await this.assetRepo.save(asset);

    // Update folder asset count if folder provided and NOT ROOT
    if (folderId && folderId !== ROOT_FOLDER_ID) {
      await this.folderRepo.incrementAssetCount({ value: folderId });
    }

    // Fetch tag details for response
    const tags: TagDTO[] = [];
    if (asset.tagIds.length > 0) {
      for (const tagId of asset.tagIds) {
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

    this.logger.info('Media asset created', {
      userId,
      metadata: {
        assetId,
        type: asset.type,
        folderId: folderId === ROOT_FOLDER_ID ? 'root' : folderId,
      },
    });

    return {
      success: true,
      data: {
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
        caption: asset.caption,
        hashtags: asset.hashtags,
        tags, // Changed from tagIds: asset.tagIds
        folderId: asset.folderId,
        usageCount: asset.usageCount,
        createdAt: asset.createdAt.toISOString(),
        updatedAt: asset.updatedAt.toISOString(),
        uploadedBy: asset.uploadedBy,
        isArchived: asset.isArchived,
      },
    };
  }
}
