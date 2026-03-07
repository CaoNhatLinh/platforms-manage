/**
 * Delete Schedule Group Use Case
 *
 * Handles hard deletion of schedule groups and cleanup of associated posts
 */

import {
  Post,
  PostId,
  UserId,
  AccountId,
  PostStatus,
  ContentSource,
} from '../../../domain/entities/Post';
import {
  ScheduleGroup,
  ScheduleGroupId,
  GroupStatus,
  GROUP_CONSTRAINTS,
} from '../../../domain/entities/ScheduleGroup';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository, GroupPostFilter } from '../../../domain/ports/IPostRepository';
import {
  IScheduleGroupRepository,
  VersionConflictError,
} from '../../../domain/ports/IScheduleGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { Media, MediaType } from '../../../domain/value-objects/Media';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { ScheduledTime } from '../../../domain/value-objects/ScheduledTime';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export class DeleteScheduleGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(groupId: string, userId: string, requestId: string): Promise<void> {
    const id: ScheduleGroupId = { value: groupId };

    // 1. Try to find the group (including soft-deleted)
    const group = await this.groupRepository.findById(id, true);

    if (group) {
      // -------------------------------------------------------------------------
      // CASE A: Group exists (Active or Soft-Deleted)
      // -------------------------------------------------------------------------
      if (group.userId !== userId) {
        throw new DomainError({
          code: ErrorCode.UNAUTHORIZED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: 'Unauthorized: Group does not belong to user',
          context: {
            requestId,
            businessId: groupId,
            platform: 'system',
            action: 'delete_schedule_group',
            metadata: { groupId, userId, groupOwnerId: group.userId },
          },
          isRecoverable: false,
        });
      }

      // Check for publishing posts (BLOCKING)
      const hasPublishing = await this.postRepository.hasPublishingPosts(groupId);
      if (hasPublishing) {
        throw new ValidationError(
          {
            requestId,
            businessId: groupId,
            platform: 'system',
            action: 'delete_schedule_group',
            metadata: { groupId },
          },
          'Cannot delete group: one or more posts are currently publishing. Please wait until publishing completes.'
        );
      }

      // Force Hard Delete Posts
      const postsDeletedCount = await this.postRepository.hardDeleteGroupPosts(groupId);

      // Force Hard Delete Group
      await this.groupRepository.hardDelete(id);

      this.logger.info('Schedule group HARD deleted (Force Clean)', {
        requestId,
        metadata: {
          groupId,
          userId,
          postsDeletedCount,
        },
      });
      return;
    }

    // -------------------------------------------------------------------------
    // CASE B: Group missing (Orphan Scenario / "Zombies")
    // -------------------------------------------------------------------------
    // The group entity is gone, but posts might persist (as seen by user).
    // We must clean them up, but first verify ownership to prevent unauthorized deletes.

    const orphans = await this.postRepository.findByGroupId(groupId, true); // true = includeDeleted

    if (orphans.length > 0) {
      // Verify ownership using the first post found
      // (All posts in a group must belong to the same user)
      if (orphans[0].userId.value !== userId) {
        this.logger.warn('Unauthorized attempt to delete orphan posts', {
          requestId,
          metadata: { groupId, userId, actualOwner: orphans[0].userId.value },
        });
        // Return silently or throw? Throwing is safer for API feedback.
        throw new DomainError({
          code: ErrorCode.UNAUTHORIZED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: 'Unauthorized: Found orphan posts but they do not belong to you',
          context: {
            requestId,
            businessId: groupId,
            platform: 'system',
            action: 'delete_schedule_group',
            metadata: { groupId, userId, actualOwner: orphans[0].userId.value },
          },
          isRecoverable: false,
        });
      }

      const postsDeletedCount = await this.postRepository.hardDeleteGroupPosts(groupId);

      this.logger.info('Orphan posts cleaned up (Group missing)', {
        requestId,
        metadata: {
          groupId,
          userId,
          postsDeletedCount,
          note: 'Group entity was missing, but posts were found and deleted',
        },
      });
    } else {
      // Truly clean - nothing to do
      this.logger.info('Group already fully deleted (No group, no posts)', {
        requestId,
        metadata: { groupId },
      });
    }
  }
}
