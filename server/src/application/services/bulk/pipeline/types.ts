import { PublishTask } from '@application/services/bulk/BulkPublishExecutor';
import { PlatformSpecificConfig } from '@application/services/bulk/BulkValidationService';
import {
  BulkContentRequest,
  BulkContentResult,
  BulkItemResult,
} from '@domain/entities/BulkContent';

// ═══════════════════════════════════════════════════════════════════════
// SAGA COMPENSTATION
// ═══════════════════════════════════════════════════════════════════════
export interface CompensationStep {
  type: 'DELETE_POST' | 'DELETE_GROUP';
  id: string;
  itemId: string; // Track which item this compensation is for
  timestamp: Date;
}

/**
 * Track state of each item for partial rollback
 * If an item fails publishing, we can rollback ONLY that item's posts
 */
export interface ItemExecutionState {
  itemId: string;
  createdPostIds: string[]; // Posts created for this item (for rollback)
  createdGroupId?: string; // Schedule group created (for rollback)
  hasStartedPublishing: boolean; // If true, don't rollback on publish failures
  allAccountsSucceeded: boolean; // Track if all accounts succeeded
}

// ═══════════════════════════════════════════════════════════════════════
// PIPELINE CONTEXT
// ═══════════════════════════════════════════════════════════════════════
export interface BulkProcessingContext {
  // Input
  request: BulkContentRequest;
  taskId?: string;
  userId: string;

  // Output / Accumulator
  result: BulkContentResult;

  // Progress counters for incremental updates
  mediaProcessedCount: number;
  publishCompletedCount: number;

  // Intermediate State
  expandedPosts: any[]; // Extended type with expanded schedule
  expandedReels: any[];
  expandedStories: any[];

  // Account Resolution Cache (itemId -> { accountConfig, categories })
  accountConfigs: Map<
    string,
    {
      configs: Map<any, PlatformSpecificConfig>;
      immediate: Map<any, PlatformSpecificConfig>;
      draft: Map<any, PlatformSpecificConfig>;
      scheduled: Map<any, PlatformSpecificConfig>;
      hasMedia: boolean;
      hasAnyPlatformEditData: boolean;
    }
  >;

  // Saga State
  compensationStack: CompensationStep[];
  itemStates: Map<string, ItemExecutionState>;

  // AccountId -> dbPostId mapping for task creation
  // Outer key: itemId, Inner key: accountId
  accountPostIds: Map<string, Map<string, string>>;

  // Execution State
  tasks: PublishTask[]; // PublishTask[] - strict typing to avoid any
}

// ═══════════════════════════════════════════════════════════════════════
// STEP INTERFACE
// ═══════════════════════════════════════════════════════════════════════
export interface IBulkProcessingStep {
  name: string;
  execute(context: BulkProcessingContext): Promise<void>;

  // Returns true if this step should be skipped based on context state
  shouldSkip?(context: BulkProcessingContext): boolean;
}
