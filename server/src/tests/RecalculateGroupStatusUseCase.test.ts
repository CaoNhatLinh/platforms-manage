import { RecalculateGroupStatusUseCase } from '../application/use-cases/schedule-groups/RecalculateGroupStatusUseCase';
import { ScheduleGroup, GroupStatus } from '../domain/entities/ScheduleGroup';
import { Post, PostStatus } from '../domain/entities/Post';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('RecalculateGroupStatusUseCase', () => {
  let useCase: RecalculateGroupStatusUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      updateStatus: jest.fn(),
      update: jest.fn(),
    } as any;

    mockPostRepository = {
      countPostsByStatus: jest.fn(),
    } as any;

    mockLogger = {
      info: jest.fn(),
      warn: jest.fn(),
    } as any;

    useCase = new RecalculateGroupStatusUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('execute', () => {
    it('should update group status based on post counts', async () => {
      const groupId = 'group-123';
      const mockGroup = { id: { value: groupId }, status: GroupStatus.ACTIVE, userId: 'user-1' } as any;

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.countPostsByStatus.mockResolvedValue({
        [PostStatus.PUBLISHED]: 5,
        [PostStatus.SCHEDULED]: 0,
        [PostStatus.FAILED]: 0,
      } as any);

      const result = await useCase.execute(groupId, 'req-1');

      expect(result).toBe(GroupStatus.COMPLETED);
      expect(mockGroupRepository.updateStatus).toHaveBeenCalledWith({ value: groupId }, GroupStatus.COMPLETED);
    });

    it('should mark status as PARTIAL if there are failed posts', async () => {
      const groupId = 'group-123';
      const mockGroup = { id: { value: groupId }, status: GroupStatus.ACTIVE } as any;

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.countPostsByStatus.mockResolvedValue({
        [PostStatus.PUBLISHED]: 2,
        [PostStatus.SCHEDULED]: 2,
        [PostStatus.FAILED]: 1,
      } as any);

      const result = await useCase.execute(groupId, 'req-2');

      expect(result).toBe(GroupStatus.PARTIAL);
    });
  });

  describe('onPostStatusChange', () => {
    it('should mark time published when a post in group is published', async () => {
      const groupId = 'group-123';
      const scheduledTime = new Date();
      const mockPost = {
        groupId,
        status: PostStatus.PUBLISHED,
        id: { value: 'post-1' },
        scheduledTime: { value: scheduledTime },
        targetAccounts: [{ value: 'acc-1' }],
        platformIds: new Map([['acc-1', 'fb-123']])
      } as any;

      const mockGroup = ScheduleGroup.create({
        userId: 'user-1',
        platform: 'facebook',
        content: 'content',
        scheduleTimes: [scheduledTime],
        accountIds: ['acc-1'],
        timezone: 'UTC'
      });

      mockGroupRepository.findById.mockResolvedValue(mockGroup);
      mockPostRepository.countPostsByStatus.mockResolvedValue({} as any);

      await useCase.onPostStatusChange(mockPost, 'req-3');

      expect(mockGroupRepository.update).toHaveBeenCalled();
      const updatedGroup = mockGroupRepository.update.mock.calls[0][0] as ScheduleGroup;
      expect(updatedGroup.scheduleTimes[0].status).toBe('published');
    });
  });
});
