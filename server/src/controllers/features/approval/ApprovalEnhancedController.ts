
import { Response } from 'express';

import { BaseController } from '../../base.controller';
import { AuthenticatedRequest } from '../../../types';
import { createLogger } from '../../../utils/logger';
import { ApprovalEnhancedUseCase } from '../../../application/use-cases/approval/ApprovalEnhancedUseCase';
import { ReviewPostUseCase } from '../../../application/use-cases/approval/ReviewPostUseCase';

export class ApprovalEnhancedController extends BaseController {
  private readonly logger = createLogger('ApprovalEnhancedController');

  constructor(
    private approvalEnhancedUseCase: ApprovalEnhancedUseCase,
    private reviewPostUseCase?: ReviewPostUseCase
  ) {
    super();
  }
  public toggleReaction = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { commentId, postId, emoji } = req.body;

      if (!commentId || !postId || !emoji) {
        this.sendBadRequest(res, 'commentId, postId, and emoji are required');
        return;
      }

      const result = await this.approvalEnhancedUseCase.toggleReaction(
        {
          userId,
          userName: req.user?.displayName || req.user?.email || userId,
          commentId,
          postId,
          emoji,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getReactions = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const commentId = req.params.commentId as string;

      const result = await this.approvalEnhancedUseCase.getReactions({
        commentIds: [commentId],
        currentUserId: userId,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getTemplates = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const category = req.query.category as string | undefined;

      const result = await this.approvalEnhancedUseCase.getTemplates({
        userId,
        category: category as any,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public createTemplate = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { title, text, category, emoji } = req.body;

      if (!title || !text || !category) {
        this.sendBadRequest(res, 'title, text, and category are required');
        return;
      }

      const result = await this.approvalEnhancedUseCase.createTemplate(
        { userId, title, text, category, emoji },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Template created', 201);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deleteTemplate = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const templateId = req.params.templateId as string;

      await this.approvalEnhancedUseCase.deleteTemplate(templateId, userId);

      this.sendSuccess(res, { deleted: true }, 'Template deleted');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public markAsRead = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postId, lastCommentId } = req.body;

      if (!postId || !lastCommentId) {
        this.sendBadRequest(res, 'postId and lastCommentId are required');
        return;
      }

      const result = await this.approvalEnhancedUseCase.markAsRead({
        userId,
        userName: req.user?.displayName || req.user?.email || userId,
        postId,
        lastCommentId,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getUnreadCounts = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const result = await this.approvalEnhancedUseCase.getUnreadCounts({ userId });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public setDeadline = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.postId as string;
      const { deadline, assignedTo, assignedToName } = req.body;

      if (!deadline) {
        this.sendBadRequest(res, 'deadline is required');
        return;
      }

      const parsedDeadline = new Date(deadline);
      if (isNaN(parsedDeadline.getTime())) {
        this.sendBadRequest(res, 'deadline must be a valid date');
        return;
      }

      const result = await this.approvalEnhancedUseCase.setDeadline(
        {
          postId,
          deadline: parsedDeadline,
          userId,
          userName: req.user?.displayName || req.user?.email || userId,
          assignedTo,
          assignedToName,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Deadline set');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getDeadline = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.postId as string;

      const result = await this.approvalEnhancedUseCase.getDeadline(postId);

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public removeDeadline = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.postId as string;

      await this.approvalEnhancedUseCase.removeDeadline(postId, userId);

      this.sendSuccess(res, { removed: true }, 'Deadline removed');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getVersions = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.postId as string;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await this.approvalEnhancedUseCase.getVersions({ postId, userId });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getDashboard = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const result = await this.approvalEnhancedUseCase.getDashboard({
        businessId: userId,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getTeamPerformance = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const period = (req.query.period as string) || 'week';

      const result = await this.approvalEnhancedUseCase.getTeamPerformance({
        businessId: userId,
        period: period as 'today' | 'week' | 'month',
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getBottlenecks = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const result = await this.approvalEnhancedUseCase.getBottlenecks({
        businessId: userId,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public bulkAction = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { action, postIds, comment, deadline, reviewerId } = req.body;

      if (!action || !postIds || !Array.isArray(postIds) || postIds.length === 0) {
        this.sendBadRequest(res, 'action and postIds are required');
        return;
      }

      const validActions = ['approve', 'reject', 'request_revision'];
      if (!validActions.includes(action)) {
        this.sendBadRequest(res, `Invalid action: ${action}. Must be one of: ${validActions.join(', ')}`);
        return;
      }

      if (!this.reviewPostUseCase) {
        this.sendError(res, new Error('Bulk actions not configured'));
        return;
      }
      const actionMap: Record<string, string> = {
        'approve': 'approve',
        'reject': 'reject',
        'request_revision': 'request_revision',
      };

      const result = await this.reviewPostUseCase.execute(
        {
          reviewerId: userId,
          reviewerName: req.user?.displayName || req.user?.email || userId,
          postIds,
          action: actionMap[action] as any,
          message: comment,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, {
        success: result.successCount,
        failed: result.totalCount - result.successCount,
        action,
        results: result.results,
      }, `Bulk ${action} completed`);
    } catch (error) {
      this.sendError(res, error);
    }
  };
}
