import { CreatePostUseCase } from '../application/use-cases/posts/CreatePostUseCase';
import { Post, PostStatus } from '../domain/entities/Post';
import { IAdapterFactoryPort } from '../domain/ports/IAdapterFactoryPort';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { ContentPublishingService } from '../application/services/ContentPublishingService';
import { ILogger } from '../domain/ports/ILogger';

jest.mock('../infrastructure/adapters/platforms/PlatformCapabilities');
import { PlatformCapabilitiesFactory } from '../infrastructure/adapters/platforms/PlatformCapabilities';

describe('CreatePostUseCase', () => {
    let useCase: CreatePostUseCase;
    let mockAdapterFactory: jest.Mocked<IAdapterFactoryPort>;
    let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
    let mockPostRepository: jest.Mocked<IPostRepository>;
    let mockScheduleGroupRepository: jest.Mocked<IScheduleGroupRepository>;
    let mockContentPublishingService: jest.Mocked<ContentPublishingService>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
        const mockAdapter = {
            validateContent: jest.fn().mockReturnValue({ isValid: true }),
            postComment: jest.fn(),
            updatePost: jest.fn(),
            deletePost: jest.fn(),
            publish: jest.fn()
        };

        mockAdapterFactory = {
            getAdapter: jest.fn().mockReturnValue(mockAdapter)
        } as any;

        mockAccountRepository = {
            findById: jest.fn(),
            findByUserId: jest.fn(),
        } as any;
        mockPostRepository = {
            save: jest.fn(),
        } as any;
        mockScheduleGroupRepository = {
            save: jest.fn(),
            create: jest.fn().mockReturnValue({ id: { value: 'group-1' } })
        } as any;
        mockContentPublishingService = {
            publish: jest.fn(),
        } as any;
        mockLogger = {
            info: jest.fn(),
            error: jest.fn(),
        } as any;

        useCase = new CreatePostUseCase(
            mockAdapterFactory,
            mockAccountRepository,
            mockPostRepository,
            mockScheduleGroupRepository,
            mockContentPublishingService,
            mockLogger
        );
    });

    describe('execute', () => {
        const userId = 'user-123';

        it('should create and publish a post immediately if no schedule time is provided', async () => {
            const request = {
                userId,
                content: 'Immediate post content',
                mediaUrls: [],
                targetAccountIds: ['fb_acc-1'],
            };

            mockAccountRepository.findById.mockResolvedValue({
                id: 'fb_acc-1',
                provider: 'facebook_page',
                accessToken: 'token-1',
                userId
            } as any);
            mockAccountRepository.findByUserId.mockResolvedValue([{
                id: 'fb_acc-1',
                provider: 'facebook_page',
                accessToken: 'token-1',
                userId
            } as any]);

            mockContentPublishingService.publish.mockResolvedValue({ id: 'platform-post-123' });

            const result = await useCase.execute(request as any, 'req-1');

            expect(result.success).toBe(true);
            expect(mockContentPublishingService.publish).toHaveBeenCalled();
            expect(mockPostRepository.save).toHaveBeenCalled();

            const savedPost = mockPostRepository.save.mock.calls[0][0];
            expect(savedPost.status).toBe(PostStatus.PUBLISHED);
        });

        it('should create a scheduled post if schedule time is provided', async () => {
            const scheduleTime = new Date(Date.now() + 3600000);
            const request = {
                userId,
                content: 'Scheduled post content',
                mediaUrls: [],
                targetAccountIds: ['fb_acc-1'],
                scheduledAt: scheduleTime
            };

            mockAccountRepository.findById.mockResolvedValue({
                id: 'fb_acc-1',
                provider: 'facebook_page',
                userId
            } as any);
            mockAccountRepository.findByUserId.mockResolvedValue([{
                id: 'fb_acc-1',
                provider: 'facebook_page',
                accessToken: 'token-1',
                userId
            } as any]);

            const result = await useCase.execute(request as any, 'req-2');

            expect(result.success).toBe(true);
            expect(mockContentPublishingService.publish).not.toHaveBeenCalled();
            expect(mockPostRepository.save).toHaveBeenCalled();

            const savedPost = mockPostRepository.save.mock.calls[0][0];
            expect(savedPost.status).toBe(PostStatus.SCHEDULED);
            expect(savedPost.scheduledTime?.value).toEqual(scheduleTime);
        });
    });
});
