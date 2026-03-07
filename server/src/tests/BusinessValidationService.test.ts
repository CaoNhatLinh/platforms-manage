/**
 * BusinessValidationService Unit Tests
 *
 * Tests the domain service for business rule validation
 */

import { BusinessValidationService } from '../domain/services/BusinessValidationService';
import { ValidationError } from '../domain/errors';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { Post, PostStatus } from '../domain/entities/Post';
import { PostContent } from '../domain/value-objects/PostContent';
import { ScheduledTime } from '../domain/value-objects/ScheduledTime';

// Mock repositories
const mockScheduleRepo: jest.Mocked<IScheduleGroupRepository> = {
  findById: jest.fn(),
  findByFilter: jest.fn(),
  findByUserId: jest.fn(),
  findByUserAndPlatform: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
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
};

const mockPostRepo: jest.Mocked<IPostRepository> = {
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
  findByApprovalStatus: jest.fn(),
  findAllByStatusAndDate: jest.fn(),
  findAllByApprovalStatusAndDate: jest.fn(),
};

const mockAccountRepo: jest.Mocked<ISocialAccountRepository> = {
  findById: jest.fn(),
  findByUserId: jest.fn(),
  findByProviderAndId: jest.fn(),
  findByPlatformAndUser: jest.fn(),
  countByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateAvatar: jest.fn(),
  delete: jest.fn(),
};

describe('BusinessValidationService', () => {
  let service: BusinessValidationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BusinessValidationService(
      mockScheduleRepo,
      mockPostRepo,
      mockAccountRepo
    );
  });

  describe('validateBulkOperation', () => {
    it('should validate successfully with no conflicts', async () => {
      // Arrange
      const userId = 'user123';
      const items = [
        {
          id: 'item1',
          platforms: ['facebook'],
          accountIds: ['acc1'],
          scheduledTime: new Date('2026-02-04T10:00:00Z'), // 10 AM UTC - within business hours
          content: {
            text: 'Test post',
            mediaCount: 1,
          },
        },
      ];

      // Mock empty results (no conflicts)
      mockScheduleRepo.findByFilter.mockResolvedValue({ groups: [], hasMore: false });
      mockPostRepo.findByDateRange.mockResolvedValue([]);
      const mockAccount = {
        id: 'acc1',
        userId: 'user123',
        provider: 'facebook_page',
        providerId: 'fb123',
        name: 'Test Account',
        accessToken: 'token',
      };
      mockAccountRepo.findById.mockResolvedValue(mockAccount as any);
      mockAccountRepo.findByUserId.mockResolvedValue([mockAccount as any]);

      // Act
      const result = await service.validateBulkOperation(userId, items);

      // Assert
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
      expect(result.recommendations).toHaveLength(0);
    });

    it('should detect schedule conflicts', async () => {
      // Arrange
      const userId = 'user123';
      const items = [
        {
          id: 'item1',
          platforms: ['facebook'],
          accountIds: ['acc1'],
          scheduledTime: new Date('2026-02-04T10:00:00Z'), // Same time as existing post
          content: {
            text: 'Test post',
          },
        },
      ];

      // Mock existing post at same time
      mockScheduleRepo.findByFilter.mockResolvedValue({ groups: [], hasMore: false });
      mockPostRepo.findByDateRange.mockResolvedValue([
        {
          id: { value: 'post1' },
          userId: { value: userId },
          content: { value: 'Existing post' },
          media: [],
          targetAccounts: [{ value: 'acc1' }],
          scheduledTime: { value: new Date('2026-02-04T10:00:00Z') },
          status: PostStatus.SCHEDULED,
          platform: 'facebook',
        } as any,
      ]);
      const mockAccount = {
        id: 'acc1',
        userId: 'user123',
        provider: 'facebook_page',
        providerId: 'fb123',
        name: 'Test Account',
        accessToken: 'token',
      };
      mockAccountRepo.findById.mockResolvedValue(mockAccount as any);
      mockAccountRepo.findByUserId.mockResolvedValue([mockAccount as any]);

      // Act
      const result = await service.validateBulkOperation(userId, items);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('Conflicts with existing post');
    });

    it('should validate platform compatibility', async () => {
      // Arrange
      const userId = 'user123';
      const items = [
        {
          id: 'item1',
          platforms: ['instagram'],
          accountIds: ['acc1'],
          content: {
            text: 'a'.repeat(3000), // Too long for Instagram (2200 limit)
            mediaCount: 1,
          },
        },
      ];

      mockScheduleRepo.findByFilter.mockResolvedValue({ groups: [], hasMore: false });
      mockPostRepo.findByDateRange.mockResolvedValue([]);
      const mockAccount = {
        id: 'acc1',
        userId: 'user123',
        provider: 'facebook_page',
        providerId: 'fb123',
        name: 'Test Account',
        accessToken: 'token',
      };
      mockAccountRepo.findById.mockResolvedValue(mockAccount as any);
      mockAccountRepo.findByUserId.mockResolvedValue([mockAccount as any]);

      // Act
      const result = await service.validateBulkOperation(userId, items);

      // Assert
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].message).toContain('Text too long');
    });
  });

  describe('validateBusinessRules', () => {
    it('should validate posting frequency rules', async () => {
      // Arrange
      const userId = 'user123';
      const baseTime = new Date('2026-02-04T10:00:00Z');
      const items = Array.from({ length: 51 }, (_, i) => ({
        id: `item${i}`,
        platforms: ['facebook'],
        accountIds: ['acc1'],
        scheduledTime: new Date(baseTime.getTime() + i * 10 * 60 * 1000), // Each 10 minutes apart
      }));

      // Act
      const result = await service.validateBusinessRules(userId, items);

      // Assert
      expect(result.errors).toHaveLength(51); // 1 daily limit + 50 frequency violations
      expect(result.errors[0].message).toContain('Daily limit exceeded');
    });

    it('should warn about posts outside business hours', async () => {
      // Arrange
      const userId = 'user123';
      const items = [
        {
          id: 'item1',
          platforms: ['facebook'],
          accountIds: ['acc1'],
          scheduledTime: new Date('2026-02-04T02:00:00Z'), // 2 AM - outside business hours (future date)
        },
      ];

      // Act
      const result = await service.validateBusinessRules(userId, items);

      // Assert
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain('outside business hours');
    });
  });
});
