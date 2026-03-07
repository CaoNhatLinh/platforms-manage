import { ShiftScheduleUseCase } from '../application/use-cases/schedule-groups/ShiftScheduleUseCase';
import { ScheduleGroup } from '../domain/entities/ScheduleGroup';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('ShiftScheduleUseCase', () => {
  let useCase: ShiftScheduleUseCase;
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
      updateGroupPostsStructural: jest.fn(),
    } as any;

    mockLogger = {
      info: jest.fn(),
    } as any;

    useCase = new ShiftScheduleUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('execute', () => {
    it('should shift pending schedule times and posts', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';
      const offsetMinutes = 60;
      const originalTime = new Date(Date.now() + 3600000);
      const expectedShiftedTime = new Date(originalTime.getTime() + offsetMinutes * 60 * 1000);

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [originalTime],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);
      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.updateGroupPostsStructural.mockResolvedValue(1);

      const result = await useCase.execute({ groupId, offsetMinutes }, userId, 'req-1');

      expect(result.postsUpdated).toBe(1);
      expect(mockGroupRepository.update).toHaveBeenCalled();
      const updatedGroup = mockGroupRepository.update.mock.calls[0][0] as ScheduleGroup;
      expect(updatedGroup.scheduleTimes[0].time).toEqual(expectedShiftedTime);

      expect(mockPostRepository.updateGroupPostsStructural).toHaveBeenCalledWith(
        groupId,
        {},
        expect.objectContaining({ scheduleTimeOffset: offsetMinutes })
      );
    });

    it('should throw if group belongs to another user', async () => {
      const mockGroup = { userId: 'other-user' } as any;
      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);
      mockGroupRepository.findById.mockResolvedValue(mockGroup);

      await expect(useCase.execute({ groupId: 'g1', offsetMinutes: 10 }, 'user-123', 'req-2'))
        .rejects
        .toThrow('Unauthorized: group belongs to another user');
    });

    it('should throw if posts are publishing', async () => {
      mockPostRepository.hasPublishingPosts.mockResolvedValue(true);
      await expect(useCase.execute({ groupId: 'g1', offsetMinutes: 10 }, 'user-123', 'req-3'))
        .rejects
        .toThrow(/one or more posts are currently publishing/);
    });
  });
});
