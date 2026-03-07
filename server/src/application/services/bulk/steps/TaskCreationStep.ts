import { ILogger } from '../../../../domain/ports/ILogger';
import { BulkPublishExecutor, PublishTask } from '../BulkPublishExecutor';
import { IBulkProcessingStep, BulkProcessingContext } from '../pipeline/types';

export class TaskCreationStep implements IBulkProcessingStep {
  readonly name = 'TaskCreationStep';

  constructor(
    private readonly publishExecutor: BulkPublishExecutor,
    private readonly logger: ILogger
  ) {}

  async execute(context: BulkProcessingContext): Promise<void> {
    const tasks: PublishTask[] = [];
    context.tasks = []; // Reset locally

    const allItems = [
      ...context.expandedPosts.map((i) => ({ item: i, type: 'post' })),
      ...context.expandedReels.map((i) => ({ item: i, type: 'reel' })),
      ...context.expandedStories.map((i) => ({ item: i, type: 'story' })),
    ];

    // Parallel task creation for all items
    const taskCreationPromises = allItems
      .filter(({ item }) => context.accountConfigs.has(item.clientId))
      .map(async ({ item, type }) => {
        const configData = context.accountConfigs.get(item.clientId)!;
        const { immediate, configs } = configData;

        // Context MUST have dbPostIds populated by PersistenceStep
        const itemPostMap = context.accountPostIds?.get(item.clientId);

        const itemTasks: PublishTask[] = [];

        // Create tasks for IMMEDIATE execution only
        // Draft and Scheduled are handled by PersistenceStep (saved to DB) and don't need immediate publishing
        for (const [account, config] of immediate.entries()) {
          const dbPostId = itemPostMap?.get(account.id);

          // If we don't have a DB ID, it means persistence failed for this specific account,
          // So we skip publishing to avoid inconsistency (or it was a hard failure caught in PersistenceStep)
          if (!dbPostId) {
            this.logger.warn(
              `Skipping task creation for item ${item.clientId} on ${account.name}: No DB Post ID found.`,
              {}
            );
            continue;
          }

          let task: PublishTask;
          if (type === 'reel') {
            task = this.publishExecutor.createReelTask(
              item,
              account,
              config,
              context.userId,
              dbPostId
            );
          } else if (type === 'story') {
            // Story needs media object
            // Logic: use config.media[0] or fallback
            const mediaArray =
              config.media && config.media.length > 0
                ? config.media
                : Array.isArray(item.media)
                  ? item.media
                  : item.media
                    ? [item.media]
                    : [];
            const media = mediaArray[0];

            if (!media) {
              this.logger.warn(`Skipping Story task for item ${item.clientId}: No media found`, {});
              continue;
            }
            task = this.publishExecutor.createStoryTask(
              item,
              media,
              account,
              config,
              context.userId,
              dbPostId
            );
          } else {
            task = this.publishExecutor.createPostTask(
              item,
              account,
              config,
              context.userId,
              dbPostId
            );
          }

          itemTasks.push(task);
        }

        return itemTasks;
      });

    // Wait for all task creation to complete
    const taskArrays = await Promise.all(taskCreationPromises);

    // Flatten all tasks into single array
    for (const itemTasks of taskArrays) {
      tasks.push(...itemTasks);
    }

    context.tasks = tasks;
    this.logger.info(`Created ${tasks.length} execution tasks`, {});
  }
}
