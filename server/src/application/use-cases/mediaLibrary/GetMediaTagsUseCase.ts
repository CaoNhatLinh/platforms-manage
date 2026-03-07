/**
 * GetMediaTagsUseCase
 *
 * Use Case for getting all tags for a user from media_tags collection
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';

export interface GetMediaTagsRequest {
  userId: string;
  page?: number;
  pageSize?: number;
}

export interface TagDTO {
  id: string;
  name: string;
  color: string | null;
  usageCount: number;
}

export interface GetMediaTagsResponse {
  success: boolean;
  data: TagDTO[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class GetMediaTagsUseCase {
  constructor(
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetMediaTagsRequest): Promise<GetMediaTagsResponse> {
    const { userId, page = 1, pageSize = 50 } = request;

    const tags = await this.tagRepo.findAllByUser(userId);

    // Apply pagination client-side for now (can be moved to repository later)
    const total = tags.length;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedTags = tags.slice(startIndex, endIndex);

    const response: GetMediaTagsResponse = {
      success: true,
      data: paginatedTags.map((tag) => ({
        id: tag.id.value,
        name: tag.name,
        color: tag.color,
        usageCount: tag.usageCount,
      })),
    };

    // Add pagination info if pagination is requested
    if (request.pageSize) {
      response.pagination = {
        page,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      };
    }

    return response;
  }
}
