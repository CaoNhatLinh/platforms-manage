import { DeletePostUseCase } from '../application/use-cases/posts/DeletePostUseCase';
import { Post, PostStatus } from '../domain/entities/Post';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../domain/ports/ISocialAccountRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('DeletePostUseCase', () => {
    let useCase: DeletePostUseCase;
    let mockPostRepository: jest.Mocked<IPostRepository>;
    let mockAccountRepository: jest.Mocked<ISocialAccountRepository>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
        mockPostRepository = {
            findById: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
        } as any;

        mockAccountRepository = {
            findByUserId: jest.fn(),
        } as any;

        mockLogger = {
            info: jest.fn(),
            error: jest.fn(),
        } as any;

        useCase = new DeletePostUseCase(
            {} as any, // adapterFactory
            mockPostRepository,
            mockAccountRepository,
            {} as any, // scheduleGroupRepository
            mockLogger
        );
    });

    describe('execute', () => {
        const userId = 'user-123';
        const postId = 'post_123';

        it('should soft delete a scheduled post (TC-330)', async () => {
            const mockPost = Post.create({
                id: { value: postId },
                userId: { value: userId },
                content: { text: 'content' } as any,
                media: [],
                targetAccounts: [],
                scheduledTime: { value: new Date() } as any,
                status: PostStatus.SCHEDULED
            });

            mockPostRepository.findById.mockResolvedValue(mockPost);

            await useCase.deleteLocalPost(userId, postId);

            expect(mockPostRepository.delete).toHaveBeenCalledWith(mockPost.id);
        });

        it('should throw error if post is publishing (TC-332)', async () => {
            const publishingPost = Post.create({
                id: { value: postId },
                userId: { value: userId },
                content: { text: 'content' } as any,
                media: [],
                targetAccounts: [],
                scheduledTime: { value: new Date() } as any,
                status: PostStatus.PUBLISHING
            });

            mockPostRepository.findById.mockResolvedValue(publishingPost);

            await expect(useCase.deleteLocalPost(userId, postId))
                .rejects
                .toThrow(/is currently publishing/);
        });
    });
});
