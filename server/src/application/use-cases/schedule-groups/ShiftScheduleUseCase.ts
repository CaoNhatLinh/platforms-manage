/**
 * Shift Schedule Use Case
 *
 * Handles shifting the schedule times for all pending posts in a schedule group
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
import { ShiftScheduleRequest } from './types';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class ShiftScheduleUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: ShiftScheduleRequest,
    userId: string,
    requestId: string
  ): Promise<{
    group: ScheduleGroup;
    postsUpdated: number;
  }> {
    const id: ScheduleGroupId = { value: request.groupId };
    const hasPublishing = await this.postRepository.hasPublishingPosts(request.groupId);
    if (hasPublishing) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'shift_schedule',
          metadata: { groupId: request.groupId, offsetMinutes: request.offsetMinutes },
        },
        'Cannot shift schedule: one or more posts are currently publishing'
      );
    }

    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Schedule group ${request.groupId} not found`,
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'shift_schedule',
          metadata: { groupId: request.groupId },
        },
        isRecoverable: false,
      });
    }

    if (group.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized: group belongs to another user',
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'shift_schedule',
          metadata: { groupId: request.groupId, groupOwnerId: group.userId },
        },
        isRecoverable: false,
      });
    }
    // Shift only pending times
    const shiftedTimes = group.scheduleTimes
      .filter((entry) => entry.status === 'pending')
      .map((entry) => new Date(entry.time.getTime() + request.offsetMinutes * 60 * 1000));
    const updatedGroup = group.updateScheduleTimes(shiftedTimes);
    await this.groupRepository.update(updatedGroup);
    const postsUpdated = await this.postRepository.updateGroupPostsStructural(
      request.groupId,
      {},
      {
        scheduleTimeOffset: request.offsetMinutes,
        excludeStatuses: [PostStatus.PUBLISHED, PostStatus.PUBLISHING],
      }
    );

    this.logger.info('Schedule group times shifted', {
      requestId,
      metadata: {
        groupId: request.groupId,
        offsetMinutes: request.offsetMinutes,
        postsUpdated,
      },
    });

    return { group: updatedGroup, postsUpdated };
  }
}
