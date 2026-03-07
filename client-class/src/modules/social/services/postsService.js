/**
 * Backward-compatible barrel — re-exports all domain sub-services
 * as a single `postsService` object so existing consumers don't break.
 *
 * New code should import from the specific sub-service instead:
 *   import { postQueryService } from './postQueryService';
 *   import { scheduledPostService } from './scheduledPostService';
 *   import { draftService } from './draftService';
 *   import { bulkTaskService } from './bulkTaskService';
 *   import { postLifecycleService } from './postLifecycleService';
 */
import { postQueryService } from './postQueryService';
import { scheduledPostService } from './scheduledPostService';
import { draftService } from './draftService';
import { bulkTaskService } from './bulkTaskService';
import { postLifecycleService } from './postLifecycleService';

export const postsService = {
    // postQueryService
    ...postQueryService,
    // scheduledPostService
    ...scheduledPostService,
    // draftService
    ...draftService,
    // bulkTaskService
    ...bulkTaskService,
    // postLifecycleService
    ...postLifecycleService,
};

// Re-export sub-services for direct access
export {
    postQueryService,
    scheduledPostService,
    draftService,
    bulkTaskService,
    postLifecycleService
};
