import { DuplicateScheduleGroupUseCase } from '../application/use-cases/schedule-groups/DuplicateScheduleGroupUseCase';
import { ScheduleGroup, GroupStatus } from '../domain/entities/ScheduleGroup';
import { Post, PostStatus } from '../domain/entities/Post';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('DuplicateScheduleGroupUseCase', () => {
  let useCase: DuplicateScheduleGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      findById: jest.fn(),
      create: jest.fn(),
    } as any;

    mockPostRepository = {
      findByGroupId: jest.fn(),
      save: jest.fn(),
    } as any;

    mockLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
    } as any;

    useCase = new DuplicateScheduleGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockLogger
    );
  });

  describe('TC-310: Duplicate group (basic)', () => {
    it('should create duplicate group with new ID', async () => {
      const originalGroupId = 'group-123';
      const userId = 'user-123';

      const originalGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Original group',
        mediaUrls: ['image1.jpg'],
        scheduleTimes: [new Date()],
        accountIds: ['account-1', 'account-2'],
        timezone: 'UTC',
        id: { value: originalGroupId }
      } as any);

      mockGroupRepository.findById.mockResolvedValue(originalGroup);
      mockPostRepository.findByGroupId.mockResolvedValue([]);
      mockGroupRepository.create.mockResolvedValue(undefined as any);

      const result = await useCase.execute(originalGroupId, userId, 'req-duplicate');

      expect(mockGroupRepository.create).toHaveBeenCalled();
      const createdGroup = mockGroupRepository.create.mock.calls[0][0];
      expect(createdGroup.userId).toBe(userId);
      expect(createdGroup.content).toBe('Original group');
      expect(createdGroup.mediaUrls).toEqual(['image1.jpg']);
      expect(createdGroup.status).toBe(GroupStatus.PAUSED);
      expect(result).toBeDefined();
    });
  });

  describe('TC-311: Duplicate group with posts', () => {
    it('should duplicate group and all its SCHEDULED posts', async () => {
      const originalGroupId = 'group-123';
      const userId = 'user-123';

      const originalGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Group with posts',
        mediaUrls: [],
        scheduleTimes: [new Date()],
        accountIds: ['account-1'],
        timezone: 'UTC',
        id: { value: originalGroupId }
      } as any);

      const originalPosts = [
        Post.create({
          id: { value: 'post-1' },
          userId: { value: userId },
          content: { text: 'Post 1' } as any,
          media: [],
          targetAccounts: [],
          scheduledTime: { value: new Date() } as any,
          status: PostStatus.SCHEDULED,
          groupId: originalGroupId,
          platform: 'facebook'
        }),
        Post.create({
          id: { value: 'post-2' },
          userId: { value: userId },
          content: { text: 'Post 2' } as any,
          media: [],
          targetAccounts: [],
          scheduledTime: { value: new Date(Date.now() + 3600000) } as any,
          status: PostStatus.SCHEDULED,
          groupId: originalGroupId,
          platform: 'facebook'
        })
      ];

      mockGroupRepository.findById.mockResolvedValue(originalGroup);
      mockPostRepository.findByGroupId.mockResolvedValue(originalPosts);
      mockGroupRepository.create.mockResolvedValue(undefined as any);
      mockPostRepository.save.mockResolvedValue(undefined);

      await useCase.execute(originalGroupId, userId, 'req-dup-posts');

      expect(mockPostRepository.save).toHaveBeenCalledTimes(2);

      const savedPost1 = mockPostRepository.save.mock.calls[0][0];
      const savedPost2 = mockPostRepository.save.mock.calls[1][0];

      expect(savedPost1.status).toBe(PostStatus.DRAFT);
      expect(savedPost1.content.text).toBe('Post 1');
      expect(savedPost2.content.text).toBe('Post 2');
    });
  });

  describe('TC-312: Duplicate group with time offset', () => {
    it('should duplicate group with shifted schedule times', async () => {
      const originalGroupId = 'group-123';
      const userId = 'user-123';
      const timeOffset = 24 * 60 * 60 * 1000; // 24 hours
      const originalTime = new Date();
      const expectedNewTime = new Date(originalTime.getTime() + timeOffset);

      const originalGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Group offset',
        mediaUrls: [],
        scheduleTimes: [originalTime],
        accountIds: ['account-1'],
        timezone: 'UTC',
        id: { value: originalGroupId }
      } as any);

      mockGroupRepository.findById.mockResolvedValue(originalGroup);
      mockPostRepository.findByGroupId.mockResolvedValue([]);
      mockGroupRepository.create.mockResolvedValue(undefined as any);

      await useCase.executeWithOffset(originalGroupId, userId, timeOffset, 'req-offset');

      const createdGroup = mockGroupRepository.create.mock.calls[0][0];
      const createdTime = createdGroup.scheduleTimes[0].time;

      expect(Math.abs(createdTime.getTime() - expectedNewTime.getTime())).toBeLessThan(1000);
    });
  });

  describe('TC-314: Duplicate archived group', () => {
    it('should reject duplication of archived group', async () => {
      const originalGroupId = 'group-123';
      const userId = 'user-123';

      const originalGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Archived',
        timezone: 'UTC',
        scheduleTimes: [new Date()],
        accountIds: ['account-1'],
        id: { value: originalGroupId }
      } as any);
      // Manually set status effectively as if loaded from DB
      Object.defineProperty(originalGroup, 'status', { value: GroupStatus.ARCHIVED });

      mockGroupRepository.findById.mockResolvedValue(originalGroup);

      await expect(useCase.execute(originalGroupId, userId, 'req-archived'))
        .rejects
        .toThrow(/Cannot duplicate archived group/);
    });
  });

  describe('TC-315: Duplicate group with failed posts', () => {
    it('should duplicate only SCHEDULED posts', async () => {
      const originalGroupId = 'group-123';
      const userId = 'user-123';

      const originalGroup = ScheduleGroup.create({
        userId,
        platform: 'facebook',
        content: 'Mix',
        timezone: 'UTC',
        scheduleTimes: [new Date()],
        accountIds: ['account-1'],
        id: { value: originalGroupId }
      } as any);

      const originalPosts = [
        Post.create({
          id: { value: 'p1' }, userId: { value: userId },
          content: { text: 'Scheduled' } as any,
          status: PostStatus.SCHEDULED,
          groupId: originalGroupId
        } as any),
        Post.create({
          id: { value: 'p2' }, userId: { value: userId },
          content: { text: 'Failed' } as any,
          status: PostStatus.FAILED,
          groupId: originalGroupId
        } as any)
      ];

      mockGroupRepository.findById.mockResolvedValue(originalGroup);
      mockPostRepository.findByGroupId.mockResolvedValue(originalPosts);
      mockGroupRepository.create.mockResolvedValue(undefined as any);

      await useCase.execute(originalGroupId, userId, 'req-skip-failed');

      expect(mockPostRepository.save).toHaveBeenCalledTimes(1);
      const savedPost = mockPostRepository.save.mock.calls[0][0];
      expect(savedPost.content.text).toBe('Scheduled');
    });
  });

  describe('Authorization checks', () => {
    it('should reject if group not found', async () => {
      mockGroupRepository.findById.mockResolvedValue(null);
      await expect(useCase.execute('grp-none', 'user-1', 'req'))
        .rejects.toThrow('Group not found');
    });

    it('should reject if group belongs to different user', async () => {
      const originalGroup = ScheduleGroup.create({
        userId: 'other-user',
        platform: 'facebook',
        content: 'Other',
        timezone: 'UTC',
        scheduleTimes: [new Date()],
        accountIds: ['account-1'],
      } as any);
      mockGroupRepository.findById.mockResolvedValue(originalGroup);

      await expect(useCase.execute('grp-1', 'user-1', 'req'))
        .rejects.toThrow('Group does not belong to user');
    });
  });
});
