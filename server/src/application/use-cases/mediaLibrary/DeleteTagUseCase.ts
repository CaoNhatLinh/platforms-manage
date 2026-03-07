/**
 * DeleteTagUseCase
 *
 * Use Case for deleting media tags
 * Khi xóa tag, cần remove khỏi tất cả assets đang sử dụng
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';

export interface DeleteTagRequest {
  tagId: string;
  userId: string;
}

export interface DeleteTagResponse {
  success: boolean;
  message: string;
  affectedAssets: number;
}

export class DeleteTagUseCase {
  constructor(
    private readonly tagRepo: IMediaTagRepository,
    private readonly assetRepo: IMediaAssetRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteTagRequest): Promise<DeleteTagResponse> {
    const { tagId, userId } = request;

    // Tìm tag
    const tag = await this.tagRepo.findById({ value: tagId });
    if (!tag) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Tag not found: ${tagId}`,
        context: { requestId: '', businessId: tagId, platform: 'media', action: 'delete_tag' },
        isRecoverable: false
      });
    }

    // Xác thực ownership
    if (tag.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to delete this tag',
        context: { requestId: '', businessId: tagId, platform: 'media', action: 'delete_tag' },
        isRecoverable: false
      });
    }

    // Lấy tất cả assets của user có tag này
    const assets = await this.assetRepo.findByUserId(userId);
    const assetsWithTag = assets.filter((asset) => asset.tagIds.includes(tagId));

    // Remove tag khỏi các assets
    let affectedCount = 0;
    for (const asset of assetsWithTag) {
      const updatedTagIds = asset.tagIds.filter((id) => id !== tagId);
      const updatedAsset = asset.updateOrganization(updatedTagIds, asset.folderId);
      await this.assetRepo.save(updatedAsset);
      affectedCount++;
    }

    // Xóa tag
    await this.tagRepo.delete({ value: tagId });

    this.logger.info('Media tag deleted', {
      userId,
      metadata: {
        tagId,
        tagName: tag.name,
        affectedAssets: affectedCount,
      },
    });

    return {
      success: true,
      message: `Tag "${tag.name}" deleted`,
      affectedAssets: affectedCount,
    };
  }
}
