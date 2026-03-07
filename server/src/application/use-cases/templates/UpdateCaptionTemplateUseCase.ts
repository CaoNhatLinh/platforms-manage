/**
 * UpdateCaptionTemplateUseCase
 *
 * Use Case for updating caption templates
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';
import { ValidationError } from '../../../domain/errors/DomainError';

export interface UpdateCaptionTemplateRequest {
  templateId: string;
  name?: string;
  content?: string;
  hashtags?: string[];
  category?: string;
  tags?: string[];
}

export interface UpdateCaptionTemplateResponse {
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

export class UpdateCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: UpdateCaptionTemplateRequest): Promise<UpdateCaptionTemplateResponse> {
    const template = await this.repo.findById({ value: request.templateId });
    if (!template) {
      throw new ValidationError(
        { requestId: '', businessId: request.templateId, platform: 'templates', action: 'update_template' },
        `Template not found: ${request.templateId}`
      );
    }

    let updated = template;
    if (
      request.name !== undefined ||
      request.content !== undefined ||
      request.hashtags !== undefined
    ) {
      updated = updated.updateContent(
        request.name ?? template.name,
        request.content ?? template.content,
        request.hashtags ?? template.hashtags
      );
    }
    if (request.category !== undefined || request.tags !== undefined) {
      updated = updated.updateOrganization(
        request.category ?? template.category,
        request.tags ?? template.tags
      );
    }
    await this.repo.save(updated);
    this.logger.info('Caption template updated', {
      action: 'UPDATE_CAPTION_TEMPLATE',
      metadata: { templateId: request.templateId },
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