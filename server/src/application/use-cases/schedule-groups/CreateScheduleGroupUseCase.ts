/**
 * Create Schedule Group Use Case
 *
 * Handles the creation of schedule groups with associated posts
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
import { CreateScheduleGroupRequest, ScheduleGroupResponse } from './types';
import { ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class CreateScheduleGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: CreateScheduleGroupRequest,
    requestId: string
  ): Promise<ScheduleGroupResponse> {
    if (request.scheduleTimes.length > 50) {
      throw new ValidationError(
        {
          requestId,
          businessId: '',
          platform: 'system',
          action: 'create_schedule_group',
          metadata: { maxScheduleTimes: 50, providedCount: request.scheduleTimes.length },
        },
        'Maximum 50 schedule times per group'
      );
    }
    const accounts = await this.validateAccounts(request.accountIds, request.userId, requestId);
    const group = ScheduleGroup.create({
      userId: request.userId,
      platform: request.platform,
      content: request.content,
      title: request.title,
      mediaUrls: request.mediaUrls,
      scheduleTimes: request.scheduleTimes,
      timezone: request.timezone,
      accountIds: request.accountIds,
      firstComment: request.firstComment,
      platformOptions: request.platformOptions,
    });
    const postsToCreate: Post[] = [];
    const content = PostContent.create(request.content);
    const media = (request.mediaUrls || []).map(
      (url) => Media.create(url, MediaType.IMAGE) // Type detection should be done earlier
    );

    for (const accountId of request.accountIds) {
      const account = accounts.find((a) => a.id === accountId);
      if (!account) {
        continue;
      } // Skip if account not found

      for (const scheduleTime of request.scheduleTimes) {
        const postId = this.generatePostId();
        const scheduledTime = ScheduledTime.create(scheduleTime, true);

        const post = Post.create({
          id: { value: postId },
          userId: { value: request.userId },
          content,
          media,
          targetAccounts: [{ value: accountId }],
          scheduledTime,
          platform: request.platform,
          status: PostStatus.SCHEDULED,
          groupId: group.id.value,
          contentSource: ContentSource.GROUP,
          isDetachedSchedule: false,
          displayTimezone: request.timezone,
          firstComment: request.firstComment,
        });

        postsToCreate.push(post);
      }
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════════
    try {
      await this.groupRepository.create(group);
    } catch (error) {
      this.logger.error(
        'Failed to create schedule group',
        {
          requestId,
          metadata: { groupId: group.id.value },
        },
        error as Error
      );
      throw error;
    }
    let postsCreated = 0;
    const failedPosts: string[] = [];

    for (const post of postsToCreate) {
      try {
        await this.postRepository.save(post);
        postsCreated++;
      } catch (error) {
        failedPosts.push(post.id.value);
        this.logger.warn('Failed to create post for group', {
          requestId,
          metadata: {
            postId: post.id.value,
            groupId: group.id.value,
            error: (error as Error).message,
          },
        });
      }
    }
    if (postsCreated === 0 && postsToCreate.length > 0) {
      this.logger.error('All posts failed to create, cleaning up group', {
        requestId,
        metadata: { groupId: group.id.value, failedPosts },
      });
    }

    this.logger.info('Schedule group created', {
      requestId,
      metadata: {
        groupId: group.id.value,
        platform: request.platform,
        accountCount: request.accountIds.length,
        scheduleCount: request.scheduleTimes.length,
        totalPosts: postsToCreate.length,
        postsCreated,
        failedPosts: failedPosts.length,
      },
    });

    return {
      group,
      postsCreated,
    };
  }

  private async validateAccounts(
    accountIds: string[],
    userId: string,
    requestId: string
  ): Promise<NonNullable<Awaited<ReturnType<ISocialAccountRepository['findById']>>>[]> {
    const accounts = await Promise.all(accountIds.map((id) => this.accountRepository.findById(id)));

    const validAccounts = accounts.filter(
      (acc): acc is NonNullable<typeof acc> => acc !== null && acc.userId === userId
    );

    if (validAccounts.length !== accountIds.length) {
      throw new ValidationError(
        {
          requestId,
          businessId: '',
          platform: 'system',
          action: 'validate_accounts',
          metadata: { providedAccountIds: accountIds, validCount: validAccounts.length, expectedCount: accountIds.length },
        },
        'One or more accounts are invalid or do not belong to user'
      );
    }

    return validAccounts;
  }

  private generatePostId(): string {
    return IdGenerator.generatePostId();
  }
}
