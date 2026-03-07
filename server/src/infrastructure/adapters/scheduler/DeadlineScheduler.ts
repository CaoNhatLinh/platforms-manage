import { ApprovalEnhancedUseCase } from '@application/use-cases/approval/ApprovalEnhancedUseCase';
import { IDistributedLock } from '@domain/ports/IDistributedLock';
import { ILogger } from '@domain/ports/ILogger';
import * as cron from 'node-cron';

const DEADLINE_CRON_EXPRESSION = '*/5 * * * *';
const LOCK_KEY = 'cron:deadline-scheduler';
const LOCK_TTL_MS = 120000;

export class DeadlineScheduler {
  private task: cron.ScheduledTask | null = null;
  private isRunning = false;

  constructor(
    private readonly approvalEnhancedUseCase: ApprovalEnhancedUseCase,
    private readonly logger: ILogger,
    private readonly distributedLock?: IDistributedLock
  ) {}

  public start(): void {
    if (this.isRunning) {
      return;
    }

    this.task = cron.schedule(DEADLINE_CRON_EXPRESSION, async () => {
      await this.processDeadlines();
    });

    this.isRunning = true;
    this.logger.info('Deadline Scheduler started (every 5 minutes)', {
      requestId: 'system',
      businessId: 'system',
      platform: 'deadline-scheduler',
      action: 'start',
    });
  }

  public stop(): void {
    if (this.task) {
      this.task.stop();
      this.task = null;
      this.isRunning = false;
    }
  }

  private async processDeadlines(): Promise<void> {
    const requestId = `deadline-${Date.now()}`;

    let lock = null;
    if (this.distributedLock) {
      lock = await this.distributedLock.tryAcquire(LOCK_KEY, LOCK_TTL_MS);
      if (!lock) {
        this.logger.debug('Skipping deadline processing - another instance holds the lock', {
          requestId,
        });
        return;
      }
    }

    try {
      const remindersSent = await this.approvalEnhancedUseCase.processDeadlineReminders(requestId);
      const overdueProcessed = await this.approvalEnhancedUseCase.processOverdueDeadlines(requestId);

      if (remindersSent > 0 || overdueProcessed > 0) {
        this.logger.info('Deadline processing completed', {
          requestId,
          businessId: 'system',
          platform: 'deadline-scheduler',
          action: 'process_complete',
          metadata: { remindersSent, overdueProcessed },
        });
      }
    } catch (error) {
      this.logger.error('Error in deadline scheduler', {
        requestId,
        businessId: 'system',
        platform: 'deadline-scheduler',
        action: 'process_error',
      }, error as Error);
    } finally {
      if (lock) {
        await lock.release();
      }
    }
  }
}
