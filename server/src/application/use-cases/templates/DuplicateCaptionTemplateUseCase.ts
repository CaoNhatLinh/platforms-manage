/**
 * DuplicateCaptionTemplateUseCase
 *
 * Use Case for duplicating caption templates
 */

import { CaptionTemplate } from '../../../domain/entities/CaptionTemplate';
import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';
import { ValidationError } from '../../../domain/errors/DomainError';

export interface DuplicateCaptionTemplateRequest {
  templateId: string;
  userId: string;
}

export interface DuplicateCaptionTemplateResponse {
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

export class DuplicateCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DuplicateCaptionTemplateRequest): Promise<DuplicateCaptionTemplateResponse> {
    // Find existing template
    const template = await this.repo.findById({ value: request.templateId });
    if (!template) {
      throw new ValidationError(
        { requestId: '', businessId: request.templateId, platform: 'templates', action: 'duplicate_template' },
        `Template not found: ${request.templateId}`
      );
    }

    // Create duplicate
    const duplicate = CaptionTemplate.create({
      userId: request.userId,
      name: `${template.name} (Copy)`,
      content: template.content,
      hashtags: template.hashtags,
      category: template.category ?? undefined,
      tags: template.tags,
    });

    // Save duplicate
    await this.repo.save(duplicate);

    // Log action
    this.logger.info('Caption template duplicated', {
      action: 'DUPLICATE_CAPTION_TEMPLATE',
      metadata: {
        originalTemplateId: request.templateId,
        duplicateTemplateId: duplicate.id.value,
        userId: request.userId,
      },
    });

    return {
      success: true,
      data: {
        id: duplicate.id.value,
        name: duplicate.name,
        content: duplicate.content,
        fullCaption: duplicate.fullCaption,
        preview: duplicate.preview,
        hashtags: duplicate.hashtags,
        category: duplicate.category,
        tags: duplicate.tags,
        usageCount: duplicate.usageCount,
        isFavorite: duplicate.isFavorite,
        createdAt: duplicate.createdAt.toISOString(),
        updatedAt: duplicate.updatedAt.toISOString(),
        lastUsedAt: duplicate.lastUsedAt?.toISOString() || null,
      },
    };
  }
}