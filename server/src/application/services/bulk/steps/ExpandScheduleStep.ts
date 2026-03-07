import { ILogger } from '@domain/ports/ILogger';

import { IBulkProcessingStep, BulkProcessingContext } from '../pipeline/types';
import { BulkContentUtils } from '../utils/BulkContentUtils';

export class ExpandScheduleStep implements IBulkProcessingStep {
  readonly name = 'ExpandScheduleStep';

  constructor(private readonly logger: ILogger) {}

  async execute(context: BulkProcessingContext): Promise<void> {
    const { request } = context;

    this.logger.info('🔵 BEFORE expandScheduleTimes', {
      metadata: {
        postsCount: request.posts?.length || 0,
        // Log simplified details
        firstPost: request.posts?.[0]
          ? {
              clientId: request.posts[0].clientId,
              scheduleTimesCount: request.posts[0].scheduleTimes?.length || 0,
              accountIdsCount: request.posts[0].accountIds?.length || 0,
            }
          : null,
      },
    });

    context.expandedPosts = BulkContentUtils.expandScheduleTimes(request.posts || []);
    context.expandedReels = BulkContentUtils.expandScheduleTimes(request.reels || []);
    context.expandedStories = BulkContentUtils.expandScheduleTimes(request.stories || []);

    this.logger.info('🟢 AFTER expandScheduleTimes', {
      metadata: {
        expandedPostsCount: context.expandedPosts.length,
        expandedReelsCount: context.expandedReels.length,
        expandedStoriesCount: context.expandedStories.length,
        expandedItems: context.expandedPosts.map((p) => ({
          clientId: p.clientId,
          scheduledTime: p.scheduledTime,
        })),
      },
    });
  }
}
