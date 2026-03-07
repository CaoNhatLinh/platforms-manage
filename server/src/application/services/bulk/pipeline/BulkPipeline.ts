import { ILogger } from '../../../../domain/ports/ILogger';
import { IPostRepository } from '../../../../domain/ports/IPostRepository';
import { IScheduleGroupRepository } from '../../../../domain/ports/IScheduleGroupRepository';
import { BulkProgressTracker } from '../BulkProgressTracker';

import { BulkProcessingContext, IBulkProcessingStep, CompensationStep } from './types';

export class BulkPipeline {
  private readonly steps: IBulkProcessingStep[] = [];
  private postRepo?: IPostRepository;
  private groupRepo?: IScheduleGroupRepository;

  constructor(
    private readonly logger: ILogger,
    private readonly progressTracker: BulkProgressTracker
  ) {}

  public setCompensationDependencies(
    postRepo: IPostRepository,
    groupRepo: IScheduleGroupRepository
  ) {
    this.postRepo = postRepo;
    this.groupRepo = groupRepo;
  }

  public addStep(step: IBulkProcessingStep): this {
    this.steps.push(step);
    return this;
  }

  public async execute(context: BulkProcessingContext): Promise<void> {
    const totalSteps = this.steps.length;
    this.logger.info(`Starting Bulk Pipeline with ${totalSteps} steps`, {
      metadata: {
        taskId: context.taskId,
        userId: context.userId,
        posts: context.request.posts?.length || 0,
      },
    });

    for (let i = 0; i < totalSteps; i++) {
      const step = this.steps[i];

      try {
        if (step.shouldSkip && step.shouldSkip(context)) {
          this.logger.debug(`Skipping step: ${step.name}`, {
            metadata: { taskId: context.taskId },
          });
          continue;
        }

        this.logger.debug(`Executing step: ${step.name} (${i + 1}/${totalSteps})`, {
          metadata: { taskId: context.taskId },
        });

        await step.execute(context);
      } catch (error) {
        this.logger.error(`Pipeline step failed: ${step.name}`, {
          metadata: {
            taskId: context.taskId,
            error: (error as Error).message,
            stepIndex: i,
          },
        });
        await this.compensate(context, (error as Error).message);
        throw error;
      }
    }

    this.logger.info('Bulk Pipeline completed successfully', {
      metadata: {
        taskId: context.taskId,
        successCount: context.result.successCount,
        failureCount: context.result.failureCount,
      },
    });
  }

  private async compensate(context: BulkProcessingContext, failReason: string): Promise<void> {
    if (!this.postRepo || !this.groupRepo) {
      this.logger.warn('Compensation dependencies missing, skipping rollback', {});
      return;
    }

    const stack = context.compensationStack;
    if (stack.length === 0) {
      return;
    }

    this.logger.warn(`Starting SAGA compensation for ${stack.length} actions`, {
      metadata: { taskId: context.taskId, reason: failReason },
    });

    while (stack.length > 0) {
      const step = stack.pop()!;
      const itemState = context.itemStates.get(step.itemId);
      const shouldRollback = !itemState?.allAccountsSucceeded;

      if (!shouldRollback) {
        this.logger.info(`Skipping rollback for successful item: ${step.itemId}`, {
          metadata: { stepId: step.id, reason: 'item_succeeded' },
        });
        continue;
      }

      try {
        if (step.type === 'DELETE_POST') {
          await this.postRepo.delete({ value: step.id } as any);
          this.logger.info(`Rolled back Post: ${step.id} for failed item: ${step.itemId}`, {});
        } else if (step.type === 'DELETE_GROUP') {
          await this.groupRepo.hardDelete({ value: step.id } as any);
          this.logger.info(`Rolled back Group: ${step.id} for failed item: ${step.itemId}`, {});
        }
      } catch (err) {
        this.logger.error('Compensation failed', {
          metadata: { step, error: (err as Error).message },
        });
      }
    }
  }
}
