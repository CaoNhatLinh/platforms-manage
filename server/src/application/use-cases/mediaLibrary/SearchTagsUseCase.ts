/**
 * SearchTagsUseCase
 *
 * Use Case for searching media tags (autocomplete)
 */

import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';

export interface SearchTagsRequest {
  userId: string;
  query: string;
  limit?: number;
}

export interface SearchTagsResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    color: string | null;
    usageCount: number;
  }[];
}

export class SearchTagsUseCase {
  constructor(private readonly tagRepo: IMediaTagRepository) {}

  async execute(request: SearchTagsRequest): Promise<SearchTagsResponse> {
    const { userId, query, limit = 10 } = request;

    if (!query || query.trim().length === 0) {
      return { success: true, data: [] };
    }

    const tags = await this.tagRepo.searchByName(userId, query, limit);

    return {
      success: true,
      data: tags.map((tag) => ({
        id: tag.id.value,
        name: tag.name,
        color: tag.color,
        usageCount: tag.usageCount,
      })),
    };
  }
}
