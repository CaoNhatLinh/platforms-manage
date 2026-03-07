/**
 * GetCaptionTemplateCategoriesUseCase
 *
 * Use Case for getting all categories for a user
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface GetCaptionTemplateCategoriesRequest {
  userId: string;
  page?: number;
  pageSize?: number;
}

export interface GetCaptionTemplateCategoriesResponse {
  success: boolean;
  data: string[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class GetCaptionTemplateCategoriesUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetCaptionTemplateCategoriesRequest): Promise<GetCaptionTemplateCategoriesResponse> {
    const { userId, page = 1, pageSize = 50 } = request;
    const categories = await this.repo.getAllCategories(userId);
    const total = categories.length;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedCategories = categories.slice(startIndex, endIndex);

    this.logger.info('Caption template categories retrieved', {
      action: 'GET_CAPTION_TEMPLATE_CATEGORIES',
      metadata: {
        userId,
        count: paginatedCategories.length,
        total,
        page,
        pageSize,
      },
    });

    const response: GetCaptionTemplateCategoriesResponse = {
      success: true,
      data: paginatedCategories,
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