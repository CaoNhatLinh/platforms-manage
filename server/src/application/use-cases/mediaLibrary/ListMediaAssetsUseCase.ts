/**
 * ListMediaAssetsUseCase
 *
 * Use Case for listing media assets with filtering and pagination
 */

import { ILogger } from '../../../domain/ports/ILogger';
import {
  IMediaAssetRepository,
  MediaAssetFilter,
  MediaAssetSort,
  PaginatedResult,
} from '../../../domain/ports/IMediaAssetRepository';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';

export interface TagDTO {
  id: string;
  name: string;
  color: string | null;
}

export interface ListMediaAssetsRequest {
  userId: string;
  folderId?: string;
  type?: string;
  tagIds?: string; // Changed from tags
  hashtags?: string; // New field
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
  includeArchived?: boolean;
}

export interface MediaAssetDTO {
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

export interface ListMediaAssetsResponse {
  items: MediaAssetDTO[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export class ListMediaAssetsUseCase {
  constructor(
    private readonly assetRepo: IMediaAssetRepository,
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: ListMediaAssetsRequest): Promise<ListMediaAssetsResponse> {
    const filter: MediaAssetFilter = {
      userId: request.userId,
      folderId: request.folderId,
      type: request.type as any,
      tagIds: request.tagIds ? request.tagIds.split(',').map((t) => t.trim()) : undefined,
      hashtags: request.hashtags ? request.hashtags.split(',').map((h) => h.trim()) : undefined,
      search: request.search,
      isArchived: request.includeArchived === true,
    };

    const sort: MediaAssetSort = {
      field: (request.sortBy as any) || 'createdAt',
      direction: request.sortDir || 'desc',
    };

    const result = await this.assetRepo.findAll(
      filter,
      sort,
      request.page || 1,
      request.pageSize || 24
    );

    // Collect all unique tagIds from the result set and batch-fetch tag details
    const allTagIds = new Set<string>();
    for (const asset of result.items) {
      for (const tagId of (asset as any).tagIds || []) {
        allTagIds.add(tagId);
      }
    }

    const tagMap = new Map<string, TagDTO>();
    if (allTagIds.size > 0 && this.tagRepo) {
      try {
        const tags = await this.tagRepo.findByIds(
          Array.from(allTagIds).map((id) => ({ value: id }))
        );
        for (const tag of tags) {
          tagMap.set(tag.id.value, {
            id: tag.id.value,
            name: tag.name,
            color: tag.color,
          });
        }
      } catch (err) {
        this.logger.warn('Failed to fetch tag details for assets', { metadata: { error: String(err) } });
      }
    }

    return {
      items: result.items.map((asset) => this.mapAssetToDTO(asset, tagMap)),
      pagination: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  private mapAssetToDTO(asset: any, tagMap: Map<string, TagDTO>): MediaAssetDTO {
    // Resolve tag IDs to full tag objects
    const tags: TagDTO[] = (asset.tagIds || [])
      .map((tagId: string) => tagMap.get(tagId))
      .filter(Boolean) as TagDTO[];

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
