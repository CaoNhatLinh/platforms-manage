import { ScheduleGroup, ScheduleGroupId, GroupStatus } from '../../../domain/entities/ScheduleGroup';
import { Post, PostStatus, ContentSource } from '../../../domain/entities/Post';
import { IScheduleGroupRepository } from '../../../domain/ports/IScheduleGroupRepository';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ScheduledTime } from '../../../domain/value-objects/ScheduledTime';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class DuplicateScheduleGroupUseCase {
    constructor(
        private readonly groupRepository: IScheduleGroupRepository,
        private readonly postRepository: IPostRepository,
        private readonly logger: ILogger
    ) { }

    public async execute(
        originalGroupId: string,
        userId: string,
        requestId: string
    ): Promise<ScheduleGroup> {
        return this.duplicateGroup(originalGroupId, userId, 0, requestId);
    }

    public async executeWithOffset(
        originalGroupId: string,
        userId: string,
        timeOffsetMs: number,
        requestId: string
    ): Promise<ScheduleGroup> {
        return this.duplicateGroup(originalGroupId, userId, timeOffsetMs, requestId);
    }

    private async duplicateGroup(
        originalGroupId: string,
        userId: string,
        timeOffsetMs: number,
        requestId: string
    ): Promise<ScheduleGroup> {
        // 1. Validation
        if (timeOffsetMs > 365 * 24 * 60 * 60 * 1000) {
            throw new ValidationError(
                {
                    requestId,
                    businessId: userId,
                    platform: 'system',
                    action: 'duplicate_schedule_group',
                    metadata: { originalGroupId, timeOffsetMs, maxAllowed: 365 * 24 * 60 * 60 * 1000 },
                },
                'Time offset too large'
            );
        }

        const group = await this.groupRepository.findById({ value: originalGroupId });
        if (!group) {
            throw new DomainError({
                code: ErrorCode.NOT_FOUND,
                severity: ErrorSeverity.MEDIUM,
                safeMessage: 'Group not found',
                context: {
                    requestId,
                    businessId: userId,
                    platform: 'system',
                    action: 'duplicate_schedule_group',
                    metadata: { originalGroupId },
                },
                isRecoverable: false,
            });
        }

        if (group.userId !== userId) {
            throw new DomainError({
                code: ErrorCode.UNAUTHORIZED,
                severity: ErrorSeverity.MEDIUM,
                safeMessage: 'Group does not belong to user',
                context: {
                    requestId,
                    businessId: userId,
                    platform: 'system',
                    action: 'duplicate_schedule_group',
                    metadata: { originalGroupId },
                },
                isRecoverable: false,
            });
        }

        if (group.status === GroupStatus.ARCHIVED) {
            throw new ValidationError(
                {
                    requestId,
                    businessId: userId,
                    platform: 'system',
                    action: 'duplicate_schedule_group',
                    metadata: { originalGroupId, groupStatus: group.status },
                },
                'Cannot duplicate archived group'
            );
        }

        // 2. Duplicate Group
        const newGroupId = IdGenerator.generateGroupId();
        const newScheduleTimes = group.scheduleTimes.map(entry => {
            const newTime = new Date(entry.time.getTime() + timeOffsetMs);
            return {
                time: newTime,
                status: 'pending' as const
            };
        });

        const newGroup = ScheduleGroup.create({
            id: { value: newGroupId },
            userId,
            platform: group.platform,
            content: group.content,
            mediaUrls: group.mediaUrls,
            scheduleTimes: newScheduleTimes.map(t => t.time),
            accountIds: group.accountIds,
            timezone: group.timezone
        }).pause();

        // 3. Duplicate Posts
        const originalPosts = await this.postRepository.findByGroupId(originalGroupId);
        const postsToDuplicate = originalPosts.filter(post => post.status === PostStatus.SCHEDULED);

        const newPosts: Post[] = [];

        for (const post of postsToDuplicate) {
            const newPostId = IdGenerator.generatePostId();
            let newScheduledTime: ScheduledTime | null = null;

            if (post.scheduledTime) {
                newScheduledTime = ScheduledTime.create(
                    new Date(post.scheduledTime.value.getTime() + timeOffsetMs),
                    true // Skip validation for duplication/draft logic if needed, or false to enforce
                );
            }

            const newPost = Post.create({
                id: { value: newPostId },
                userId: { value: userId },
                content: post.content,
                media: post.media,
                targetAccounts: post.targetAccounts,
                scheduledTime: newScheduledTime,
                platform: post.platform,
                status: PostStatus.DRAFT, // Always draft for new group
                groupId: newGroupId,
                contentSource: ContentSource.GROUP,
                displayTimezone: post.displayTimezone,
                isDetachedSchedule: false
            });

            newPosts.push(newPost);
        }

        // 4. Persistence
        await this.groupRepository.create(newGroup);

        // Batch save posts
        await Promise.all(newPosts.map(post => this.postRepository.save(post)));

        this.logger.info('Group duplicated successfully', {
            requestId,
            metadata: {
                originalGroupId,
                newGroupId,
                postsDuplicated: newPosts.length,
                timeOffsetMs
            }
        });

        return newGroup;
    }
}
