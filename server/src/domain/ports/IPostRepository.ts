import { Post, PostId, UserId, AccountId, PostStatus, ContentSource, ApprovalStatus } from '../entities/Post';

interface HourlyEngagementStats {
  hour: number;
  dayOfWeek: number;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalViews: number;
  avgEngagementRate: number;
}

interface GroupPostFilter {
  groupId: string;
  accountId?: string;
  status?: PostStatus | PostStatus[];
  includeDeleted?: boolean;
  contentSource?: ContentSource;
  isDetachedSchedule?: boolean;
}

interface IPostRepository {
  save(post: Post): Promise<void>;
  findById(postId: PostId): Promise<Post | null>;
  findByUserId(userId: UserId): Promise<Post[]>;
  findByDateRange(
    userId: UserId,
    startDate: Date,
    endDate: Date,
    accountIds?: AccountId[]
  ): Promise<Post[]>;
  findPosts(options: {
    userId: UserId;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<Post[]>;
  findPublishedPostsForAnalysis(
    userId: UserId,
    platform: string,
    daysBack: number,
    cursor?: Date,
    pageSize?: number
  ): Promise<{ posts: Post[]; nextCursor?: Date }>;
  updateStatus(postId: PostId, status: Post['status']): Promise<void>;
  findDueScheduledPosts(until: Date): Promise<Post[]>;
  delete(postId: PostId): Promise<void>;
  tryIncrementPublishAttempts(postId: PostId, maxRetries: number): Promise<Post | null>;
  findByParentId(parentPostId: string): Promise<Post[]>;
  findByGroupId(groupId: string, includeDeleted?: boolean): Promise<Post[]>;
  findByGroupFilter(filter: GroupPostFilter): Promise<Post[]>;
  updateGroupPosts(
    groupId: string,
    updates: Partial<{
      content: string;
      mediaUrls: string[];
      firstComment: string;
    }>,
    options?: {
      includeCustomized?: boolean;
      excludeStatuses?: PostStatus[];
    }
  ): Promise<number>;
  updateGroupPostsStatus(
    groupId: string,
    fromStatus: PostStatus | PostStatus[],
    toStatus: PostStatus
  ): Promise<number>;
  updateGroupPostsStructural(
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
  ): Promise<number>;
  softDeleteGroupAccountPosts(
    groupId: string,
    accountId: string,
    deletedBy: string
  ): Promise<number>;
  softDeleteGroupPosts(groupId: string, deletedBy: string): Promise<number>;
  hardDeleteGroupPosts(groupId: string): Promise<number>;
  hasPublishingPosts(groupId: string): Promise<boolean>;
  countPostsByStatus(groupId: string): Promise<Record<PostStatus, number>>;
  restoreGroupPosts(groupId: string): Promise<number>;
  cleanupExpiredPosts(retentionDays: number): Promise<number>;
  findStuckPublishingPosts(stuckThreshold: Date): Promise<Post[]>;
  recoverStuckPublishingPosts(stuckThreshold: Date): Promise<number>;
  update(post: Post): Promise<void>;
  findByApprovalStatus(
    approvalStatuses: ApprovalStatus[],
    options?: { limit?: number; offset?: number }
  ): Promise<Post[]>;
  findAllByStatusAndDate(statuses: PostStatus[], before: Date): Promise<Post[]>;
  findAllByApprovalStatusAndDate(approvalStatuses: ApprovalStatus[], before: Date): Promise<Post[]>;
}

export {
  GroupPostFilter,
  HourlyEngagementStats,
  IPostRepository
};
