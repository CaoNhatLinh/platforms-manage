/**
 * ListCaptionTemplatesUseCase
 *
 * Use Case for listing caption templates with filters
 */

import { CaptionTemplateSort } from '../../../domain/ports/ICaptionTemplateRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface ListCaptionTemplatesRequest {
  userId: string;
  category?: string;
  tags?: string[];
  search?: string;
  isFavorite?: boolean;
  sort?: CaptionTemplateSort;
  page?: number;
  pageSize?: number;
}

export interface ListCaptionTemplatesResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    content: string;
    fullCaption: string;
    preview: string;
    hashtags: string[];
    category: string | null;
    tags: string[];
    usageCount: number;
    isFavorite: boolean;
    createdAt: string;
    updatedAt: string;
    lastUsedAt: string | null;
  }[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export class ListCaptionTemplatesUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: ListCaptionTemplatesRequest): Promise<ListCaptionTemplatesResponse> {
    const page = request.page || 1;
    const pageSize = request.pageSize || 20;
    const filter = {
      userId: request.userId,
      category: request.category,
      tags: request.tags,
      search: request.search,
      isFavorite: request.isFavorite,
    };
    const templates = await this.repo.findAll(filter, request.sort);
    const total = templates.length;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedTemplates = templates.slice(startIndex, endIndex);
    this.logger.info('Caption templates listed', {
      action: 'LIST_CAPTION_TEMPLATES',
      metadata: {
        userId: request.userId,
        count: paginatedTemplates.length,
        total,
        page,
        pageSize,
        filters: filter,
      },
    });
    const response: ListCaptionTemplatesResponse = {
      success: true,
      data: paginatedTemplates.map(template => ({
        id: template.id.value,
        name: template.name,
        content: template.content,
        fullCaption: template.fullCaption,
        preview: template.preview,
        hashtags: template.hashtags,
        category: template.category,
        tags: template.tags,
        usageCount: template.usageCount,
        isFavorite: template.isFavorite,
        createdAt: template.createdAt.toISOString(),
        updatedAt: template.updatedAt.toISOString(),
        lastUsedAt: template.lastUsedAt?.toISOString() || null,
      })),
    };

    // Add pagination info if pagination is requested
    if (request.pageSize) {
      response.pagination = {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      };
    }

    return response;
  }
}