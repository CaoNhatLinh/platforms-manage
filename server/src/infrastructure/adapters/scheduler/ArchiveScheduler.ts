import { ApprovalArchiverService } from '@application/services/ApprovalArchiverService';
import { IDistributedLock, LockResources } from '@domain/ports/IDistributedLock';
import { ILogger } from '@domain/ports/ILogger';
import * as cron from 'node-cron';

const ARCHIVE_CRON_EXPRESSION = '0 3 * * *';
const LOCK_TTL_MS = 300000;

export class ArchiveScheduler {
  private task: cron.ScheduledTask | null = null;
  private isRunning = false;

  constructor(
    private readonly archiverService: ApprovalArchiverService,
    private readonly logger: ILogger,
    private readonly distributedLock?: IDistributedLock,
  ) {}

  public start() {
    if (this.isRunning) {
      return;
    }

    this.task = cron.schedule(ARCHIVE_CRON_EXPRESSION, async () => {
      await this.processArchive();
    });

    this.isRunning = true;
    this.logger.info('Archive Scheduler started (daily at 3:00 AM)', {
      requestId: 'system',
      businessId: 'system',
      platform: 'scheduler',
      action: 'archive_start',
    });
  }

  public stop() {
    if (this.task) {
      this.task.stop();
      this.task = null;
      this.isRunning = false;
    }
  }

  private async processArchive() {
    const requestId = `archive-${Date.now()}`;
    let lock = null;

    if (this.distributedLock) {
      lock = await this.distributedLock.tryAcquire(LockResources.cronPublish(), LOCK_TTL_MS);
      if (!lock) {
        this.logger.debug('Skipping archive run - another instance is processing', { requestId });
        return;
      }
    }

    try {
      const archivedCount = await this.archiverService.archiveOldPosts(requestId);

      if (archivedCount > 0) {
        this.logger.info(`Archive job completed: ${archivedCount} posts archived`, {
          requestId,
          businessId: 'system',
          platform: 'scheduler',
          action: 'archive_complete',
          metadata: { archivedCount },
        });
      }
    } catch (error) {
      this.logger.error('Archive scheduler error', {
        requestId,
        businessId: 'system',
        platform: 'scheduler',
        action: 'archive_process',
      }, error as Error);
    } finally {
      if (lock) {
        await lock.release();
      }
    }
  }
}
