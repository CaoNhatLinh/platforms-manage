import { AddAccountToGroupUseCase } from '../application/use-cases/schedule-groups/AccountManagementUseCases';
import { AddAccountRequest } from '../application/use-cases/schedule-groups/types';
import { ScheduleGroup, ScheduleGroupId, GroupStatus } from '../domain/entities/ScheduleGroup';
import { Post, PostStatus } from '../domain/entities/Post';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('AddAccountToGroupUseCase', () => {
  let useCase: AddAccountToGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      findByFilter: jest.fn(),
      findByUserId: jest.fn(),
      findByUserAndPlatform: jest.fn(),
      softDelete: jest.fn(),
      restore: jest.fn(),
      hardDelete: jest.fn(),
      cleanupExpiredGroups: jest.fn(),
      findExpiredSoftDeleted: jest.fn(),
      updateStatus: jest.fn(),
      findGroupsNeedingStatusUpdate: jest.fn(),
      getCurrentVersion: jest.fn(),
      count: jest.fn(),
      hasPublishingPosts: jest.fn(),
    } as any;

    mockPostRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findByDateRange: jest.fn(),
      findPosts: jest.fn(),
      findPublishedPostsForAnalysis: jest.fn(),
      updateStatus: jest.fn(),
      findDueScheduledPosts: jest.fn(),
      delete: jest.fn(),
      tryIncrementPublishAttempts: jest.fn(),
      findByParentId: jest.fn(),
      findByGroupId: jest.fn(),
      findByGroupFilter: jest.fn(),
      updateGroupPosts: jest.fn(),
      updateGroupPostsStatus: jest.fn(),
      updateGroupPostsStructural: jest.fn(),
      softDeleteGroupAccountPosts: jest.fn(),
      softDeleteGroupPosts: jest.fn(),
      hardDeleteGroupPosts: jest.fn(),
      hasPublishingPosts: jest.fn(),
      countPostsByStatus: jest.fn(),
      restoreGroupPosts: jest.fn(),
      cleanupExpiredPosts: jest.fn(),
      findStuckPublishingPosts: jest.fn(),
      recoverStuckPublishingPosts: jest.fn(),
      update: jest.fn(),
    } as any;

    mockAccountRepository = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findByProviderAndId: jest.fn(),
      findByPlatformAndUser: jest.fn(),
      countByUserId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as any;

    mockLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
      debug: jest.fn(),
    } as any;

    useCase = new AddAccountToGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockAccountRepository,
      mockLogger
    );
  });

  describe('TC-250: Add 1 account vào group', () => {
    it('should add one account to group and create future posts', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const accountId = 'account-new';
      const request: AddAccountRequest = {
        groupId,
        userId,
        accountId
      };

      const futureTime1 = new Date();
      futureTime1.setHours(futureTime1.getHours() + 1);
      const futureTime2 = new Date();
      futureTime2.setHours(futureTime2.getHours() + 2);

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Group content',
        scheduleTimes: [futureTime1, futureTime2],
        accountIds: ['account-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockAccountRepository.findById.mockResolvedValue({
        id: accountId,
        provider: 'facebook',
        userId: userId
      } as any);
      mockPostRepository.save.mockResolvedValue(undefined);
      mockGroupRepository.update.mockResolvedValue(undefined);

      const result = await useCase.execute(request, 'request-add');

      expect(result.group.accountIds).toContain(accountId);
      expect(result.postsCreated).toBe(2);
      expect(mockPostRepository.save).toHaveBeenCalledTimes(4); // 2 in batch, 2 individual (re-save is in code) 
      // Actually code has:
      // const savePromises = postsToCreate.map(post => this.postRepository.save(post));
      // await Promise.all(savePromises);
      // ...
      // for (const post of postsToCreate) {
      //   await this.postRepository.save(post);
      // }
      // So 2 * 2 = 4
    });
  });

  describe('TC-251: Add account khi không còn future times', () => {
    it('should reject when no future times available', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const accountId = 'account-new';
      const request: AddAccountRequest = {
        groupId,
        userId,
        accountId
      };

      const pastTime = new Date();
      pastTime.setHours(pastTime.getHours() - 1);

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Group content',
        scheduleTimes: [pastTime],
        accountIds: ['account-1'],
        timezone: 'UTC'
      });

      // Need to tweak mockGroup because factory sets status to pending
      // And useCase checks futureTimes = group.getPendingScheduleTimes().filter((entry) => entry.time > now);

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockAccountRepository.findById.mockResolvedValue({
        id: accountId,
        provider: 'facebook',
        userId: userId
      } as any);

      await expect(useCase.execute(request, 'request-no-future'))
        .rejects
        .toThrow('No future schedule times available in this group');
    });
  });

  describe('TC-252: Add account wrong platform', () => {
    it('should reject when account platform does not match group platform', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const accountId = 'account-new';
      const request: AddAccountRequest = {
        groupId,
        userId,
        accountId
      };

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'group content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-existing'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockAccountRepository.findById.mockResolvedValue({
        id: accountId,
        provider: 'instagram', // Wrong platform
        userId: userId
      } as any);

      await expect(useCase.execute(request, 'request-wrong-platform'))
        .rejects
        .toThrow(/does not match group platform/);
    });
  });
});
