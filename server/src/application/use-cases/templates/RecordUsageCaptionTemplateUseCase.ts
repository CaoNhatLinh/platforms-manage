/**
 * RecordUsageCaptionTemplateUseCase
 *
 * Use Case for recording usage of caption templates
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { ICaptionTemplateRepository } from '../../../domain/ports/ICaptionTemplateRepository';

export interface RecordUsageCaptionTemplateRequest {
  templateId: string;
}

export interface RecordUsageCaptionTemplateResponse {
  success: boolean;
  message: string;
}

export class RecordUsageCaptionTemplateUseCase {
  constructor(
    private readonly repo: ICaptionTemplateRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: RecordUsageCaptionTemplateRequest): Promise<RecordUsageCaptionTemplateResponse> {
    // Record usage
    await this.repo.recordUsage({ value: request.templateId });

    // Log action
    this.logger.info('Caption template usage recorded', {
      action: 'RECORD_USAGE_CAPTION_TEMPLATE',
      metadata: { templateId: request.templateId },
    });

    return {
      success: true,
      message: 'Usage recorded successfully',
    };
  }
}