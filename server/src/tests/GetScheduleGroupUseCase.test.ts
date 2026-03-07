import { GetScheduleGroupUseCase } from '../application/use-cases/schedule-groups/GetScheduleGroupUseCase';
import { ScheduleGroup } from '../domain/entities/ScheduleGroup';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';

describe('GetScheduleGroupUseCase', () => {
  let useCase: GetScheduleGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findByUserAndPlatform: jest.fn(),
    } as any;

    mockPostRepository = {
      findByGroupId: jest.fn(),
      countPostsByStatus: jest.fn(),
    } as any;

    useCase = new GetScheduleGroupUseCase(
      mockGroupRepository,
      mockPostRepository
    );
  });

  describe('getById', () => {
    it('should return group with posts and status counts', async () => {
      const groupId = 'group-123';
      const userId = 'user-123';

      const mockGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.findByGroupId.mockResolvedValue([{ id: 'post-1' }] as any);
      mockPostRepository.countPostsByStatus.mockResolvedValue({ scheduled: 1 } as any);

      const result = await useCase.getById(groupId, userId);

      expect(result).not.toBeNull();
      expect(result?.group).toBe(mockGroup);
      expect(result?.posts).toHaveLength(1);
      expect(result?.statusCounts).toEqual({ scheduled: 1 });
    });

    it('should return null if group not found', async () => {
      mockGroupRepository.findById.mockResolvedValue(null);
      const result = await useCase.getById('missing', 'user-123');
      expect(result).toBeNull();
    });

    it('should return null if group belongs to another user', async () => {
      const mockGroup = ScheduleGroup.create({
        userId: 'other-user',
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });
      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      const result = await useCase.getById('group-123', 'user-123');
      expect(result).toBeNull();
    });
  });

  describe('getByUser', () => {
    it('should return all groups for a user', async () => {
      mockGroupRepository.findByUserId.mockResolvedValue([] as any);
      await useCase.getByUser('user-123');
      expect(mockGroupRepository.findByUserId).toHaveBeenCalledWith('user-123');
    });

    it('should filter by platform', async () => {
      mockGroupRepository.findByUserAndPlatform.mockResolvedValue([] as any);
      await useCase.getByUser('user-123', 'facebook');
      expect(mockGroupRepository.findByUserAndPlatform).toHaveBeenCalledWith('user-123', 'facebook');
    });
  });
});
