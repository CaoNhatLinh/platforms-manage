/**
 * RecordUsageMediaAssetUseCase
 *
 * Use Case for recording usage of media assets
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaAssetRepository } from '../../../domain/ports/IMediaAssetRepository';
import { MediaUsageRecord } from '../../../domain/entities/MediaAsset';

export interface RecordUsageMediaAssetRequest {
  assetId: string;
  postId: string;
  postType: 'post' | 'reel' | 'story';
  platform: string;
}

export interface RecordUsageMediaAssetResponse {
  success: boolean;
  message: string;
}

export class RecordUsageMediaAssetUseCase {
  constructor(
    private readonly repo: IMediaAssetRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: RecordUsageMediaAssetRequest): Promise<RecordUsageMediaAssetResponse> {
    // Create usage record
    const usage: MediaUsageRecord = {
      postId: request.postId,
      postType: request.postType,
      platform: request.platform,
      usedAt: new Date()
    };

    // Record usage
    await this.repo.recordUsage({ value: request.assetId }, usage);

    // Log action
    this.logger.info('Media asset usage recorded', {
      action: 'RECORD_USAGE_MEDIA_ASSET',
      metadata: {
        assetId: request.assetId,
        postId: request.postId,
        postType: request.postType,
        platform: request.platform
      },
    });

    return {
      success: true,
      message: 'Usage recorded successfully',
    };
  }
}