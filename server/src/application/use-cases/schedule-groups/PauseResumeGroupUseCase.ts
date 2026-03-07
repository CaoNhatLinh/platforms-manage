/**
 * Pause Resume Group Use Case
 *
 * Handles pausing and resuming schedule groups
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

export class PauseResumeGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async pause(groupId: string, requestId: string): Promise<ScheduleGroup> {
    const id: ScheduleGroupId = { value: groupId };
    const hasPublishing = await this.postRepository.hasPublishingPosts(groupId);
    if (hasPublishing) {
      throw new ValidationError(
        {
          requestId,
          businessId: '',
          platform: 'system',
          action: 'pause_group',
          metadata: { groupId },
        },
        'Cannot pause group: one or more posts are currently publishing'
      );
    }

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
          action: 'pause_group',
          metadata: { groupId },
        },
        isRecoverable: false,
      });
    }
    const pausedGroup = group.pause();
    await this.groupRepository.update(pausedGroup);
    const postsUpdated = await this.postRepository.updateGroupPostsStatus(
      groupId,
      PostStatus.SCHEDULED,
      PostStatus.PAUSED
    );

    this.logger.info('Schedule group paused', {
      requestId,
      metadata: { groupId, postsUpdated },
    });

    return pausedGroup;
  }

  async resume(groupId: string, requestId: string): Promise<ScheduleGroup> {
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
          action: 'resume_group',
          metadata: { groupId },
        },
        isRecoverable: false,
      });
    }
    const resumedGroup = group.resume();
    await this.groupRepository.update(resumedGroup);
    const postsUpdated = await this.postRepository.updateGroupPostsStatus(
      groupId,
      PostStatus.PAUSED,
      PostStatus.SCHEDULED
    );

    this.logger.info('Schedule group resumed', {
      requestId,
      metadata: { groupId, postsUpdated },
    });

    return resumedGroup;
  }
}
