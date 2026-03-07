/**
 * Update Timezone Use Case
 *
 * Handles updating the timezone for a schedule group and its associated posts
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
import { UpdateTimezoneRequest } from './types';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class UpdateTimezoneUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: UpdateTimezoneRequest,
    userId: string,
    requestId: string
  ): Promise<{
    group: ScheduleGroup;
    postsUpdated: number;
  }> {
    const id: ScheduleGroupId = { value: request.groupId };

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
          action: 'update_timezone',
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
          action: 'update_timezone',
          metadata: { groupId: request.groupId, groupOwnerId: group.userId },
        },
        isRecoverable: false,
      });
    }
    const updatedGroup = group.withUpdates({ timezone: request.timezone });
    await this.groupRepository.update(updatedGroup);
    const postsUpdated = await this.postRepository.updateGroupPostsStructural(
      request.groupId,
      { timezone: request.timezone },
      { excludeStatuses: [PostStatus.PUBLISHED, PostStatus.PUBLISHING] }
    );

    this.logger.info('Schedule group timezone updated', {
      requestId,
      metadata: {
        groupId: request.groupId,
        timezone: request.timezone,
        postsUpdated,
      },
    });

    return { group: updatedGroup, postsUpdated };
  }
}
