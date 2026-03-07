/**
 * Update Schedule Group Use Case
 *
 * Handles updating schedule groups and their associated posts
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
import { ValidationError, DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { UpdateScheduleGroupRequest, ScheduleGroupResponse, ConflictResponse } from './types';

export class UpdateScheduleGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: UpdateScheduleGroupRequest,
    requestId: string
  ): Promise<ScheduleGroupResponse | ConflictResponse> {
    const groupId: ScheduleGroupId = { value: request.groupId };
    const hasPublishing = await this.postRepository.hasPublishingPosts(request.groupId);
    if (hasPublishing) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Cannot update group: one or more posts are currently publishing',
        context: { requestId, businessId: 'system', platform: 'scheduling', action: 'update_group' },
        isRecoverable: true,
      });
    }

    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new ValidationError(
        { requestId, businessId: 'system', platform: 'scheduling', action: 'update_group' },
        `Schedule group ${request.groupId} not found`
      );
    }
    if (group.version !== request.expectedVersion) {
      return {
        isConflict: true,
        currentVersion: group.version,
        currentGroup: group,
        message: 'Group was modified by another session',
      };
    }
    let updatedGroup = group;

    if (request.content !== undefined) {
      updatedGroup = updatedGroup.updateContent(request.content, request.title);
    }
    if (request.mediaUrls !== undefined) {
      updatedGroup = updatedGroup.updateMedia(request.mediaUrls);
    }
    if (request.scheduleTimes !== undefined) {
      await this.handleScheduleTimeChanges(
        group,
        request.scheduleTimes,
        request.updateDetachedSchedules || false,
        requestId
      );
      updatedGroup = updatedGroup.updateScheduleTimes(request.scheduleTimes);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════════
    try {
      await this.groupRepository.update(updatedGroup);
    } catch (error) {
      if (error instanceof VersionConflictError) {
        const currentGroup = await this.groupRepository.findById(groupId);
        return {
          isConflict: true,
          currentVersion: error.actualVersion,
          currentGroup: currentGroup!,
          message: 'Concurrent modification detected. No changes were made.',
        };
      }
      throw error;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════════
    let postsUpdated = 0;
    if (request.content !== undefined || request.mediaUrls !== undefined) {
      const excludeStatuses = [PostStatus.PUBLISHED, PostStatus.PUBLISHING];
      postsUpdated = await this.postRepository.updateGroupPosts(
        request.groupId,
        {
          content: request.content,
          mediaUrls: request.mediaUrls,
          firstComment: request.firstComment,
        },
        {
          includeCustomized: request.updateAllPosts || false,
          excludeStatuses,
        }
      );
    }

    this.logger.info('Schedule group updated', {
      requestId,
      metadata: {
        groupId: request.groupId,
        postsUpdated,
      },
    });

    return {
      group: updatedGroup,
      postsUpdated,
    };
  }

  private async handleScheduleTimeChanges(
    group: ScheduleGroup,
    newTimes: Date[],
    updateDetached: boolean,
    requestId: string
  ): Promise<{ postsCreated: number; postsDeleted: number; postsModified: number }> {
    // ═══════════════════════════════════════════════════════════════════════
    // - Added times → create new posts for all accounts
    // - Removed times → soft delete posts with that scheduledTime
    // - Modified times → update existing posts' scheduledTime (NEW!)
    // ═══════════════════════════════════════════════════════════════════════

    const oldTimeStrings = new Set(group.scheduleTimes.map((entry) => entry.time.toISOString()));
    const newTimeStrings = new Set(newTimes.map((t) => t.toISOString()));
    // Extract Date[] from ScheduleTimeEntry[] for comparison
    const oldTimesAsDates = group.scheduleTimes.map((entry) => entry.time);
    const sortedOldTimes = [...oldTimesAsDates].sort((a, b) => a.getTime() - b.getTime());
    const sortedNewTimes = [...newTimes].sort((a, b) => a.getTime() - b.getTime());
    const { addedTimes, removedTimes, modifiedTimes } = this.detectTimeChanges(
      sortedOldTimes,
      sortedNewTimes,
      oldTimeStrings,
      newTimeStrings
    );

    let postsCreated = 0;
    let postsDeleted = 0;
    let postsModified = 0;

    // ─────────────────────────────────────────────
    // ─────────────────────────────────────────────
    if (modifiedTimes.length > 0) {
      const existingPosts = await this.postRepository.findByGroupFilter({
        groupId: group.id.value,
        status: PostStatus.SCHEDULED,
      });

      for (const { oldTime, newTime } of modifiedTimes) {
        const oldTimeStr = oldTime.toISOString();
        const matchingPosts = existingPosts.filter((post) => {
          if (!post.scheduledTime) {
            return false;
          }
          if (post.isDetachedSchedule && !updateDetached) {
            return false;
          }
          return post.scheduledTime.value.toISOString() === oldTimeStr;
        });

        for (const post of matchingPosts) {
          try {
            const newScheduledTime = ScheduledTime.create(newTime, true);
            const updatedPost = post.reschedule(newScheduledTime, false); // Don't detach - this is group update
            await this.postRepository.save(updatedPost);
            postsModified++;
          } catch (error) {
            this.logger.warn('Failed to update post for modified time', {
              requestId,
              metadata: {
                postId: post.id.value,
                oldTime: oldTimeStr,
                newTime: newTime.toISOString(),
              },
            });
          }
        }
      }
    }

    // ─────────────────────────────────────────────
    // ─────────────────────────────────────────────
    if (removedTimes.length > 0) {
      const now = new Date();
      const existingPosts = await this.postRepository.findByGroupFilter({
        groupId: group.id.value,
        status: PostStatus.SCHEDULED, // Only delete scheduled, not published/publishing
      });

      for (const post of existingPosts) {
        if (!post.scheduledTime) {
          continue;
        }

        const postTimeStr = post.scheduledTime.value.toISOString();
        const isRemovedTime = removedTimes.some((rt) => rt.toISOString() === postTimeStr);
        if (post.isDetachedSchedule && !updateDetached) {
          continue;
        }

        if (isRemovedTime) {
          try {
            await this.postRepository.delete(post.id);
            postsDeleted++;
          } catch (error) {
            this.logger.warn('Failed to delete post for removed time', {
              requestId,
              metadata: { postId: post.id.value, scheduledTime: postTimeStr },
            });
          }
        }
      }
    }

    // ─────────────────────────────────────────────
    // ─────────────────────────────────────────────
    if (addedTimes.length > 0) {
      const now = new Date();
      const futureAddedTimes = addedTimes.filter((t) => t > now);

      if (futureAddedTimes.length > 0) {
        const content = PostContent.create(group.content);
        const media = group.mediaUrls.map((url) => Media.create(url, MediaType.IMAGE));

        for (const accountId of group.accountIds) {
          for (const scheduleTime of futureAddedTimes) {
            const postId = IdGenerator.generatePostId();
            const scheduledTime = ScheduledTime.create(scheduleTime, true);

            const post = Post.create({
              id: { value: postId },
              userId: { value: group.userId },
              content,
              media,
              targetAccounts: [{ value: accountId }],
              scheduledTime,
              platform: group.platform,
              status: PostStatus.SCHEDULED,
              groupId: group.id.value,
              contentSource: ContentSource.GROUP,
              isDetachedSchedule: false,
              displayTimezone: group.timezone,
              firstComment: group.firstComment,
            });

            try {
              await this.postRepository.save(post);
              postsCreated++;
            } catch (error) {
              this.logger.warn('Failed to create post for new time', {
                requestId,
                metadata: { postId, scheduleTime: scheduleTime.toISOString() },
              });
            }
          }
        }
      }
    }

    this.logger.info('Schedule time changes applied', {
      requestId,
      metadata: {
        groupId: group.id.value,
        addedTimes: addedTimes.length,
        removedTimes: removedTimes.length,
        modifiedTimes: modifiedTimes.length,
        postsCreated,
        postsDeleted,
        postsModified,
      },
    });

    return { postsCreated, postsDeleted, postsModified };
  }

  /**
   * TC-240: Detect time changes with modification support
   *
   * Algorithm:
   * 1. If same count and sorted times differ only in values → treat as modifications
   * 2. Otherwise, detect pure add/remove
   * 3. Use index-based matching for modifications (position-aware)
   */
  private detectTimeChanges(
    sortedOldTimes: Date[],
    sortedNewTimes: Date[],
    oldTimeStrings: Set<string>,
    newTimeStrings: Set<string>
  ): {
    addedTimes: Date[];
    removedTimes: Date[];
    modifiedTimes: { oldTime: Date; newTime: Date }[];
  } {
    const modifiedTimes: { oldTime: Date; newTime: Date }[] = [];
    const pureAdded = sortedNewTimes.filter((t) => !oldTimeStrings.has(t.toISOString()));
    const pureRemoved = sortedOldTimes.filter((t) => !newTimeStrings.has(t.toISOString()));
    if (
      sortedOldTimes.length === sortedNewTimes.length &&
      pureAdded.length === pureRemoved.length
    ) {
      for (let i = 0; i < pureRemoved.length; i++) {
        modifiedTimes.push({
          oldTime: pureRemoved[i],
          newTime: pureAdded[i],
        });
      }
      return {
        addedTimes: [],
        removedTimes: [],
        modifiedTimes,
      };
    }
    return {
      addedTimes: pureAdded,
      removedTimes: pureRemoved,
      modifiedTimes: [],
    };
  }
}
