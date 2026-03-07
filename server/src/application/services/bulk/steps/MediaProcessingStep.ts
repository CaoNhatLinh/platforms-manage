import { ILogger } from '../../../../domain/ports/ILogger';
import { BulkMediaProcessor } from '../BulkMediaProcessor';
import { BulkProgressTracker } from '../BulkProgressTracker';
import { IBulkProcessingStep, BulkProcessingContext } from '../pipeline/types';

export class MediaProcessingStep implements IBulkProcessingStep {
  readonly name = 'MediaProcessingStep';

  constructor(
    private readonly mediaProcessor: BulkMediaProcessor,
    private readonly progressTracker: BulkProgressTracker,
    private readonly logger: ILogger
  ) { }

  async execute(context: BulkProcessingContext): Promise<void> {
    const localFilePaths: string[] = [];

    try {
      this.mediaProcessor.clearCaches();

      const allItems = [
        ...context.expandedPosts.map((i) => ({ item: i, type: 'post' })),
        ...context.expandedReels.map((i) => ({ item: i, type: 'reel' })),
        ...context.expandedStories.map((i) => ({ item: i, type: 'story' })),
      ];

      for (const { item, type } of allItems) {
        const configData = context.accountConfigs.get(item.clientId);
        if (!configData) {
          continue;
        }

        const { hasMedia, hasAnyPlatformEditData, configs } = configData;

        const hasAnyPlatformMediaOverride = Array.from(configs.values()).some(
          (config) => config.media !== item.media
        );

        const mediaToProcess = type === 'reel' ? [item.media] : item.media;

        const hasLocalFiles = this.hasLocalFiles(mediaToProcess);

        if (hasLocalFiles && Array.isArray(mediaToProcess)) {
          mediaToProcess.forEach((m) => {
            if (typeof m === 'string' && m.startsWith('file://')) {
              localFilePaths.push(m.replace('file://', ''));
            } else if (m && typeof m === 'object' && m.url && m.url.startsWith('file://')) {
              localFilePaths.push(m.url.replace('file://', ''));
              if (m.url_filePath) {
                localFilePaths.push(m.url_filePath);
              }
            }
          });
        }

        if (
          (hasMedia && !hasAnyPlatformEditData && !hasAnyPlatformMediaOverride) ||
          hasLocalFiles
        ) {
          const originalMediaRef = item.media;

          try {
            if (context.taskId) {
              await this.progressTracker.updateProgressMessage(context.taskId, `Processing media for ${type}...`);
            }

            const globalProcessedMedia = await this.mediaProcessor.processAndUploadMedia(
              mediaToProcess,
              context.userId,
              undefined,
              async (curr: number, tot: number, message?: string) => {
                const mediaProgressIncrement = (curr / tot) * 0.5;
                const progressMessage = message || `Processing media for ${type} (${curr}/${tot})`;

                this.logger.debug(`MediaProcessingStep: ${progressMessage}`, {
                  userId: context.userId,
                  action: 'media_processing',
                  metadata: {
                    itemId: item.id,
                    current: curr,
                    total: tot,
                    progress: `${curr}/${tot}`,
                  },
                });

                if (context.taskId) {
                  await this.progressTracker.updateProgressMessage(context.taskId, progressMessage);
                  if (curr > 0) {
                    await this.progressTracker.updateProcessedItemsIncrement(context.taskId, mediaProgressIncrement);
                  }
                }
              }
            );

            if (globalProcessedMedia && globalProcessedMedia.length > 0) {
              const processedResult =
                type === 'reel' ? globalProcessedMedia[0] : globalProcessedMedia;
              item.media = processedResult;

              this.logger.info(`[MediaProcessingStep] Updated ${type} media`, {
                userId: context.userId,
                metadata: {
                  itemId: item.id,
                  originalMediaCount: mediaToProcess.length,
                  processedMediaCount: globalProcessedMedia.length,
                  firstOriginalUrl: Array.isArray(mediaToProcess) && mediaToProcess[0]?.url?.substring(0, 80),
                  firstProcessedUrl: globalProcessedMedia[0]?.url?.substring(0, 80),
                  processedResultType: Array.isArray(processedResult) ? 'array' : 'object'
                }
              });

              for (const config of configs.values()) {
                if (config.media) {
                  if (Array.isArray(config.media)) {
                    config.media = config.media.map((m: any) => {
                      const matchIndex = Array.isArray(mediaToProcess)
                        ? mediaToProcess.findIndex(
                          (orig: any) =>
                            (typeof orig === 'string' &&
                              (orig === m ||
                                (typeof m === 'string' && orig === m) ||
                                (m.url && orig === m.url))) ||
                            (typeof orig === 'object' &&
                              (orig === m ||
                                (m.url && orig.url === m.url) ||
                                (m.url_filePath && orig.url_filePath === m.url_filePath)))
                        )
                        : -1;

                      if (matchIndex !== -1 && globalProcessedMedia && globalProcessedMedia[matchIndex]) {
                        return globalProcessedMedia[matchIndex];
                      }
                      return m;
                    });
                  } else if (config.media === originalMediaRef) {
                    config.media = processedResult;
                  }
                }
              }

              if (context.taskId) {
                await this.progressTracker.updateProgressMessage(context.taskId, `Media processing completed for ${type}`);
              }
            }
          } catch (err) {
            this.logger.error(
              `Failed to process media for ${type}`,
              {
                userId: context.userId,
                action: 'media_processing',
                metadata: {
                  itemId: item.id,
                  clientId: item.clientId,
                  error: err instanceof Error ? err.message : String(err),
                },
              },
              err instanceof Error ? err : undefined
            );
            throw err;
          }
        }
      }
    } finally {
      if (localFilePaths.length > 0) {
        await this.mediaProcessor.cleanupLocalFiles(localFilePaths);
      }
    }
  }

  private hasLocalFiles(media: any[]): boolean {
    if (!Array.isArray(media)) return false;
    return media.some((item) => {
      if (typeof item === 'string' && item.startsWith('file://')) return true;
      if (
        item &&
        typeof item === 'object' &&
        item.url &&
        typeof item.url === 'string' &&
        item.url.startsWith('file://')
      )
        return true;
      return false;
    });
  }
}
