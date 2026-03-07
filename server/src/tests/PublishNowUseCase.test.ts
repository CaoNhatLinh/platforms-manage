import { PublishNowUseCase } from '../application/use-cases/posts/PublishNowUseCase';
import { Post, PostStatus } from '../domain/entities/Post';
import { IAdapterFactoryPort } from '../domain/ports/IAdapterFactoryPort';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { ContentPublishingService } from '../application/services/ContentPublishingService';
import { ILogger } from '../domain/ports/ILogger';

describe('PublishNowUseCase', () => {
  let useCase: PublishNowUseCase;
  let mockAdapterFactory: jest.Mocked<IAdapterFactoryPort>;
  let mockPostRepository: jest.Mocked<IPostRepository>;
  let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
  let mockContentPublishingService: jest.Mocked<ContentPublishingService>;
  let mockLogger: jest.Mocked<ILogger>;

  beforeEach(() => {
    mockAdapterFactory = {} as any;
    mockPostRepository = {
      findById: jest.fn(),
      save: jest.fn(),
    } as any;
    mockAccountRepository = {
      findById: jest.fn(),
    } as any;
    mockContentPublishingService = {
      publish: jest.fn(),
    } as any;
    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
    } as any;

    useCase = new PublishNowUseCase(
      mockAdapterFactory,
      mockPostRepository,
      mockAccountRepository,
      mockContentPublishingService,
      mockLogger
    );
  });

  describe('execute', () => {
    const userId = 'user-123';
    const postId = 'post-123';
    const requestId = 'req-abc';

    it('should publish post to all target accounts', async () => {
      const mockPost = Post.create({
        id: { value: postId },
        userId: { value: userId },
        content: { text: 'Hello' } as any,
        media: [],
        targetAccounts: [{ value: 'acc-1' }, { value: 'acc-2' }],
        scheduledTime: { value: new Date() } as any,
        platform: 'facebook'
      });

      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockAccountRepository.findById.mockImplementation(async (id) => ({
        id,
        provider: 'facebook',
        accessToken: 'token-' + id,
        providerId: 'pid-' + id
      } as any));

      mockContentPublishingService.publish.mockResolvedValue({ id: 'fb-post-id' });

      const result = await useCase.execute(userId, postId, requestId);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(mockContentPublishingService.publish).toHaveBeenCalledTimes(2);
      expect(mockPostRepository.save).toHaveBeenCalled();

      const savedPost = mockPostRepository.save.mock.calls[0][0];
      expect(savedPost.status).toBe(PostStatus.PUBLISHED);
      expect(savedPost.platformIds).toBeDefined();
      expect(savedPost.platformIds?.size).toBe(2);
    });

    it('should throw error if post not found', async () => {
      mockPostRepository.findById.mockResolvedValue(null);
      await expect(useCase.execute(userId, postId, requestId))
        .rejects
        .toThrow('Post not found or access denied');
    });

    it('should throw error if already published', async () => {
      const mockPost = Post.create({ id: { value: postId }, userId: { value: userId }, content: {} as any, media: [], targetAccounts: [], scheduledTime: null, status: PostStatus.PUBLISHED });
      mockPostRepository.findById.mockResolvedValue(mockPost);
      await expect(useCase.execute(userId, postId, requestId))
        .rejects
        .toThrow('Post is already published');
    });

    it('should handle partial failures', async () => {
      const mockPost = Post.create({
        id: { value: postId },
        userId: { value: userId },
        content: { text: 'Hello' } as any,
        media: [],
        targetAccounts: [{ value: 'acc-1' }, { value: 'acc-2' }],
        scheduledTime: { value: new Date() } as any,
        platform: 'facebook'
      });

      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockAccountRepository.findById.mockImplementation(async (id) => ({
        id,
        provider: 'facebook',
        accessToken: 'token-' + id
      } as any));

      mockContentPublishingService.publish
        .mockResolvedValueOnce({ id: 'fb-post-id' }) // Success for acc-1
        .mockRejectedValueOnce(new Error('API Error')); // Fail for acc-2

      const result = await useCase.execute(userId, postId, requestId);

      expect(result.success).toBe(true); // Still success because acc-1 worked
      expect(result.results[0].success).toBe(true);
      expect(result.results[1].success).toBe(false);
      expect(result.results[1].error).toBe('API Error');
    });
  });
});
