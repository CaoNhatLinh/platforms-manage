import { BulkValidationService } from '../BulkValidationService';
import { IBulkProcessingStep, BulkProcessingContext } from '../pipeline/types';

export class ValidationStep implements IBulkProcessingStep {
  readonly name = 'ValidationStep';

  constructor(private readonly validationService: BulkValidationService) {}

  async execute(context: BulkProcessingContext): Promise<void> {
    await this.validationService.validateRequest(context.request);
    await this.validationService.validateBusinessRules(context.request);
    context.expandedPosts = [];
    context.expandedReels = [];
    context.expandedStories = [];
    context.tasks = [];
  }
}
