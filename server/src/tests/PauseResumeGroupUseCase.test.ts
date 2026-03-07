import { PauseResumeGroupUseCase } from '../application/use-cases/schedule-groups/PauseResumeGroupUseCase';
import { ScheduleGroup, GroupStatus } from '../domain/entities/ScheduleGroup';
import { PostStatus } from '../domain/entities/Post';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('PauseResumeGroupUseCase', () => {
  let useCase: PauseResumeGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as any;

    mockPostRepository = {
      hasPublishingPosts: jest.fn(),
      updateGroupPostsStatus: jest.fn(),
    } as any;

    mockLogger = {
      info: jest.fn(),
    } as any;

    useCase = new PauseResumeGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('pause', () => {
    it('should pause group and update posts', async () => {
      const groupId = 'group-123';
      const mockGroup = ScheduleGroup.create({
        userId: 'user-123',
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);
      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.updateGroupPostsStatus.mockResolvedValue(5);

      const result = await useCase.pause(groupId, 'req-1');

      expect(result.status).toBe(GroupStatus.PAUSED);
      expect(mockPostRepository.updateGroupPostsStatus).toHaveBeenCalledWith(
        groupId,
        PostStatus.SCHEDULED,
        PostStatus.PAUSED
      );
    });

    it('should throw if posts are publishing', async () => {
      mockPostRepository.hasPublishingPosts.mockResolvedValue(true);
      await expect(useCase.pause('group-123', 'req-1'))
        .rejects
        .toThrow(/one or more posts are currently publishing/);
    });
  });

  describe('resume', () => {
    it('should resume group and update posts', async () => {
      const groupId = 'group-123';
      const mockGroup = ScheduleGroup.create({
        userId: 'user-123',
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      }).pause(); // Start as paused

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.updateGroupPostsStatus.mockResolvedValue(5);

      const result = await useCase.resume(groupId, 'req-2');

      expect(result.status).toBe(GroupStatus.ACTIVE);
      expect(mockPostRepository.updateGroupPostsStatus).toHaveBeenCalledWith(
        groupId,
        PostStatus.PAUSED,
        PostStatus.SCHEDULED
      );
    });
  });
});
