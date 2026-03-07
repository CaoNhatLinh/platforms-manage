import { DeleteScheduleGroupUseCase } from '../application/use-cases/schedule-groups/DeleteScheduleGroupUseCase';
import { ScheduleGroup } from '../domain/entities/ScheduleGroup';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('DeleteScheduleGroupUseCase', () => {
  let useCase: DeleteScheduleGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      hardDelete: jest.fn(),
    } as any;

    mockPostRepository = {
      hasPublishingPosts: jest.fn(),
      hardDeleteGroupPosts: jest.fn(),
      findByGroupId: jest.fn(),
    } as any;

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as any;

    useCase = new DeleteScheduleGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('execute', () => {
    const groupId = 'group-123';
    const userId = 'user-123';
    const requestId = 'req-abc';

    it('should hard delete group and posts when group exists and belongs to user', async () => {
      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.hasPublishingPosts.mockResolvedValue(false);
      mockPostRepository.hardDeleteGroupPosts.mockResolvedValue(5);

      await useCase.execute(groupId, userId, requestId);

      expect(mockPostRepository.hasPublishingPosts).toHaveBeenCalledWith(groupId);
      expect(mockPostRepository.hardDeleteGroupPosts).toHaveBeenCalledWith(groupId);
      expect(mockGroupRepository.hardDelete).toHaveBeenCalledWith({ value: groupId });
      expect(mockLogger.info).toHaveBeenCalledWith('Schedule group HARD deleted (Force Clean)', expect.any(Object));
    });

    it('should throw error if group belongs to different user', async () => {
      const mockGroup = ScheduleGroup.create({
        userId: 'other-user',
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);

      await expect(useCase.execute(groupId, userId, requestId))
        .rejects
        .toThrow('Unauthorized: Group does not belong to user');
    });

    it('should block deletion if posts are publishing', async () => {
      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.hasPublishingPosts.mockResolvedValue(true);

      await expect(useCase.execute(groupId, userId, requestId))
        .rejects
        .toThrow(/one or more posts are currently publishing/);
    });

    it('should clean up orphan posts if group does not exist but posts exist', async () => {
      mockGroupRepository.findById.mockResolvedValue(null);
      mockPostRepository.findByGroupId.mockResolvedValue([
        { userId: { value: userId } }
      ] as any);
      mockPostRepository.hardDeleteGroupPosts.mockResolvedValue(3);

      await useCase.execute(groupId, userId, requestId);

      expect(mockPostRepository.hardDeleteGroupPosts).toHaveBeenCalledWith(groupId);
      expect(mockLogger.info).toHaveBeenCalledWith('Orphan posts cleaned up (Group missing)', expect.any(Object));
    });

    it('should throw if orphan posts belong to another user', async () => {
      mockGroupRepository.findById.mockResolvedValue(null);
      mockPostRepository.findByGroupId.mockResolvedValue([
        { userId: { value: 'other-user' } }
      ] as any);

      await expect(useCase.execute(groupId, userId, requestId))
        .rejects
        .toThrow('Unauthorized: Found orphan posts but they do not belong to you');
    });
  });
});
