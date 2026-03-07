/**
 * Recalculate Group Status Use Case
 *
 * Handles automatic recalculation of schedule group status based on post statuses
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
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class RecalculateGroupStatusUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(groupId: string, requestId: string): Promise<GroupStatus> {
    const id: ScheduleGroupId = { value: groupId };

    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Schedule group ${groupId} not found`,
        context: {
          requestId,
          businessId: '',
          platform: 'system',
          action: 'recalculate_group_status',
          metadata: { groupId },
        },
        isRecoverable: false,
      });
    }
    const statusCounts = await this.postRepository.countPostsByStatus(groupId);
    const newStatus = this.calculateStatus(statusCounts);

    if (newStatus !== group.status) {
      await this.groupRepository.updateStatus(id, newStatus);

      this.logger.info('Group status recalculated', {
        requestId,
        metadata: {
          groupId,
          oldStatus: group.status,
          newStatus,
          statusCounts,
        },
      });
    }

    return newStatus;
  }

  private calculateStatus(counts: Record<PostStatus, number>): GroupStatus {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    if (total === 0) {
      return GroupStatus.COMPLETED;
    }

    const hasActive =
      (counts[PostStatus.SCHEDULED] || 0) + (counts[PostStatus.PUBLISHING] || 0) > 0;

    const hasProblems = (counts[PostStatus.FAILED] || 0) + (counts[PostStatus.WARNING] || 0) > 0;

    if (!hasActive && !hasProblems) {
      return GroupStatus.COMPLETED;
    }

    if (hasProblems) {
      return GroupStatus.PARTIAL;
    }

    return GroupStatus.ACTIVE;
  }

  /**
   * Called after post publish success/fail to update group status
   * Also marks the corresponding schedule time as published to prevent duplicates
   */
  async onPostStatusChange(post: Post, requestId: string): Promise<void> {
    if (!post.groupId) {
      return;
    }

    const groupId: ScheduleGroupId = { value: post.groupId };
    const group = await this.groupRepository.findById(groupId);

    if (!group) {
      this.logger.warn('Group not found for post status change', {
        requestId,
        metadata: { groupId: post.groupId, postId: post.id.value },
      });
      return;
    }

    // Mark schedule time as published if post was successfully published
    if (post.status === PostStatus.PUBLISHED && post.scheduledTime) {
      try {
        // Get accountId from post's targetAccounts
        const accountId = post.targetAccounts[0]?.value;
        // Get platformPostId from post's platformIds
        const platformPostId = post.platformIds
          ? post.platformIds instanceof Map
            ? Array.from(post.platformIds.values())[0]
            : Object.values(post.platformIds)[0]
          : post.id.value;

        if (accountId) {
          const updatedGroup = group.markTimePublished(
            post.scheduledTime.value,
            accountId,
            String(platformPostId || post.id.value)
          );

          // Check if all times are completed after this update
          const finalGroup = updatedGroup.isAllTimesCompleted()
            ? updatedGroup.markCompleted()
            : updatedGroup;

          await this.groupRepository.update(finalGroup);

          this.logger.info('Marked schedule time as published', {
            requestId,
            metadata: {
              groupId: post.groupId,
              postId: post.id.value,
              scheduledTime: post.scheduledTime.value.toISOString(),
              accountId,
              allCompleted: finalGroup.isAllTimesCompleted(),
            },
          });
        }
      } catch (error) {
        this.logger.warn('Failed to mark schedule time as published', {
          requestId,
          metadata: {
            groupId: post.groupId,
            postId: post.id.value,
            error: (error as Error).message,
          },
        });
      }
    }

    // Still recalculate overall group status
    await this.execute(post.groupId, requestId);
  }
}
