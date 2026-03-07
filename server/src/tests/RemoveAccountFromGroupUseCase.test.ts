import { RemoveAccountFromGroupUseCase } from '../application/use-cases/schedule-groups/AccountManagementUseCases';
import { RemoveAccountRequest } from '../application/use-cases/schedule-groups/types';
import { ScheduleGroup, ScheduleGroupId, GroupStatus } from '../domain/entities/ScheduleGroup';
import { Post, PostStatus } from '../domain/entities/Post';
import { IScheduleGroupRepository } from '../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../domain/ports/IPostRepository';
import { ILogger } from '../domain/ports/ILogger';

describe('RemoveAccountFromGroupUseCase', () => {
    let useCase: RemoveAccountFromGroupUseCase;
    let mockGroupRepository: jest.Mocked<IScheduleGroupRepository>;
    let mockPostRepository: jest.Mocked<IPostRepository>;
    let mockLogger: jest.Mocked<ILogger>;

    beforeEach(() => {
        mockGroupRepository = {
            findById: jest.fn(),
            update: jest.fn(),
            softDelete: jest.fn(),
        } as any;

        mockPostRepository = {
            findByGroupFilter: jest.fn(),
            softDeleteGroupAccountPosts: jest.fn(),
        } as any;

        mockLogger = {
            info: jest.fn(),
            error: jest.fn(),
        } as any;

        useCase = new RemoveAccountFromGroupUseCase(
            mockGroupRepository,
            mockPostRepository,
            mockLogger
        );
    });

    describe('TC-260: Remove 1 account', () => {
        it('should remove account and soft delete its posts', async () => {
            const groupId = 'group-123';
            const userId = 'user-123';
            const accountIdToRemove = 'account-1';
            const request: RemoveAccountRequest = {
                groupId,
                userId,
                accountId: accountIdToRemove
            };

            const mockGroup = ScheduleGroup.create({
                userId,
                platform: 'facebook',
                content: 'Group content',
                scheduleTimes: [new Date(Date.now() + 3600000)],
                accountIds: ['account-1', 'account-2'],
                timezone: 'UTC'
            });

            mockGroupRepository.findById.mockResolvedValue(mockGroup);
            mockPostRepository.findByGroupFilter.mockResolvedValue([]);
            mockPostRepository.softDeleteGroupAccountPosts.mockResolvedValue(2);
            mockGroupRepository.update.mockResolvedValue(undefined);

            const result = await useCase.execute(request, 'request-remove');

            expect(result.group?.accountIds).not.toContain(accountIdToRemove);
            expect(result.group?.accountIds).toContain('account-2');
            expect(result.postsDeleted).toBe(2);
            expect(mockPostRepository.softDeleteGroupAccountPosts).toHaveBeenCalledWith(groupId, accountIdToRemove, userId);
        });
    });

    describe('TC-261: Remove last account', () => {
        it('should archive group when removing last account', async () => {
            const groupId = 'group-123';
            const userId = 'user-123';
            const accountId = 'account-1'; // Renamed from accountIdToRemove for consistency with instruction
            const request: RemoveAccountRequest = {
                groupId,
                userId,
                accountId: accountId
            };

            const mockGroup = ScheduleGroup.create({
                userId,
                platform: 'facebook',
                content: 'Group content',
                scheduleTimes: [new Date(Date.now() + 3600000)],
                accountIds: [accountId],
                timezone: 'UTC'
            });

            mockGroupRepository.findById.mockResolvedValue(mockGroup);
            mockPostRepository.findByGroupFilter.mockResolvedValue([]);
            mockPostRepository.softDeleteGroupAccountPosts.mockResolvedValue(1);
            mockGroupRepository.update.mockResolvedValue(undefined);

            const result = await useCase.execute({ groupId, accountId, userId }, 'req-1');

            expect(result.group).toBeNull();
            expect(result.groupDeleted).toBe(true);
            expect(mockGroupRepository.update).toHaveBeenCalledWith(expect.objectContaining({
                status: GroupStatus.ARCHIVED
            }));
        });
    });

    describe('TC-262: Remove account đang có posts PUBLISHING', () => {
        it('should reject when account has posts currently PUBLISHING', async () => {
            const groupId = 'group-123';
            const userId = 'user-123';
            const accountId = 'account-1';
            const request: RemoveAccountRequest = {
                groupId,
                userId,
                accountId
            };

            mockGroupRepository.findById.mockResolvedValue({ id: { value: groupId }, accountIds: [accountId] } as any);
            mockPostRepository.findByGroupFilter.mockResolvedValue([{ id: 'post-1' }] as any); // Found publishing post

            await expect(useCase.execute(request, 'request-publishing'))
                .rejects
                .toThrow(/are currently publishing/);
        });
    });

    describe('TC-263: Remove account có posts imminent (< 60s)', () => {
        it('should reject when account has posts scheduled within 60 seconds', async () => {
            const groupId = 'group-123';
            const userId = 'user-123';
            const accountId = 'account-1';
            const request: RemoveAccountRequest = {
                groupId,
                userId,
                accountId
            };

            const imminentTime = new Date();
            imminentTime.setSeconds(imminentTime.getSeconds() + 30);

            const mockGroup = ScheduleGroup.create({
                userId,
                platform: 'facebook',
                content: 'content',
                scheduleTimes: [imminentTime],
                accountIds: [accountId],
                timezone: 'UTC'
            });

            mockGroupRepository.findById.mockResolvedValue(mockGroup);
            mockPostRepository.findByGroupFilter.mockImplementation(async (filter) => {
                if (filter.status === PostStatus.PUBLISHING) return [];
                if (filter.status === PostStatus.SCHEDULED) {
                    return [{
                        id: { value: 'post-1' },
                        scheduledTime: { value: imminentTime }
                    }] as any;
                }
                return [];
            });

            await expect(useCase.execute(request, 'request-imminent'))
                .rejects
                .toThrow(/scheduled to publish within 60 seconds/);
        });
    });
});
