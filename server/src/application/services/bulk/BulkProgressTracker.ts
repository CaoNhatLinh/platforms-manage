import { BulkItemResult } from '../../../domain/entities/BulkContent';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { ITaskPort, PublicationTask, TaskStatus } from '../../../domain/ports/ITaskPort';

export class BulkProgressTracker {
  private readonly taskUpdateChains = new Map<string, Promise<void>>();
  private readonly lastEmittedPercentage = new Map<string, number>();

  constructor(
    private readonly taskPort: ITaskPort,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort
  ) { }

  public async safeTaskUpdate(taskId: string, data: Partial<PublicationTask>): Promise<void> {
    const previous = this.taskUpdateChains.get(taskId) || Promise.resolve();
    const next = previous
      .then(async () => {
        await this.taskPort.update(taskId, data);
        this.logger.debug(`taskPort.update complete for ${taskId}`, { metadata: { data } });
        if (this.socketPort) {
          const updatedTask = await this.taskPort.get(taskId);
          if (updatedTask) {
            const shouldEmit = this.shouldEmitProgress(taskId, updatedTask);
            if (shouldEmit) {
              try {
                this.socketPort.emitToRoom(taskId, 'task_progress', updatedTask);
                this.logger.debug(`socket emitted for ${taskId}: status=${updatedTask.status}, progress=${Math.floor((updatedTask.processedItems || 0) / (updatedTask.totalItems || 1) * 100)}%`, {});
              } catch (sockErr) {
                this.logger.warn('Socket emit failed', { metadata: { error: (sockErr as Error).message } });
              }
            }
          }
        }
      })
      .catch((err: unknown) => {
        this.logger.warn('Safe task update failed', {
          metadata: { taskId, error: err instanceof Error ? err.message : String(err) },
        });
      });
    this.taskUpdateChains.set(taskId, next);
    return next;
  }

  private shouldEmitProgress(taskId: string, task: PublicationTask): boolean {
    const isFinalStatus = [TaskStatus.COMPLETED, TaskStatus.FAILED, TaskStatus.PARTIAL].includes(
      task.status
    );

    if (isFinalStatus) {
      this.logger.info(`Emitting final status for ${taskId}: ${task.status}`, {});
      this.lastEmittedPercentage.delete(taskId);
      return true;
    }

    const total = task.totalItems || 1;
    const processed = task.processedItems || 0;
    const currentPercentage = Math.floor((processed / total) * 100);
    const lastPercentage = this.lastEmittedPercentage.get(taskId);

    if (lastPercentage === undefined && task.status === TaskStatus.PROCESSING) {
      this.logger.info(`Emitting initial status for ${taskId}`, {});
      this.lastEmittedPercentage.set(taskId, currentPercentage);
      return true;
    }

    const safeLastPercentage = lastPercentage || 0;

    if (currentPercentage - safeLastPercentage >= 1) {
      this.logger.info(`Emitting progress for ${taskId}: ${currentPercentage}% (was ${safeLastPercentage}%)`, {});
      this.lastEmittedPercentage.set(taskId, currentPercentage);
      return true;
    }

    return false;
  }

  public async markAsProcessing(taskId: string): Promise<void> {
    await this.safeTaskUpdate(taskId, { status: TaskStatus.PROCESSING });
  }

  public async markAsFinal(
    taskId: string,
    results: BulkItemResult[],
    successCount: number,
    failureCount: number
  ): Promise<void> {
    const status =
      failureCount === 0
        ? TaskStatus.COMPLETED
        : successCount > 0
          ? TaskStatus.PARTIAL
          : TaskStatus.FAILED;

    this.logger.info(`Marking task ${taskId} as final: ${status} (${successCount} success, ${failureCount} failed, ${results.length} total)`, {});

    await this.safeTaskUpdate(taskId, {
      status,
      processedItems: results.length,
      successCount,
      failureCount,
      results,
    });

    this.logger.info(`Task ${taskId} final update completed`, {});
  }

  public async markAsFailed(taskId: string, error: string): Promise<void> {
    await this.safeTaskUpdate(taskId, {
      status: TaskStatus.FAILED,
      error,
    });
  }

  public async updateProgress(
    taskId: string,
    allResults: BulkItemResult[],
    successCount: number,
    failureCount: number
  ): Promise<void> {
    const processedResults = allResults.filter((d) => !['pending'].includes(d.status || ''));

    await this.safeTaskUpdate(taskId, {
      processedItems: processedResults.length,
      successCount,
      failureCount,
      results: [...allResults],
    });
  }

  public async updatePipelineProgress(
    taskId: string,
    processedItems: number,
    message?: string
  ): Promise<void> {
    await this.safeTaskUpdate(taskId, {
      processedItems,
      ...(message && { message }),
    });
  }

  public async updateProgressMessage(taskId: string, message: string): Promise<void> {
    await this.safeTaskUpdate(taskId, {
      message,
    });
  }

  public async updateProcessedItemsIncrement(taskId: string, increment: number): Promise<void> {
    const currentTask = await this.taskPort.get(taskId);
    if (!currentTask) return;

    const newProcessedItems = (currentTask.processedItems || 0) + increment;
    await this.safeTaskUpdate(taskId, {
      processedItems: newProcessedItems,
    });
  }

  public cleanupChain(taskId: string, delayMs = 60000): void {
    setTimeout(() => this.taskUpdateChains.delete(taskId), delayMs);
  }

  public calculateProgress(processed: number, total: number): number {
    if (total === 0) {
      return 0;
    }
    return Math.floor((processed / total) * 100);
  }

  public generateStatusText(
    status: string,
    processed: number,
    total: number,
    successCount: number,
    failureCount: number
  ): string {
    switch (status) {
      case TaskStatus.PENDING:
        return 'Waiting to start...';
      case TaskStatus.PROCESSING:
        return `Processing ${processed}/${total} items...`;
      case TaskStatus.COMPLETED:
        return `Completed: ${successCount} successful`;
      case TaskStatus.PARTIAL:
        return `Partial: ${successCount} successful, ${failureCount} failed`;
      case TaskStatus.FAILED:
        return `Failed: ${failureCount} errors`;
      default:
        return 'Unknown status';
    }
  }

  public countByStatus(results: BulkItemResult[]): {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  } {
    return {
      pending: results.filter((r) => r.status === 'pending').length,
      processing: results.filter(
        (r) => !['pending', 'completed', 'failed'].includes(r.status || '')
      ).length,
      completed: results.filter((r) => r.status === 'completed').length,
      failed: results.filter((r) => r.status === 'failed').length,
    };
  }
}
