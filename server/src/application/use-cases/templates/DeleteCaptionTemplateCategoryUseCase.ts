/**
 * DeleteCaptionTemplateCategoryUseCase
 *
 * Use Case for deleting a category
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface DeleteCaptionTemplateCategoryRequest {
  userId: string;
  categoryId: string;
}

export interface DeleteCaptionTemplateCategoryResponse {
  success: boolean;
  data: {
    deletedCount: number;
  };
}

export class DeleteCaptionTemplateCategoryUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteCaptionTemplateCategoryRequest): Promise<DeleteCaptionTemplateCategoryResponse> {
    if (!request.categoryId) {
      throw new Error('Category ID is required');
    }
    const deletedCount = await this.repo.deleteCategory(request.categoryId, request.userId);
    this.logger.info('Caption template category deleted', {
      action: 'DELETE_CAPTION_TEMPLATE_CATEGORY',
      metadata: {
        userId: request.userId,
        categoryId: request.categoryId,
        deletedCount,
      },
    });

    return {
      success: true,
      data: { deletedCount },
    };
  }
}