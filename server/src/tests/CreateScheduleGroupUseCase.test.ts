import { CreateScheduleGroupUseCase } from '../application/use-cases/schedule-groups/CreateScheduleGroupUseCase';
import { CreateScheduleGroupRequest } from '../application/use-cases/schedule-groups/types';
import { ScheduleGroup } from '../domain/entities/ScheduleGroup';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('CreateScheduleGroupUseCase', () => {
  let useCase: CreateScheduleGroupUseCase;
  let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockGroupRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    } as any;

    mockPostRepository = {
      save: jest.fn(),
    } as any;

    mockAccountRepository = {
      findById: jest.fn(),
    } as any;

    mockLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
    } as any;

    useCase = new CreateScheduleGroupUseCase(
      mockGroupRepository,
      mockPostRepository,
      mockAccountRepository,
      mockLogger
    );
  });

  describe('TC-200: Create group với 1 account, 3 times', () => {
    it('should create a schedule group with 1 account and 3 schedule times', async () => {
      const time1 = new Date();
      time1.setHours(time1.getHours() + 1);
      const time2 = new Date();
      time2.setHours(time2.getHours() + 2);
      const time3 = new Date();
      time3.setHours(time3.getHours() + 3);

      const request: CreateScheduleGroupRequest = {
        userId: 'user-123',
        accountIds: ['account-1'],
        platform: 'facebook',
        content: 'Group post content',
        scheduleTimes: [time1, time2, time3],
        timezone: 'UTC'
      };

      mockAccountRepository.findById.mockResolvedValue({
        id: 'account-1',
        provider: 'facebook',
        userId: 'user-123'
      } as any);

      mockGroupRepository.create.mockResolvedValue(undefined);
      mockPostRepository.save.mockResolvedValue(undefined);

      const result = await useCase.execute(request, 'request-123');

      expect(result.group).toBeDefined();
      expect(result.postsCreated).toBe(3);
      expect(mockGroupRepository.create).toHaveBeenCalled();
      expect(mockPostRepository.save).toHaveBeenCalledTimes(3);
    });
  });

  describe('TC-205: Max schedule times (50) enforcement', () => {
    it('should reject when schedule times exceed maximum limit', async () => {
      const scheduleTimes = Array.from({ length: 51 }, (_, i) => {
        const time = new Date();
        time.setHours(time.getHours() + i + 1);
        return time;
      });

      const request: CreateScheduleGroupRequest = {
        userId: 'user-123',
        accountIds: ['account-1'],
        platform: 'facebook',
        content: 'Too many schedule times',
        scheduleTimes,
        timezone: 'UTC'
      };

      // Validation happens in ScheduleGroup.create factory
      await expect(useCase.execute(request, 'request-max-times'))
        .rejects
        .toThrow('Maximum 50 schedule times per group');
    });
  });

  describe('TC-208: Invalid account ID', () => {
    it('should reject when account does not exist', async () => {
      const request: CreateScheduleGroupRequest = {
        userId: 'user-123',
        accountIds: ['non-existent-account'],
        platform: 'facebook',
        content: 'Invalid account test',
        scheduleTimes: [new Date(Date.now() + 3600000)],
        timezone: 'UTC'
      };

      mockAccountRepository.findById.mockResolvedValue(null);

      await expect(useCase.execute(request, 'request-invalid-account'))
        .rejects
        .toThrow('One or more accounts are invalid or do not belong to user');
    });
  });
});
