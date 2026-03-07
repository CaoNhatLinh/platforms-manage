/**
 * CreateCaptionTemplateCategoryUseCase
 *
 * Use Case for creating a new category
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface CreateCaptionTemplateCategoryRequest {
  userId: string;
  name: string;
  description?: string;
  color?: string;
}

export interface CreateCaptionTemplateCategoryResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    description?: string;
    color?: string;
    createdAt: Date;
  };
}

export class CreateCaptionTemplateCategoryUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreateCaptionTemplateCategoryRequest): Promise<CreateCaptionTemplateCategoryResponse> {
    if (!request.name || !request.name.trim()) {
      throw new Error('Category name is required');
    }
    const category = await this.repo.createCategory({
      userId: request.userId,
      name: request.name.trim(),
      description: request.description?.trim(),
      color: request.color,
    });

    this.logger.info('Caption template category created', {
      action: 'CREATE_CAPTION_TEMPLATE_CATEGORY',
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
        createdAt: category.createdAt,
      },
    };
  }
}