/**
 * DeleteCaptionTemplateUseCase
 *
 * Use Case for deleting caption templates
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface DeleteCaptionTemplateRequest {
  templateId: string;
}

export interface DeleteCaptionTemplateResponse {
  success: boolean;
  message: string;
}

export class DeleteCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteCaptionTemplateRequest): Promise<DeleteCaptionTemplateResponse> {
    await this.repo.delete({ value: request.templateId });
    this.logger.info('Caption template deleted', {
      action: 'DELETE_CAPTION_TEMPLATE',
      metadata: { templateId: request.templateId },
    });
    return {
      success: true,
      message: 'Template deleted successfully',
    };
  }
}