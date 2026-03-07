

// Mock dependencies
jest.mock('../application/services/bulk/BulkValidationService');
jest.mock('../application/services/bulk/BulkMediaProcessor');
jest.mock('../application/services/bulk/BulkPublishExecutor');
jest.mock('../application/services/bulk/BulkProgressTracker');
jest.mock('../application/services/bulk/BulkPersistenceService');
jest.mock('../application/services/PlatformExecutionService');

import { BulkCreateUseCase } from '../application/use-cases/bulk/BulkCreateUseCase';
import { BulkContentRequest } from '../domain/entities/BulkContent';
import { BulkValidationService } from '../application/services/bulk/BulkValidationService';
import { BulkMediaProcessor } from '../application/services/bulk/BulkMediaProcessor';
import { BulkPublishExecutor } from '../application/services/bulk/BulkPublishExecutor';
import { BulkProgressTracker } from '../application/services/bulk/BulkProgressTracker';
import { BulkPersistenceService } from '../application/services/bulk/BulkPersistenceService';
import { PlatformExecutionService } from '../application/services/PlatformExecutionService';
import { ITaskPort, TaskType, ItemType } from '../domain/ports/ITaskPort';
import { ILogger } from '../domain/ports/ILogger';

describe('BulkCreateUseCase', () => {
  let useCase: BulkCreateUseCase;
  let mockValidationService: jest.Mocked<BulkValidationService>;
  let mockMediaProcessor: jest.Mocked<BulkMediaProcessor>;
  let mockPublishExecutor: jest.Mocked<BulkPublishExecutor>;
  let mockProgressTracker: jest.Mocked<BulkProgressTracker>;
  let mockPersistenceService: jest.Mocked<BulkPersistenceService>;
  let mockPlatformExecutionService: jest.Mocked<PlatformExecutionService>;
  let mockTaskPort: jest.Mocked<ITaskPort>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    // Fix constructor mocks by passing placeholders
    mockValidationService = new BulkValidationService({} as any, {} as any) as any;
    mockMediaProcessor = new BulkMediaProcessor({} as any, {} as any, {} as any, {} as any) as any;
    mockPublishExecutor = new BulkPublishExecutor({} as any, {} as any, {} as any, {} as any) as any;
    mockProgressTracker = new BulkProgressTracker({} as any, {} as any) as any;
    mockPersistenceService = new BulkPersistenceService({} as any, {} as any, {} as any, {} as any) as any;
    mockPlatformExecutionService = new PlatformExecutionService({} as any, {} as any, {} as any) as any;

    mockTaskPort = {
      create: jest.fn().mockResolvedValue({ id: 'task-123' }),
      update: jest.fn(),
      get: jest.fn(),
      listByUser: jest.fn(),
      findStuckTasks: jest.fn().mockResolvedValue([]),
      delete: jest.fn(),
      clearByUser: jest.fn(),
    } as any;

    mockLogger = {
      error: jest.fn(),
      warn: jest.fn(),
      info: jest.fn(),
      debug: jest.fn(),
    } as any;

    const mockAdapter = {
      validateContent: jest.fn().mockReturnValue({ isValid: true }),
    };

    const mockAdapterFactory = {
      getAdapter: jest.fn().mockReturnValue(mockAdapter),
    } as any;


    const mockAccountRepo = {
      findByUserId: jest.fn().mockResolvedValue([{ id: 'acc-1', provider: 'facebook_page' }]),
    } as any;

    useCase = new BulkCreateUseCase(
      mockValidationService,
      mockMediaProcessor,
      mockPublishExecutor,
      mockProgressTracker,
      mockPersistenceService,
      mockAdapterFactory,
      mockAccountRepo, // accountRepo
      mockLogger,
      {} as any, // cache
      mockPlatformExecutionService,
      {} as any, // scheduleGroupRepo
      mockTaskPort,
      {
        add: jest.fn(),
        process: jest.fn()
      } as any, // queuePort
      {
        tryAcquire: jest.fn().mockResolvedValue({ release: jest.fn() }),
        acquire: jest.fn().mockResolvedValue({ release: jest.fn() })
      } as any // distributedLock
    );
  });

  describe('TC-001: Tạo 1 post, 1 account, text only', () => {
    it('should create a single task with correct parameters', async () => {
      const request: BulkContentRequest = {
        userId: 'user-123',
        posts: [{
          clientId: 'client-id-1',
          title: 'Post title',
          content: 'Hello World!',
          accountIds: ['account-1'],
          platforms: ['facebook_page']
        }]
      };

      const result = await useCase.enqueueBulk(request, 'test-request-id');

      expect(result).toBe('task-123');
      expect(mockTaskPort.create).toHaveBeenCalledWith(
        'user-123',
        1, // totalItems: 1 post * 1 account
        TaskType.CREATE,
        ItemType.FEED,
        expect.any(Object) // lean payload
      );
    });
  });

  describe('TC-110: Schedule với scheduledTimes array', () => {
    it('should calculate totalItems correctly for multiple times', async () => {
      const time1 = new Date();
      time1.setHours(time1.getHours() + 1);
      const time2 = new Date();
      time2.setHours(time2.getHours() + 2);

      const request: BulkContentRequest = {
        userId: 'user-123',
        posts: [{
          clientId: 'post-1',
          title: 'Post title',
          content: 'Multi-time scheduled post',
          accountIds: ['account-1', 'account-2'],
          platforms: ['facebook_page'],
          scheduleTimes: [time1, time2]
        }]
      };

      const result = await useCase.enqueueBulk(request, 'test-request-id');

      expect(result).toBe('task-123');
      expect(mockTaskPort.create).toHaveBeenCalledWith(
        'user-123',
        4, // 2 accounts * 2 times = 4 items
        TaskType.CREATE,
        ItemType.FEED,
        expect.any(Object)
      );
    });
  });

  describe('retryFailed', () => {
    it('should create a retry task correctly', async () => {
      const retryRequest = {
        taskId: 'original-task-id',
        userId: 'user-123',
        postId: 'post-1',
        failedAccountIds: ['acc-1']
      };

      mockPersistenceService.getPostById = jest.fn().mockResolvedValue({
        content: { text: 'Original content' },
        media: [],
        originalPayload: { platformOverrides: [] }
      } as any);

      mockTaskPort.create.mockResolvedValueOnce({ id: 'task-retry-456' } as any);

      // Add mock for retry flow (often needs account lookup)
      // The UseCase.retryFailed calls accountRepo.findByUserId
      // And checking failed Account Ids
      // We need to ensure accountRepo returns matches for 'acc-1'
      // BUT 'acc-1' should probably be 'fb_acc-1' if we want to be consistent?
      // Or if the original failure list used internal IDs?
      // Let's stick to what the test used before: 'acc-1' in failedItems.
      // But verify accountRepo setup.
      // In ValidationService/AccountResolutionStep it might be needed.
      // UseCase.retryFailed logic:
      // 2. Lấy thông tin các account cần retry (findByUserId)
      // 3. retryAccounts = userAccounts.filter(acc => failedAccountIds.includes(acc.id))

      // We need to ensure we mock accountRepo.findByUserId in the test suite if it's used.
      // Checking beforeEach... we passed {} as any for accountRepo!
      // This is why it fails.

      const result = await useCase.retryFailed(retryRequest as any, 'test-request-id');

      expect(result).toBe('task-retry-456');
    });
  });
});
