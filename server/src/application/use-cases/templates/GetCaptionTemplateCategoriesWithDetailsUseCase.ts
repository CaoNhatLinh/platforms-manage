/**
 * GetCaptionTemplateCategoriesWithDetailsUseCase
 *
 * Retrieves all categories with full details for a user.
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';
import { CaptionTemplateCategory } from '../../../domain/entities/CaptionTemplateCategory';

export interface GetCaptionTemplateCategoriesWithDetailsRequest {
  userId: string;
}

export interface GetCaptionTemplateCategoriesWithDetailsResponse {
  success: boolean;
  data: CaptionTemplateCategory[];
}

export class GetCaptionTemplateCategoriesWithDetailsUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetCaptionTemplateCategoriesWithDetailsRequest): Promise<GetCaptionTemplateCategoriesWithDetailsResponse> {
    // Get categories with details
    const categories = await this.repo.getCategoriesWithDetails(request.userId);

    // Log action
    this.logger.info('Caption template categories with details retrieved', {
      action: 'GET_CAPTION_TEMPLATE_CATEGORIES_WITH_DETAILS',
      metadata: {
        userId: request.userId,
        count: categories.length,
      },
    });

    return {
      success: true,
      data: categories,
    };
  }
}