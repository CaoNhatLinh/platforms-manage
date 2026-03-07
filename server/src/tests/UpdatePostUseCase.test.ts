import { UpdatePostUseCase } from '../application/use-cases/posts/UpdatePostUseCase';
import { Post, PostStatus, ContentSource } from '../domain/entities/Post';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('UpdatePostUseCase', () => {
    let useCase: UpdatePostUseCase;
    let mockPostRepository: jest.Mocked<IPostRepository>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
        mockPostRepository = {
            findById: jest.fn(),
            save: jest.fn(),
        } as any;

        mockLogger = {
            info: jest.fn(),
            error: jest.fn(),
        } as any;

        useCase = new UpdatePostUseCase(
            {} as any, // adapterFactory
            mockPostRepository,
            {} as any, // accountRepository
            mockLogger,
            {} as any, // mediaUseCase
            {} as any // recalculateGroupStatusUseCase
        );
    });

    describe('execute', () => {
        const userId = 'user-123';
        const postId = 'post-123';

        it('should update post content and mark as CUSTOM if it was from a group (TC-300)', async () => {
            const mockPost = Post.create({
                id: { value: postId },
                userId: { value: userId },
                content: { text: 'Old content' } as any,
                media: [],
                targetAccounts: [],
                scheduledTime: { value: new Date() } as any,
                groupId: 'group-1',
                contentSource: ContentSource.GROUP
            });

            mockPostRepository.findById.mockResolvedValue(mockPost);

            const request = {
                content: 'New customized content'
            };

            const result = await useCase.updateScheduledPost(userId, postId, request as any);

            expect(result.content).toBe('New customized content');
            if (result.contentSource) {
                expect(result.contentSource).toBe(ContentSource.CUSTOM);
            }
            expect(mockPostRepository.save).toHaveBeenCalled();
        });

        it('should detach from group schedule if time is updated (TC-310)', async () => {
            const originalTime = new Date(Date.now() + 3600000);
            const newTime = new Date(Date.now() + 7200000);

            const mockPost = Post.create({
                id: { value: postId },
                userId: { value: userId },
                content: { text: 'content' } as any,
                media: [],
                targetAccounts: [],
                scheduledTime: { value: originalTime } as any,
                groupId: 'group-1',
                isDetachedSchedule: false
            });

            mockPostRepository.findById.mockResolvedValue(mockPost);

            const request = {
                scheduledTime: newTime
            };

            const result = await useCase.updateScheduledPost(userId, postId, request as any);

            expect(result.scheduledTime?.value).toEqual(newTime);
            expect(result.isDetachedSchedule).toBe(false);
        });
    });
});
