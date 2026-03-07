/**
 * ToggleFavoriteCaptionTemplateUseCase
 *
 * Use Case for toggling favorite status of caption templates
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';
import { ValidationError } from '../../../domain/errors/DomainError';

export interface ToggleFavoriteCaptionTemplateRequest {
  templateId: string;
}

export interface ToggleFavoriteCaptionTemplateResponse {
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
  };
}

export class ToggleFavoriteCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: ToggleFavoriteCaptionTemplateRequest): Promise<ToggleFavoriteCaptionTemplateResponse> {
    // Find existing template
    const template = await this.repo.findById({ value: request.templateId });
    if (!template) {
      throw new ValidationError(
        { requestId: '', businessId: request.templateId, platform: 'templates', action: 'toggle_favorite' },
        `Template not found: ${request.templateId}`
      );
    }

    // Toggle favorite
    const updated = template.toggleFavorite();

    // Save updated template
    await this.repo.save(updated);

    // Log action
    this.logger.info('Caption template favorite toggled', {
      action: 'TOGGLE_FAVORITE_CAPTION_TEMPLATE',
      metadata: {
        templateId: request.templateId,
        isFavorite: updated.isFavorite,
      },
    });

    return {
      success: true,
      data: {
        id: updated.id.value,
        name: updated.name,
        content: updated.content,
        fullCaption: updated.fullCaption,
        preview: updated.preview,
        hashtags: updated.hashtags,
        category: updated.category,
        tags: updated.tags,
        usageCount: updated.usageCount,
        isFavorite: updated.isFavorite,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        lastUsedAt: updated.lastUsedAt?.toISOString() || null,
      },
    };
  }
}