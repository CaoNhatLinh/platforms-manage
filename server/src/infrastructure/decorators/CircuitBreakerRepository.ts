import { Post, PostId, UserId, AccountId, PostStatus, ApprovalStatus } from '../../domain/entities/Post';
import { ILogger } from '../../domain/ports/ILogger';
import { IPostRepository, GroupPostFilter } from '../../domain/ports/IPostRepository';
import { CircuitBreakerRegistry } from '../resilience/CircuitBreaker';
export class CircuitBreakerRepository implements IPostRepository {
  private readonly breaker = CircuitBreakerRegistry.getBreaker('database', {
    failureThreshold: 5,
    resetTimeout: 30000,
  });

  constructor(
    private readonly repository: IPostRepository,
    private readonly logger: ILogger
  ) { }

  async save(post: Post): Promise<void> {
    return this.breaker.execute(() => this.repository.save(post));
  }

  async findById(postId: PostId): Promise<Post | null> {
    return this.breaker.execute(() => this.repository.findById(postId));
  }

  async findByUserId(userId: UserId): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findByUserId(userId));
  }

  async findByDateRange(
    userId: UserId,
    startDate: Date,
    endDate: Date,
    accountIds?: AccountId[]
  ): Promise<Post[]> {
    return this.breaker.execute(() =>
      this.repository.findByDateRange(userId, startDate, endDate, accountIds)
    );
  }

  async findPosts(options: {
    userId: UserId;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findPosts(options));
  }

  async updateStatus(postId: PostId, status: Post['status']): Promise<void> {
    return this.breaker.execute(() => this.repository.updateStatus(postId, status));
  }

  async findDueScheduledPosts(until: Date): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findDueScheduledPosts(until));
  }

  async delete(postId: PostId): Promise<void> {
    return this.breaker.execute(() => this.repository.delete(postId));
  }

  async tryIncrementPublishAttempts(postId: PostId, maxRetries: number): Promise<Post | null> {
    return this.breaker.execute(() =>
      this.repository.tryIncrementPublishAttempts(postId, maxRetries)
    );
  }

  async findByParentId(parentPostId: string): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findByParentId(parentPostId));
  }

  async findPublishedPostsForAnalysis(
    userId: UserId,
    platform: string,
    daysBack: number,
    cursor?: Date,
    pageSize?: number
  ): Promise<{ posts: Post[]; nextCursor?: Date }> {
    return this.breaker.execute(() =>
      this.repository.findPublishedPostsForAnalysis(userId, platform, daysBack, cursor, pageSize)
    );
  }

  async findByGroupId(groupId: string, includeDeleted?: boolean): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findByGroupId(groupId, includeDeleted));
  }

  async findByGroupFilter(filter: GroupPostFilter): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findByGroupFilter(filter));
  }

  async updateGroupPosts(
    groupId: string,
    updates: Partial<{ content: string; mediaUrls: string[]; firstComment: string }>,
    options?: { includeCustomized?: boolean; excludeStatuses?: PostStatus[] }
  ): Promise<number> {
    return this.breaker.execute(() => this.repository.updateGroupPosts(groupId, updates, options));
  }

  async updateGroupPostsStatus(
    groupId: string,
    fromStatus: PostStatus | PostStatus[],
    toStatus: PostStatus
  ): Promise<number> {
    return this.breaker.execute(() =>
      this.repository.updateGroupPostsStatus(groupId, fromStatus, toStatus)
    );
  }

  async updateGroupPostsStructural(
    groupId: string,
    updates: Partial<{
      scheduledTime: Date;
      timezone: string;
      status: PostStatus;
    }>,
    options?: {
      excludeStatuses?: PostStatus[];
      scheduleTimeOffset?: number;
    }
  ): Promise<number> {
    return this.breaker.execute(() =>
      this.repository.updateGroupPostsStructural(groupId, updates, options)
    );
  }

  async softDeleteGroupAccountPosts(
    groupId: string,
    accountId: string,
    deletedBy: string
  ): Promise<number> {
    return this.breaker.execute(() =>
      this.repository.softDeleteGroupAccountPosts(groupId, accountId, deletedBy)
    );
  }

  async hardDeleteGroupPosts(groupId: string): Promise<number> {
    return this.breaker.execute(() => this.repository.hardDeleteGroupPosts(groupId));
  }

  async softDeleteGroupPosts(groupId: string, deletedBy: string): Promise<number> {
    return this.breaker.execute(() => this.repository.softDeleteGroupPosts(groupId, deletedBy));
  }

  async hasPublishingPosts(groupId: string): Promise<boolean> {
    return this.breaker.execute(() => this.repository.hasPublishingPosts(groupId));
  }

  async countPostsByStatus(groupId: string): Promise<Record<PostStatus, number>> {
    return this.breaker.execute(() => this.repository.countPostsByStatus(groupId));
  }

  async restoreGroupPosts(groupId: string): Promise<number> {
    return this.breaker.execute(() => this.repository.restoreGroupPosts(groupId));
  }

  async cleanupExpiredPosts(retentionDays: number): Promise<number> {
    return this.breaker.execute(() => this.repository.cleanupExpiredPosts(retentionDays));
  }

  async findStuckPublishingPosts(stuckThreshold: Date): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findStuckPublishingPosts(stuckThreshold));
  }

  async recoverStuckPublishingPosts(stuckThreshold: Date): Promise<number> {
    return this.breaker.execute(() => this.repository.recoverStuckPublishingPosts(stuckThreshold));
  }

  async findByApprovalStatus(
    approvalStatuses: ApprovalStatus[],
    options?: { limit?: number; offset?: number }
  ): Promise<Post[]> {
    return this.breaker.execute(() =>
      this.repository.findByApprovalStatus(approvalStatuses, options)
    );
  }

  async update(post: Post): Promise<void> {
    return this.breaker.execute(() => this.repository.update(post));
  }

  async findAllByStatusAndDate(statuses: PostStatus[], before: Date): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findAllByStatusAndDate(statuses, before));
  }

  async findAllByApprovalStatusAndDate(approvalStatuses: ApprovalStatus[], before: Date): Promise<Post[]> {
    return this.breaker.execute(() => this.repository.findAllByApprovalStatusAndDate(approvalStatuses, before));
  }
}
