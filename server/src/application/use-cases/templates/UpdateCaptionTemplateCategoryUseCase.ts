/**
 * UpdateCaptionTemplateCategoryUseCase
 *
 * Use Case for updating a category
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface UpdateCaptionTemplateCategoryRequest {
  userId: string;
  categoryId: string;
  name?: string;
  description?: string;
  color?: string;
}

export interface UpdateCaptionTemplateCategoryResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    description?: string;
    color?: string;
    updatedAt: Date;
  };
}

export class UpdateCaptionTemplateCategoryUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: UpdateCaptionTemplateCategoryRequest): Promise<UpdateCaptionTemplateCategoryResponse> {
    // Validate input
    if (!request.categoryId) {
      throw new Error('Category ID is required');
    }

    // Update category
    const category = await this.repo.updateCategory(request.categoryId, {
      userId: request.userId,
      name: request.name?.trim(),
      description: request.description?.trim(),
      color: request.color,
    });

    this.logger.info('Caption template category updated', {
      action: 'UPDATE_CAPTION_TEMPLATE_CATEGORY',
      metadata: {
        userId: request.userId,
        categoryId: category.id,
        categoryName: category.name,
      },
    });

    return {
      success: true,
      data: {
        id: category.id.value,
        name: category.name,
        description: category.description || undefined,
        color: category.color || undefined,
        updatedAt: category.updatedAt,
      },
    };
  }
}