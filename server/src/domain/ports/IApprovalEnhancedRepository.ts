import { CommentReaction, EmojiType, ReactionSummary } from '../entities/CommentReaction';
import { PostVersion, VersionChange } from '../entities/PostVersion';
import { ApprovalDeadline, UrgencyLevel, DeadlineReminder } from '../entities/ApprovalDeadline';
import { QuickReplyTemplate, TemplateCategory } from '../entities/QuickReplyTemplate';
import { UserReadReceipt, CommentReadSummary } from '../entities/UserReadReceipt';
import {
  ReviewerStats,
  TeamPerformanceSummary,
  BottleneckAlert,
  PostApprovalStats,
  CreatorStats,
  ApprovalDashboard,
} from '../entities/ApprovalMetrics';

interface IReactionRepository {
  addReaction(reaction: CommentReaction): Promise<CommentReaction>;
  removeReaction(commentId: string, userId: string, emoji: EmojiType): Promise<void>;
  findByCommentId(commentId: string): Promise<CommentReaction[]>;
  getReactionSummaries(commentIds: string[], currentUserId: string): Promise<Map<string, ReactionSummary[]>>;
  toggleReaction(reaction: CommentReaction): Promise<{ added: boolean; reaction?: CommentReaction }>;
  deleteByCommentIds(commentIds: string[]): Promise<number>;
}

interface IVersionRepository {
  save(version: PostVersion): Promise<PostVersion>;
  findByPostId(postId: string): Promise<PostVersion[]>;
  findByPostIdAndVersion(postId: string, version: number): Promise<PostVersion | null>;
  getLatestVersionNumber(postId: string): Promise<number>;
  compareVersions(postId: string, versionA: number, versionB: number): Promise<VersionChange[]>;
  deleteByPostId(postId: string): Promise<void>;
}

interface IDeadlineRepository {
  save(deadline: ApprovalDeadline): Promise<ApprovalDeadline>;
  findByPostId(postId: string): Promise<ApprovalDeadline | null>;
  findByDateRange(start: Date, end: Date): Promise<ApprovalDeadline[]>;
  findByUrgency(urgency: UrgencyLevel): Promise<ApprovalDeadline[]>;
  findNeedingReminders(): Promise<ApprovalDeadline[]>;
  deleteByPostId(postId: string): Promise<void>;
  recordReminder(postId: string, reminder: DeadlineReminder): Promise<void>;
}

interface IQuickReplyTemplateRepository {
  findAll(userId: string): Promise<QuickReplyTemplate[]>;
  findByCategory(userId: string, category: TemplateCategory): Promise<QuickReplyTemplate[]>;
  save(template: QuickReplyTemplate): Promise<QuickReplyTemplate>;
  delete(templateId: string, userId: string): Promise<void>;
  incrementUsage(templateId: string): Promise<void>;
  getMostUsed(userId: string, limit?: number): Promise<QuickReplyTemplate[]>;
}

interface IReadReceiptRepository {
  markAsRead(postId: string, userId: string, lastCommentId: string): Promise<UserReadReceipt>;
  findByPostAndUser(postId: string, userId: string): Promise<UserReadReceipt | null>;
  findByPostId(postId: string): Promise<UserReadReceipt[]>;
  getUnreadCountForUser(userId: string): Promise<number>;
  getUnreadCountsByPost(userId: string): Promise<Map<string, number>>;
  incrementUnreadForPost(postId: string, excludeUserId: string): Promise<void>;
  getCommentReadSummary(commentId: string): Promise<CommentReadSummary>;
  deleteByPostId(postId: string): Promise<void>;
}

interface IApprovalMetricsRepository {
  getTeamPerformance(businessId: string, period: 'today' | 'week' | 'month'): Promise<TeamPerformanceSummary>;
  getReviewerStats(reviewerId: string, period: 'today' | 'week' | 'month'): Promise<ReviewerStats>;
  getCreatorStats(creatorId: string, period: 'today' | 'week' | 'month'): Promise<CreatorStats>;
  getBottleneckAlerts(businessId: string): Promise<BottleneckAlert[]>;
  getDashboard(businessId: string): Promise<ApprovalDashboard>;
  getPostStats(postId: string): Promise<PostApprovalStats | null>;
  recordReviewAction(params: {
    postId: string;
    reviewerId: string;
    action: 'approved' | 'rejected' | 'revision_requested';
    timeToReviewMs: number;
  }): Promise<void>;
}

export {
  IApprovalMetricsRepository,
  IDeadlineRepository,
  IQuickReplyTemplateRepository,
  IReactionRepository,
  IReadReceiptRepository,
  IVersionRepository
};
