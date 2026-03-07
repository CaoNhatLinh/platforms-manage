/**
 * GetCaptionTemplateTagsUseCase
 *
 * Use Case for getting all tags for a user
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface GetCaptionTemplateTagsRequest {
  userId: string;
}

export interface GetCaptionTemplateTagsResponse {
  success: boolean;
  data: string[];
}

export class GetCaptionTemplateTagsUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetCaptionTemplateTagsRequest): Promise<GetCaptionTemplateTagsResponse> {
    const tags = await this.repo.getAllTags(request.userId);
    this.logger.info('Caption template tags retrieved', {
      action: 'GET_CAPTION_TEMPLATE_TAGS',
      metadata: {
        userId: request.userId,
        count: tags.length,
      },
    });

    return {
      success: true,
      data: tags,
    };
  }
}