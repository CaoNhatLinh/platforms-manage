/**
 * Get Schedule Group Use Case
 *
 * Handles retrieving schedule groups and their associated data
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

export class GetScheduleGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository
  ) {}

  async getById(
    groupId: string,
    userId: string
  ): Promise<{
    group: ScheduleGroup;
    posts: Post[];
    statusCounts: Record<PostStatus, number>;
  } | null> {
    const id: ScheduleGroupId = { value: groupId };
    const group = await this.groupRepository.findById(id);

    if (!group || group.userId !== userId) {
      return null;
    }

    const posts = await this.postRepository.findByGroupId(groupId);
    const statusCounts = await this.postRepository.countPostsByStatus(groupId);

    return { group, posts, statusCounts };
  }

  async getByUser(userId: string, platform?: string): Promise<ScheduleGroup[]> {
    if (platform) {
      return this.groupRepository.findByUserAndPlatform(userId, platform);
    }
    return this.groupRepository.findByUserId(userId);
  }
}
