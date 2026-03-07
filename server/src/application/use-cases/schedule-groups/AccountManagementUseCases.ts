/**
 * Account Management Use Cases
 *
 * Handles adding and removing accounts from schedule groups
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
import { AddAccountRequest, RemoveAccountRequest } from './types';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export class AddAccountToGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: AddAccountRequest,
    requestId: string
  ): Promise<{ group: ScheduleGroup; postsCreated: number }> {
    const groupId: ScheduleGroupId = { value: request.groupId };
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Schedule group ${request.groupId} not found`,
        context: {
          requestId,
          businessId: request.groupId,
          platform: 'system',
          action: 'add_account_to_group',
          metadata: { groupId: request.groupId },
        },
        isRecoverable: false,
      });
    }
    const account = await this.accountRepository.findById(request.accountId);
    if (!account || account.userId !== request.userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Account not found or does not belong to user',
        context: {
          requestId,
          businessId: request.accountId,
          platform: 'system',
          action: 'add_account_to_group',
          metadata: { accountId: request.accountId, userId: request.userId },
        },
        isRecoverable: false,
      });
    }

    if (account.provider !== group.platform) {
      throw new ValidationError(
        {
          requestId,
          businessId: request.groupId,
          platform: 'system',
          action: 'add_account_to_group',
          metadata: { accountPlatform: account.provider, groupPlatform: group.platform, accountId: request.accountId, groupId: request.groupId },
        },
        `Account platform (${account.provider}) does not match group platform (${group.platform})`
      );
    }
    const now = new Date();
    // Filter pending times that are in the future
    const futureTimes = group.getPendingScheduleTimes().filter((entry) => entry.time > now);

    if (futureTimes.length === 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: request.groupId,
          platform: 'system',
          action: 'add_account_to_group',
          metadata: { groupId: request.groupId, totalScheduleTimes: group.getPendingScheduleTimes().length },
        },
        'No future schedule times available in this group'
      );
    }
    const content = PostContent.create(group.content);
    const media = group.mediaUrls.map((url) => Media.create(url, MediaType.IMAGE));

    const postsToCreate: Post[] = [];

    for (const entry of futureTimes) {
      const postId = IdGenerator.generatePostId();
      const scheduledTime = ScheduledTime.create(entry.time, true);

      const post = Post.create({
        id: { value: postId },
        userId: { value: request.userId },
        content,
        media,
        targetAccounts: [{ value: request.accountId }],
        scheduledTime,
        platform: group.platform,
        status: PostStatus.SCHEDULED,
        groupId: group.id.value,
        contentSource: ContentSource.GROUP,
        isDetachedSchedule: false,
        displayTimezone: group.timezone,
        firstComment: group.firstComment,
      });

      postsToCreate.push(post);
    }

    // Batch create all posts at once for better performance
    if (postsToCreate.length > 0) {
      // Parallel save all posts
      const savePromises = postsToCreate.map(post => this.postRepository.save(post));
      await Promise.all(savePromises);
    }

    const updatedGroup = group.addAccount(request.accountId);
    try {
      await this.groupRepository.update(updatedGroup);
    } catch (error) {
      if (error instanceof VersionConflictError) {
        throw new DomainError({
          code: ErrorCode.INTERNAL_ERROR,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Concurrent modification detected. Group was updated by another session. Please refresh and try again.`,
          context: {
            requestId,
            businessId: request.groupId,
            platform: 'system',
            action: 'add_account_to_group',
            metadata: { groupId: request.groupId, accountId: request.accountId },
          },
          isRecoverable: true,
        });
      }
      throw error;
    }
    for (const post of postsToCreate) {
      await this.postRepository.save(post);
    }

    this.logger.info('Account added to schedule group', {
      requestId,
      metadata: {
        groupId: request.groupId,
        accountId: request.accountId,
        futureTimesCount: futureTimes.length,
        postsCreated: postsToCreate.length,
      },
    });

    return {
      group: updatedGroup,
      postsCreated: postsToCreate.length,
    };
  }
}

export class RemoveAccountFromGroupUseCase {
  constructor(
    private readonly groupRepository: IScheduleGroupRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: RemoveAccountRequest,
    requestId: string
  ): Promise<{ group: ScheduleGroup | null; groupDeleted: boolean; postsDeleted: number }> {
    const groupId: ScheduleGroupId = { value: request.groupId };
    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Schedule group ${request.groupId} not found`,
        context: {
          requestId,
          businessId: request.groupId,
          platform: 'system',
          action: 'remove_account_from_group',
          metadata: { groupId: request.groupId },
        },
        isRecoverable: false,
      });
    }
    const accountPosts = await this.postRepository.findByGroupFilter({
      groupId: request.groupId,
      accountId: request.accountId,
      status: PostStatus.PUBLISHING,
    });

    if (accountPosts.length > 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: request.groupId,
          platform: 'system',
          action: 'remove_account_from_group',
          metadata: { groupId: request.groupId, accountId: request.accountId, publishingPostsCount: accountPosts.length },
        },
        `Cannot remove account: ${accountPosts.length} post(s) are currently publishing. Please wait until publishing completes.`
      );
    }
    const imminentThreshold = new Date(Date.now() + 60 * 1000); // 60 seconds from now
    const imminentPosts = await this.postRepository.findByGroupFilter({
      groupId: request.groupId,
      accountId: request.accountId,
      status: PostStatus.SCHEDULED,
    });
    const postsAboutToPublish = imminentPosts.filter(
      (p) => p.scheduledTime && p.scheduledTime.value <= imminentThreshold
    );

    if (postsAboutToPublish.length > 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: request.userId,
          platform: 'system',
          action: 'remove_account_from_group',
          metadata: {
            groupId: request.groupId,
            accountId: request.accountId,
            postsAboutToPublish: postsAboutToPublish.length,
          },
        },
        `Cannot remove account: ${postsAboutToPublish.length} post(s) are scheduled to publish within 60 seconds. ` +
          `Please wait until publishing completes or reschedule these posts.`
      );
    }
    const isLastAccount = group.accountIds.length === 1;
    const postsDeleted = await this.postRepository.softDeleteGroupAccountPosts(
      request.groupId,
      request.accountId,
      request.userId
    );

    if (isLastAccount) {
      const archivedGroup = group.archive(request.userId);
      await this.groupRepository.update(archivedGroup);

      this.logger.info('Last account removed, group archived', {
        requestId,
        metadata: {
          groupId: request.groupId,
          accountId: request.accountId,
          postsDeleted,
        },
      });

      return {
        group: null,
        groupDeleted: true,
        postsDeleted,
      };
    }
    const updatedGroup = group.removeAccount(request.accountId);
    await this.groupRepository.update(updatedGroup);

    this.logger.info('Account removed from schedule group', {
      requestId,
      metadata: {
        groupId: request.groupId,
        accountId: request.accountId,
        postsDeleted,
        remainingAccounts: updatedGroup.accountIds.length,
      },
    });

    return {
      group: updatedGroup,
      groupDeleted: false,
      postsDeleted,
    };
  }
}
