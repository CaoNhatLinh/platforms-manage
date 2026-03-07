
import { ApprovalAction, ApprovalComment } from '../../../domain/entities/ApprovalComment';
import { ApprovalStatus, Post, PostStatus } from '../../../domain/entities/Post';
import { IApprovalCommentRepository } from '../../../domain/ports/IApprovalCommentRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';

export class ApprovalLifecycleUseCase {
    constructor(
        private readonly postRepository: IPostRepository,
        private readonly commentRepository: IApprovalCommentRepository,
        private readonly logger: ILogger,
        private readonly socketPort?: ISocketPort
    ) { }

    async handleAfterApproved(postId: string, requestId: string): Promise<void> {
        const post = await this.postRepository.findById({ value: postId });
        if (!post || post.approvalStatus !== ApprovalStatus.APPROVED) {
            return;
        }

        if (post.hasSchedule()) {
            const scheduledPost = post.scheduleToPublish();
            await this.postRepository.save(scheduledPost);

            this.logger.info('Post automatically scheduled after approval', {
                requestId,
                businessId: post.userId.value,
                action: 'auto_schedule_after_approval',
                metadata: { postId },
            });

            this.emitToUser(post, 'post:scheduled', {
                postId,
                status: PostStatus.SCHEDULED,
                scheduledAt: post.scheduledTime!.value.toISOString(),
            });
            return;
        }

        const immediatePost = post.scheduleForImmediatePublish();
        await this.postRepository.save(immediatePost);

        this.logger.info('Post scheduled for immediate publish after approval', {
            requestId,
            businessId: post.userId.value,
            action: 'auto_publish_after_approval',
            metadata: { postId },
        });

        this.emitToUser(post, 'post:auto_publish', {
            postId,
            status: PostStatus.SCHEDULED,
            message: 'Post approved and queued for immediate publishing',
        });
    }

    async handleDeadlineExpired(postId: string, requestId: string): Promise<void> {
        const post = await this.postRepository.findById({ value: postId });
        if (!post || post.approvalStatus !== ApprovalStatus.PENDING_APPROVAL) {
            return;
        }

        const expiredPost = post.expire();
        await this.postRepository.save(expiredPost);

        const systemComment = ApprovalComment.createAction({
            id: { value: IdGenerator.generateCommentId() },
            postId,
            userId: 'system',
            userName: 'System',
            action: ApprovalAction.EXPIRED,
            text: 'Approval deadline has expired. This post will not be published.',
        });
        await this.commentRepository.save(systemComment);

        this.logger.warn('Post approval deadline expired', {
            requestId,
            businessId: post.userId.value,
            action: 'deadline_expired',
            metadata: { postId },
        });

        this.emitToUser(post, 'approval:deadline_expired', {
            postId,
            status: ApprovalStatus.EXPIRED,
        });
    }

    async handleDeadlineMissed(postId: string, requestId: string): Promise<void> {
        const post = await this.postRepository.findById({ value: postId });
        if (!post || post.approvalStatus !== ApprovalStatus.PENDING_APPROVAL) {
            return;
        }

        const missedPost = post.missDeadline();
        await this.postRepository.save(missedPost);

        const systemComment = ApprovalComment.createAction({
            id: { value: IdGenerator.generateCommentId() },
            postId,
            userId: 'system',
            userName: 'System',
            action: ApprovalAction.MISSED_DEADLINE,
            text: 'Post has missed its approval deadline. Escalating to management.',
        });
        await this.commentRepository.save(systemComment);

        this.logger.warn('Post missed deadline', {
            requestId,
            businessId: post.userId.value,
            action: 'deadline_missed',
            metadata: { postId },
        });

        this.emitToUser(post, 'approval:deadline_missed', {
            postId,
            status: ApprovalStatus.MISSED_DEADLINE,
        });
    }

    private emitToUser(post: Post, event: string, data: Record<string, unknown>): void {
        if (!this.socketPort) {
            return;
        }
        this.socketPort.emitToUser(post.userId.value, event, data);
    }
}
