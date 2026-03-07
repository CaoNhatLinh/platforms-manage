import { ILogger } from '../../../../domain/ports/ILogger';
import { BulkProgressTracker } from '../BulkProgressTracker';
import { BulkPublishExecutor } from '../BulkPublishExecutor';
import { IBulkProcessingStep, BulkProcessingContext } from '../pipeline/types';

export class PublishExecutionStep implements IBulkProcessingStep {
  readonly name = 'PublishExecutionStep';

  constructor(
    private readonly publishExecutor: BulkPublishExecutor,
    private readonly progressTracker: BulkProgressTracker,
    private readonly logger?: ILogger
  ) {}

  async execute(context: BulkProcessingContext): Promise<void> {
    const { tasks, taskId, result, itemStates } = context;

    if (tasks.length === 0) {
      return;
    }

    // Mark items as started publishing
    for (const task of tasks) {
      const itemState = itemStates.get(task.id);
      if (itemState) {
        itemState.hasStartedPublishing = true;
      }
    }

    this.logger?.info(`Starting bulk publish execution for ${tasks.length} tasks`, {
      businessId: taskId,
      action: 'bulk_publish_start',
      metadata: { totalTasks: tasks.length },
    });

    // Execute tasks using the executor
    await this.publishExecutor.executeTasks(
      tasks,
      async (taskResult) => {
        const { itemId, accountId, success, error, platformId } = taskResult;
        const startTime = Date.now();

        const detail = result.details.find((d) => d.itemId === itemId && d.accountId === accountId);
        if (detail) {
          detail.success = success;
          detail.status = success ? 'completed' : 'failed';
          detail.error = error;
          detail.platformId = platformId;
          detail.timestamp = new Date();

          // Update item state based on task result
          const itemState = itemStates.get(itemId);
          if (itemState && !success) {
            itemState.allAccountsSucceeded = false;
          }

          if (success) {
            result.successCount++;
            this.logger?.info(`Task completed successfully`, {
              businessId: accountId,
              action: 'task_completed',
              metadata: {
                itemId,
                platformId,
                duration: Date.now() - startTime,
              },
            });
          } else {
            result.failureCount++;
            this.logger?.error(`Task failed`, {
              businessId: accountId,
              action: 'task_failed',
              metadata: {
                itemId,
                errorMessage: error,
                duration: Date.now() - startTime,
              },
            });
          }
        }

        if (taskId) {
          const socketUpdateStart = Date.now();
          await this.progressTracker.updateProgress(
            taskId,
            result.details,
            result.successCount,
            result.failureCount
          );
          const socketUpdateDuration = Date.now() - socketUpdateStart;

          this.logger?.debug(`Socket progress update completed`, {
            businessId: taskId,
            action: 'socket_progress_update',
            metadata: {
              itemId,
              accountId,
              socketUpdateDuration,
              totalProcessed: result.successCount + result.failureCount,
            },
          });
        }
      },
      async (itemId: string, accountId: string, status: string) => {
        const statusUpdateStart = Date.now();
        const detail = result.details.find((d) => d.itemId === itemId && d.accountId === accountId);
        if (detail) {
          detail.status = status;
          detail.timestamp = new Date();

          this.logger?.debug(`Task status update: ${status}`, {
            businessId: accountId,
            action: 'task_status_update',
            metadata: {
              itemId,
              status,
              duration: Date.now() - statusUpdateStart,
            },
          });

          if (taskId) {
            const socketUpdateStart = Date.now();
            await this.progressTracker.updateProgress(
              taskId,
              result.details,
              result.successCount,
              result.failureCount
            );
            const socketUpdateDuration = Date.now() - socketUpdateStart;

            this.logger?.debug(`Socket status update completed`, {
              businessId: taskId,
              action: 'socket_status_update',
              metadata: {
                itemId,
                accountId,
                status,
                socketUpdateDuration,
              },
            });
          }
        }
      }
    );

    this.logger?.info(`Bulk publish execution completed`, {
      businessId: taskId,
      action: 'bulk_publish_completed',
      metadata: {
        totalTasks: tasks.length,
        successCount: result.successCount,
        failureCount: result.failureCount,
      },
    });
  }
}
