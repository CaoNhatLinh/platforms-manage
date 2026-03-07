/**
 * ApprovalEnhancedUseCase
 *
 * Handles enhanced approval features:
 * - Emoji reactions
 * - Quick reply templates
 * - Read receipts
 * - Deadlines
 * - Version history
 * - Metrics
 */

import { CommentReaction, EmojiType, ReactionSummary, ALLOWED_EMOJIS } from '../../../domain/entities/CommentReaction';
import { QuickReplyTemplate, TemplateCategory } from '../../../domain/entities/QuickReplyTemplate';
import { UserReadReceipt } from '../../../domain/entities/UserReadReceipt';
import { ApprovalDeadline } from '../../../domain/entities/ApprovalDeadline';
import { PostVersion } from '../../../domain/entities/PostVersion';
import { ApprovalDashboard, TeamPerformanceSummary, BottleneckAlert } from '../../../domain/entities/ApprovalMetrics';
import {
  IReactionRepository,
  IQuickReplyTemplateRepository,
  IReadReceiptRepository,
  IDeadlineRepository,
  IVersionRepository,
  IApprovalMetricsRepository,
} from '../../../domain/ports/IApprovalEnhancedRepository';
import { INotificationRepository, NotificationSeverity } from '../../../domain/ports/INotificationRepository';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ApprovalLifecycleUseCase } from './ApprovalLifecycleUseCase';

// ─── Toggle Reaction ─────────────────────────────────────

export interface ToggleReactionRequest {
  userId: string;
  userName: string;
  userAvatar?: string;
  commentId: string;
  postId: string;
  emoji: EmojiType;
}

export interface ToggleReactionResponse {
  success: boolean;
  added: boolean;
  reaction?: CommentReaction;
  summary: ReactionSummary[];
}

// ─── Get Reactions ─────────────────────────────────────

export interface GetReactionsRequest {
  commentIds: string[];
  currentUserId: string;
}

export interface GetReactionsResponse {
  success: boolean;
  reactions: Map<string, ReactionSummary[]>;
}

// ─── Quick Reply Templates ─────────────────────────────────────

export interface GetTemplatesRequest {
  userId: string;
  category?: TemplateCategory;
}

export interface GetTemplatesResponse {
  success: boolean;
  templates: QuickReplyTemplate[];
}

export interface CreateTemplateRequest {
  userId: string;
  category: TemplateCategory;
  title: string;
  text: string;
  emoji?: string;
}

export interface CreateTemplateResponse {
  success: boolean;
  template: QuickReplyTemplate;
}

// ─── Read Receipts ─────────────────────────────────────

export interface MarkAsReadRequest {
  userId: string;
  userName: string;
  postId: string;
  lastCommentId: string;
}

export interface GetUnreadCountsRequest {
  userId: string;
}

export interface GetUnreadCountsResponse {
  success: boolean;
  totalUnread: number;
  byPost: Record<string, number>;
}

// ─── Deadline ─────────────────────────────────────

export interface SetDeadlineRequest {
  userId: string;
  userName: string;
  postId: string;
  deadline: Date;
  assignedTo?: string;
  assignedToName?: string;
}

export interface SetDeadlineResponse {
  success: boolean;
  deadline: ApprovalDeadline;
}

export interface GetDeadlineResponse {
  success: boolean;
  deadline: ApprovalDeadline | null;
}

// ─── Version History ─────────────────────────────────────

export interface GetVersionsRequest {
  postId: string;
}

export interface GetVersionsResponse {
  success: boolean;
  versions: PostVersion[];
}

// ─── Dashboard/Metrics ─────────────────────────────────────

export interface GetDashboardRequest {
  businessId: string;
}

export interface GetDashboardResponse {
  success: boolean;
  dashboard: ApprovalDashboard;
}

export interface GetTeamPerformanceRequest {
  businessId: string;
  period: 'today' | 'week' | 'month';
}

export interface GetTeamPerformanceResponse {
  success: boolean;
  performance: TeamPerformanceSummary;
}

export interface GetBottlenecksRequest {
  businessId: string;
}

export interface GetBottlenecksResponse {
  success: boolean;
  alerts: BottleneckAlert[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// USE CASE
// ═══════════════════════════════════════════════════════════════════════════════

export class ApprovalEnhancedUseCase {
  constructor(
    private readonly reactionRepository: IReactionRepository,
    private readonly templateRepository: IQuickReplyTemplateRepository,
    private readonly readReceiptRepository: IReadReceiptRepository,
    private readonly deadlineRepository: IDeadlineRepository,
    private readonly versionRepository: IVersionRepository,
    private readonly metricsRepository: IApprovalMetricsRepository,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort,
    private readonly notificationRepository?: INotificationRepository,
    private readonly postRepository?: IPostRepository,
    private readonly lifecycleUseCase?: ApprovalLifecycleUseCase
  ) { }

  // ─── Reactions ─────────────────────────────────────

  async toggleReaction(
    request: ToggleReactionRequest,
    requestId: string
  ): Promise<ToggleReactionResponse> {
    this.logger.info('Toggling reaction', {
      requestId,
      businessId: request.userId,
      action: 'toggle_reaction',
      metadata: { commentId: request.commentId, emoji: request.emoji },
    });

    if (!ALLOWED_EMOJIS.includes(request.emoji)) {
      throw new Error(`Invalid emoji: ${request.emoji}`);
    }

    const reaction = CommentReaction.create({
      id: { value: IdGenerator.generateReactionId() },
      commentId: request.commentId,
      userId: request.userId,
      userName: request.userName,
      userAvatar: request.userAvatar,
      emoji: request.emoji,
    });

    const result = await this.reactionRepository.toggleReaction(reaction);
    const summaries = await this.reactionRepository.getReactionSummaries(
      [request.commentId],
      request.userId
    );

    // Emit socket event for real-time update
    if (this.socketPort) {
      this.socketPort.emitToRoom(`approval:${request.postId}`, 'approval:reaction', {
        commentId: request.commentId,
        added: result.added,
        emoji: request.emoji,
        userId: request.userId,
        userName: request.userName,
        summary: summaries.get(request.commentId) || [],
      });
    }

    return {
      success: true,
      added: result.added,
      reaction: result.reaction,
      summary: summaries.get(request.commentId) || [],
    };
  }

  async getReactions(request: GetReactionsRequest): Promise<GetReactionsResponse> {
    const reactions = await this.reactionRepository.getReactionSummaries(
      request.commentIds,
      request.currentUserId
    );
    return { success: true, reactions };
  }

  // ─── Quick Reply Templates ─────────────────────────────────────

  async getTemplates(request: GetTemplatesRequest): Promise<GetTemplatesResponse> {
    const templates = request.category
      ? await this.templateRepository.findByCategory(request.userId, request.category)
      : await this.templateRepository.findAll(request.userId);

    return { success: true, templates };
  }

  async createTemplate(
    request: CreateTemplateRequest,
    requestId: string
  ): Promise<CreateTemplateResponse> {
    this.logger.info('Creating quick reply template', {
      requestId,
      businessId: request.userId,
      action: 'create_template',
    });

    const template = QuickReplyTemplate.create({
      id: { value: IdGenerator.generateTemplateId() },
      userId: request.userId,
      category: request.category,
      title: request.title,
      text: request.text,
      emoji: request.emoji,
    });

    await this.templateRepository.save(template);
    return { success: true, template };
  }

  async deleteTemplate(templateId: string, userId: string): Promise<void> {
    await this.templateRepository.delete(templateId, userId);
  }

  async useTemplate(templateId: string): Promise<void> {
    await this.templateRepository.incrementUsage(templateId);
  }

  // ─── Read Receipts ─────────────────────────────────────

  async markAsRead(request: MarkAsReadRequest): Promise<UserReadReceipt> {
    const receipt = await this.readReceiptRepository.markAsRead(
      request.postId,
      request.userId,
      request.lastCommentId
    );

    // Emit socket event
    if (this.socketPort) {
      this.socketPort.emitToRoom(`approval:${request.postId}`, 'approval:read', {
        postId: request.postId,
        userId: request.userId,
        userName: request.userName,
        lastCommentId: request.lastCommentId,
      });
    }

    return receipt;
  }

  async getUnreadCounts(request: GetUnreadCountsRequest): Promise<GetUnreadCountsResponse> {
    const [totalUnread, byPostMap] = await Promise.all([
      this.readReceiptRepository.getUnreadCountForUser(request.userId),
      this.readReceiptRepository.getUnreadCountsByPost(request.userId),
    ]);

    const byPost: Record<string, number> = {};
    byPostMap.forEach((count, postId) => {
      byPost[postId] = count;
    });

    return { success: true, totalUnread, byPost };
  }

  // ─── Deadlines ─────────────────────────────────────

  async setDeadline(
    request: SetDeadlineRequest,
    requestId: string
  ): Promise<SetDeadlineResponse> {
    this.logger.info('Setting approval deadline', {
      requestId,
      businessId: request.userId,
      action: 'set_deadline',
      metadata: { postId: request.postId, deadline: request.deadline },
    });
    if (this.postRepository) {
      const post = await this.postRepository.findById({ value: request.postId });
      if (!post) {
        throw new Error(`Post ${request.postId} not found`);
      }
      if (post.userId.value !== request.userId && request.assignedTo !== request.userId) {
        this.logger.warn('User attempted to set deadline on post they do not own', {
          requestId,
          businessId: request.userId,
          action: 'set_deadline_denied',
          metadata: { postId: request.postId, postOwner: post.userId.value },
        });
      }
    }
    const now = new Date();
    if (request.deadline.getTime() <= now.getTime()) {
      throw new Error('Deadline must be in the future');
    }
    const existing = await this.deadlineRepository.findByPostId(request.postId);
    const id = existing?.id.value || IdGenerator.generateDeadlineId();
    const deadline = ApprovalDeadline.create({
      id: { value: id },
      postId: request.postId,
      deadline: request.deadline,
      setBy: request.userId,
      setByName: request.userName,
      assignedTo: request.assignedTo,
      assignedToName: request.assignedToName,
    });

    await this.deadlineRepository.save(deadline);
    if (this.socketPort) {
      this.socketPort.emitToRoom(`approval:${request.postId}`, 'approval:deadline', {
        postId: request.postId,
        deadline: deadline.toJSON(),
      });
    }

    return { success: true, deadline };
  }

  async getDeadline(postId: string): Promise<GetDeadlineResponse> {
    const deadline = await this.deadlineRepository.findByPostId(postId);
    return { success: true, deadline };
  }

  async removeDeadline(postId: string, userId?: string): Promise<void> {
    if (this.postRepository && userId) {
      const post = await this.postRepository.findById({ value: postId });
      if (!post) {
        throw new Error(`Post ${postId} not found`);
      }
    }
    await this.deadlineRepository.deleteByPostId(postId);
  }

  // ─── Version History ─────────────────────────────────────

  async getVersions(request: GetVersionsRequest & { userId?: string }): Promise<GetVersionsResponse> {
    if (this.postRepository && request.userId) {
      const post = await this.postRepository.findById({ value: request.postId });
      if (!post) {
        throw new Error(`Post ${request.postId} not found`);
      }
    }
    const versions = await this.versionRepository.findByPostId(request.postId);
    return { success: true, versions };
  }

  async createVersion(params: {
    postId: string;
    content: string;
    media: Array<{ url: string; type: 'image' | 'video'; thumbnailUrl?: string }>;
    firstComment?: string;
    scheduledTime: Date | null;
    targetAccountIds: string[];
    userId: string;
    userName: string;
    userAvatar?: string;
  }): Promise<PostVersion> {
    const latestVersion = await this.versionRepository.getLatestVersionNumber(params.postId);
    const newVersion = latestVersion + 1;

    let changes: Array<{ field: string; oldValue: unknown; newValue: unknown }> = [];
    if (latestVersion > 0) {
      const prevVersion = await this.versionRepository.findByPostIdAndVersion(
        params.postId,
        latestVersion
      );
      if (prevVersion) {
        // Compare and compute changes
        if (prevVersion.content !== params.content) {
          changes.push({ field: 'content', oldValue: prevVersion.content, newValue: params.content });
        }
        // Add more comparisons as needed
      }
    }

    const version = PostVersion.create({
      id: { value: IdGenerator.generateVersionId() },
      postId: params.postId,
      version: newVersion,
      content: params.content,
      media: params.media,
      firstComment: params.firstComment,
      scheduledTime: params.scheduledTime,
      targetAccountIds: params.targetAccountIds,
      userId: params.userId,
      userName: params.userName,
      userAvatar: params.userAvatar,
      changes: changes as any,
    });

    await this.versionRepository.save(version);
    return version;
  }

  // ─── Dashboard/Metrics ─────────────────────────────────────

  async getDashboard(request: GetDashboardRequest): Promise<GetDashboardResponse> {
    const dashboard = await this.metricsRepository.getDashboard(request.businessId);
    return { success: true, dashboard };
  }

  async getTeamPerformance(
    request: GetTeamPerformanceRequest
  ): Promise<GetTeamPerformanceResponse> {
    const performance = await this.metricsRepository.getTeamPerformance(
      request.businessId,
      request.period
    );
    return { success: true, performance };
  }

  async getBottlenecks(request: GetBottlenecksRequest): Promise<GetBottlenecksResponse> {
    const alerts = await this.metricsRepository.getBottleneckAlerts(request.businessId);
    return { success: true, alerts };
  }
  async processDeadlineReminders(requestId: string): Promise<number> {
    try {
      const deadlinesNeedingReminders = await this.deadlineRepository.findNeedingReminders();

      if (deadlinesNeedingReminders.length === 0) return 0;

      this.logger.info(`Processing ${deadlinesNeedingReminders.length} deadline reminders`, {
        requestId,
        businessId: 'system',
        action: 'process_deadline_reminders',
      });

      let sentCount = 0;

      for (const deadline of deadlinesNeedingReminders) {
        try {
          const hoursRemaining = deadline.getHoursRemaining();
          const urgencyLevel = deadline.getUrgencyLevel();
          const recipientId = deadline.assignedTo || deadline.setBy;
          const recipientName = deadline.assignedToName || deadline.setByName;
          let message: string;
          let severity: NotificationSeverity;

          if (hoursRemaining <= 2) {
            message = `⚠️ Urgent: Approval deadline in ${Math.max(0, Math.round(hoursRemaining * 60))} minutes for post review`;
            severity = 'warning';
          } else if (hoursRemaining <= 8) {
            message = `Approval deadline in ${Math.round(hoursRemaining)} hours - please review soon`;
            severity = 'warning';
          } else {
            message = `Reminder: Approval deadline in ${Math.round(hoursRemaining)} hours`;
            severity = 'info';
          }

          // Save notification to DB
          if (this.notificationRepository) {
            await this.notificationRepository.create({
              userId: recipientId,
              type: 'approval_deadline_reminder',
              severity,
              postId: deadline.postId,
              message,
            });
          }

          // Send real-time socket notification
          if (this.socketPort) {
            this.socketPort.emitToUser(recipientId, 'notification:deadline_reminder', {
              type: 'approval_deadline_reminder',
              postId: deadline.postId,
              deadline: deadline.deadline.toISOString(),
              hoursRemaining: Math.round(hoursRemaining * 10) / 10,
              urgencyLevel,
              recipientName,
              message,
              timestamp: new Date().toISOString(),
            });
          }

          // Record reminder sent
          await this.deadlineRepository.recordReminder(deadline.postId, {
            sentAt: new Date(),
            type: 'in_app',
            recipientId,
          });

          sentCount++;
        } catch (err) {
          this.logger.error(`Failed to process reminder for deadline ${deadline.id.value}`, {
            requestId,
            businessId: 'system',
            action: 'process_deadline_reminder_single',
          }, err as Error);
        }
      }

      return sentCount;
    } catch (err) {
      this.logger.error('Failed to process deadline reminders', {
        requestId,
        businessId: 'system',
        action: 'process_deadline_reminders',
      }, err as Error);
      return 0;
    }
  }
  async processOverdueDeadlines(requestId: string): Promise<number> {
    try {
      const overdueDeadlines = await this.deadlineRepository.findByUrgency('overdue');
      const unescalated = overdueDeadlines.filter(d => !d.escalatedAt);
      if (unescalated.length === 0) return 0;

      this.logger.info(`Processing ${unescalated.length} overdue deadlines for escalation`, {
        requestId,
        businessId: 'system',
        action: 'process_overdue_deadlines',
      });

      let processedCount = 0;

      for (const deadline of unescalated) {
        try {
          const hoursOverdue = Math.abs(deadline.getHoursRemaining());
          const message = `🚨 Approval deadline expired ${hoursOverdue < 1
            ? `${Math.round(hoursOverdue * 60)} minutes`
            : `${Math.round(hoursOverdue)} hours`
            } ago - immediate action required`;

          const escalated = deadline.withEscalation();
          await this.deadlineRepository.save(escalated);
          if (this.lifecycleUseCase) {
            try {
              await this.lifecycleUseCase.handleDeadlineExpired(deadline.postId, requestId);
            } catch (lifecycleError) {
              this.logger.error('Failed to handle lifecycle after deadline expired', {
                requestId,
                metadata: { postId: deadline.postId, error: (lifecycleError as Error).message }
              });
            }
          }
          if (this.notificationRepository) {
            await this.notificationRepository.create({
              userId: deadline.setBy,
              type: 'approval_deadline_expired',
              severity: 'error',
              postId: deadline.postId,
              message,
            });
          }
          if (deadline.assignedTo && deadline.assignedTo !== deadline.setBy) {
            if (this.notificationRepository) {
              await this.notificationRepository.create({
                userId: deadline.assignedTo,
                type: 'approval_deadline_expired',
                severity: 'error',
                postId: deadline.postId,
                message,
              });
            }
          }

          // Send real-time socket events
          if (this.socketPort) {
            const eventData = {
              type: 'approval_deadline_expired',
              postId: deadline.postId,
              deadline: deadline.deadline.toISOString(),
              hoursOverdue: Math.round(hoursOverdue * 10) / 10,
              escalatedAt: new Date().toISOString(),
              message,
              timestamp: new Date().toISOString(),
            };

            this.socketPort.emitToUser(deadline.setBy, 'notification:deadline_expired', eventData);

            if (deadline.assignedTo && deadline.assignedTo !== deadline.setBy) {
              this.socketPort.emitToUser(deadline.assignedTo, 'notification:deadline_expired', eventData);
            }

            // Also emit to the approval room so any open review panel updates
            this.socketPort.emitToRoom(`approval:${deadline.postId}`, 'approval:deadline_expired', {
              postId: deadline.postId,
              escalatedAt: new Date().toISOString(),
              hoursOverdue: Math.round(hoursOverdue * 10) / 10,
            });
          }

          processedCount++;
        } catch (err) {
          this.logger.error(`Failed to process overdue deadline ${deadline.id.value}`, {
            requestId,
            businessId: 'system',
            action: 'process_overdue_deadline_single',
          }, err as Error);
        }
      }

      return processedCount;
    } catch (err) {
      this.logger.error('Failed to process overdue deadlines', {
        requestId,
        businessId: 'system',
        action: 'process_overdue_deadlines',
      }, err as Error);
      return 0;
    }
  }
}
