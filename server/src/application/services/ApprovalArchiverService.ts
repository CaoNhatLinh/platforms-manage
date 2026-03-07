
import { ApprovalStatus, PostStatus } from '../../domain/entities/Post';
import { ILogger } from '../../domain/ports/ILogger';
import { IPostRepository } from '../../domain/ports/IPostRepository';

const PUBLISHED_RETENTION_DAYS = 90;
const REJECTED_EXPIRED_RETENTION_DAYS = 30;

export class ApprovalArchiverService {
    constructor(
        private readonly postRepository: IPostRepository,
        private readonly logger: ILogger
    ) { }

    async archiveOldPosts(requestId: string): Promise<number> {
        const publishedArchived = await this.archiveByStatusAndAge(
            [PostStatus.PUBLISHED, PostStatus.CANCELLED, PostStatus.FAILED, PostStatus.PARTIAL],
            PUBLISHED_RETENTION_DAYS,
            requestId,
        );

        const rejectedExpiredArchived = await this.archiveByApprovalStatusAndAge(
            [ApprovalStatus.REJECTED, ApprovalStatus.EXPIRED],
            REJECTED_EXPIRED_RETENTION_DAYS,
            requestId,
        );

        const total = publishedArchived + rejectedExpiredArchived;

        if (total > 0) {
            this.logger.info('Archive job completed', {
                requestId,
                metadata: {
                    publishedArchived,
                    rejectedExpiredArchived,
                    total,
                },
            });
        }

        return total;
    }

    private async archiveByStatusAndAge(
        statuses: PostStatus[],
        days: number,
        requestId: string,
    ): Promise<number> {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);

        const posts = await this.postRepository.findAllByStatusAndDate(statuses, cutoff);
        if (posts.length === 0) return 0;

        let archivedCount = 0;
        for (const post of posts) {
            try {
                const archivedPost = post.archive();
                await this.postRepository.save(archivedPost);
                archivedCount++;
            } catch (err) {
                this.logger.error(`Failed to archive post ${post.id.value}`, {
                    requestId,
                    metadata: { error: (err as Error).message },
                });
            }
        }
        return archivedCount;
    }

    private async archiveByApprovalStatusAndAge(
        approvalStatuses: ApprovalStatus[],
        days: number,
        requestId: string,
    ): Promise<number> {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);

        const posts = await this.postRepository.findAllByApprovalStatusAndDate(
            approvalStatuses,
            cutoff,
        );
        if (posts.length === 0) return 0;

        let archivedCount = 0;
        for (const post of posts) {
            try {
                const archivedPost = post.archive();
                await this.postRepository.save(archivedPost);
                archivedCount++;
            } catch (err) {
                this.logger.error(`Failed to archive post ${post.id.value}`, {
                    requestId,
                    metadata: { error: (err as Error).message },
                });
            }
        }
        return archivedCount;
    }
}
