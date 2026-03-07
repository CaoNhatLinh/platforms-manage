/**
 * GetCaptionTemplateUseCase
 *
 * Use Case for getting a single caption template by ID
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface GetCaptionTemplateRequest {
  templateId: string;
}

export interface GetCaptionTemplateResponse {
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
  } | null;
}

export class GetCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetCaptionTemplateRequest): Promise<GetCaptionTemplateResponse> {
    // Find template
    const template = await this.repo.findById({ value: request.templateId });

    // Log action
    this.logger.info('Caption template retrieved', {
      action: 'GET_CAPTION_TEMPLATE',
      metadata: { templateId: request.templateId, found: !!template },
    });

    if (!template) {
      return {
        success: true,
        data: null,
      };
    }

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