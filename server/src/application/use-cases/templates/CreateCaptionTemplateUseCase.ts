/**
 * CreateCaptionTemplateUseCase
 *
 * Use Case for creating new caption templates
 */

import { CaptionTemplate } from '../../../domain/entities/CaptionTemplate';
import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';

export interface CreateCaptionTemplateRequest {
  userId: string;
  name: string;
  content: string;
  hashtags?: string[];
  category?: string;
  tags?: string[];
}

export interface CreateCaptionTemplateResponse {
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

export class CreateCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreateCaptionTemplateRequest): Promise<CreateCaptionTemplateResponse> {
    const template = CaptionTemplate.create({
      userId: request.userId,
      name: request.name,
      content: request.content,
      hashtags: request.hashtags,
      category: request.category,
      tags: request.tags,
    });
    await this.repo.save(template);
    this.logger.info('Caption template created', {
      action: 'CREATE_CAPTION_TEMPLATE',
      metadata: { templateId: template.id.value, userId: request.userId },
    });

    return {
      success: true,
      data: {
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
      },
    };
  }
}