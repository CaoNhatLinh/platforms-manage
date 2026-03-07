import { UpdateScheduleGroupUseCase } from '../application/use-cases/schedule-groups/UpdateScheduleGroupUseCase';
import { ScheduleGroup } from '../domain/entities/ScheduleGroup';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('UpdateScheduleGroupUseCase', () => {
  let useCase: UpdateScheduleGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    } as any;

    mockPostRepository = {
      findByGroupId: jest.fn(),
      updateGroupPosts: jest.fn(),
      hasPublishingPosts: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    } as any;

    mockAccountRepository = {} as any;

    mockLogger = {
      info: jest.fn(),
    } as any;

    useCase = new UpdateScheduleGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('execute', () => {
    it('should update group content and propagate to posts if requested', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const request = {
        userId,
        content: 'New content',
        updateAllPosts: true,
        expectedVersion: 1
      };

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Old content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockGroupRepository.update.mockResolvedValue(undefined);
      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);
      mockPostRepository.updateGroupPosts.mockResolvedValue(5);

      const result = await useCase.execute({ groupId, ...request } as any, 'req-1');

      expect((result as any).group.content).toBe('New content');
      expect(mockPostRepository.updateGroupPosts).toHaveBeenCalled();
    });

    it('should handle schedule time modifications (TC-240)', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const oldTime = new Date(Date.now() + 3600000);
      const newTime = new Date(Date.now() + 7200000);

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [oldTime],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);

      const request = {
        userId,
        scheduleTimes: [newTime],
        updateDetachedSchedules: true,
        expectedVersion: 1
      };

      // Mock various methods called inside handleScheduleTimeChanges
      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);

      const mockPost = {
        id: { value: 'post-1' },
        scheduledTime: { value: oldTime },
        status: 'SCHEDULED',
        isDetachedSchedule: false,
        reschedule: jest.fn().mockReturnThis()
      };

      mockPostRepository.findByGroupFilter = jest.fn().mockResolvedValue([mockPost] as any);
      mockPostRepository.save.mockResolvedValue(undefined);
      mockPostRepository.delete.mockResolvedValue(undefined);

      await useCase.execute({ groupId, ...request } as any, 'req-2');

      expect(mockGroupRepository.update).toHaveBeenCalled();
      const updatedGroup = mockGroupRepository.update.mock.calls[0][0] as ScheduleGroup;
      expect(updatedGroup.scheduleTimes[0].time).toEqual(newTime);
    });
  });
});
