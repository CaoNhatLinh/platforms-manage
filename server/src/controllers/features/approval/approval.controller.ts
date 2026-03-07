
import { Response } from 'express';

import { BaseController } from '../../base.controller';
import { AuthenticatedRequest } from '../../../types';
import { createLogger } from '../../../utils/logger';
import { ApprovalStatus } from '../../../domain/entities/Post';
import {
  SubmitForApprovalUseCase,
  ReviewPostUseCase,
  GetPendingPostsUseCase,
  ApprovalCommentUseCase,
  ResubmitRevisionUseCase,
} from '../../../application/use-cases/approval';

export class ApprovalController extends BaseController {
  private readonly logger = createLogger('ApprovalController');

  constructor(
    private submitForApprovalUseCase: SubmitForApprovalUseCase,
    private reviewPostUseCase: ReviewPostUseCase,
    private getPendingPostsUseCase: GetPendingPostsUseCase,
    private approvalCommentUseCase: ApprovalCommentUseCase,
    private resubmitRevisionUseCase: ResubmitRevisionUseCase
  ) {
    super();
  }

  public submitForApproval = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postId, message, submitGroupPosts } = req.body;

      if (!postId) {
        this.sendBadRequest(res, 'postId is required');
        return;
      }

      const result = await this.submitForApprovalUseCase.execute(
        {
          userId,
          postId,
          userName: req.user?.displayName || req.user?.email || userId,
          message,
          submitGroupPosts: submitGroupPosts ?? false,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Post submitted for approval');
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public reviewPost = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postIds, action, message, applyToGroup } = req.body;

      if (!postIds || !Array.isArray(postIds) || postIds.length === 0) {
        this.sendBadRequest(res, 'postIds must be a non-empty array');
        return;
      }

      if (!action || !['approve', 'reject', 'request_revision'].includes(action)) {
        this.sendBadRequest(
          res,
          'action must be one of: approve, reject, request_revision'
        );
        return;
      }

      const result = await this.reviewPostUseCase.execute(
        {
          reviewerId: userId,
          reviewerName: req.user?.displayName || req.user?.email || userId,
          postIds,
          action,
          message,
          applyToGroup: applyToGroup ?? false,
        },
        req.id || 'unknown'
      );

      const statusMsg = `${result.successCount}/${result.totalCount} posts ${action}d`;
      this.sendSuccess(res, result, statusMsg);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public resubmitRevision = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postId, content, mediaUrls, message } = req.body;

      if (!postId) {
        this.sendBadRequest(res, 'postId is required');
        return;
      }

      const result = await this.resubmitRevisionUseCase.execute(
        {
          userId,
          userName: req.user?.displayName || req.user?.email || userId,
          postId,
          content,
          mediaUrls,
          message,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Revision resubmitted for approval');
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public getPendingPosts = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }
      const approvalFilter = req.query.approvalStatus as string | undefined;
      const postStatus = req.query.postStatus as string | undefined;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);
      const groupId = req.query.groupId as string | undefined;
      const includeCommentPreview = req.query.includeComments !== 'false';
      const viewAs = (req.query.viewAs as string) === 'reviewer' ? 'reviewer' as const : 'owner' as const;
      let approvalStatuses: ApprovalStatus | ApprovalStatus[] | undefined;
      if (approvalFilter) {
        const filters = approvalFilter.split(',') as ApprovalStatus[];
        approvalStatuses = filters.length === 1 ? filters[0] : filters;
      }

      const result = await this.getPendingPostsUseCase.execute(
        {
          userId,
          approvalFilter: approvalStatuses,
          postStatus: postStatus as any,
          limit,
          offset,
          groupId,
          includeCommentPreview,
          viewAs,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public addComment = async (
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
      const { text, mentions } = req.body;
      const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;

      if ((!text || text.trim().length === 0) && !file) {
        this.sendBadRequest(res, 'text or file is required');
        return;
      }

      let parsedMentions: any;
      if (mentions) {
        if (typeof mentions === 'string') {
          try {
            parsedMentions = JSON.parse(mentions);
          } catch (e) {
            this.sendBadRequest(res, 'mentions must be valid JSON');
            return;
          }
        } else if (Array.isArray(mentions)) {
          parsedMentions = mentions;
        } else {
          this.sendBadRequest(res, 'mentions must be an array or valid JSON string');
          return;
        }
        // strip nulls and non-string values
        if (Array.isArray(parsedMentions)) {
          parsedMentions = parsedMentions.filter((m) => typeof m === 'string' && m.trim() !== '');
        } else {
          parsedMentions = [];
        }
      }

      const result = await this.approvalCommentUseCase.addComment(
        {
          userId,
          userName: req.user?.displayName || req.user?.email || userId,
          userAvatar: req.user?.photoURL,
          postId,
          text: text || '',
          mentions: parsedMentions,
          file: file ? {
            path: file.path,
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
          } : undefined,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Comment added', 201);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public getComments = async (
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
      const limit = parseInt(req.query.limit as string) || undefined;
      const afterDate = req.query.after
        ? new Date(req.query.after as string)
        : undefined;
      const beforeDate = req.query.before
        ? new Date(req.query.before as string)
        : undefined;

      const result = await this.approvalCommentUseCase.getComments(
        {
          userId,
          postId,
          limit,
          afterDate,
          beforeDate,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public editComment = async (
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
      const { text } = req.body;

      if (!text || text.trim().length === 0) {
        this.sendBadRequest(res, 'text is required');
        return;
      }

      const result = await this.approvalCommentUseCase.editComment(
        {
          userId,
          commentId,
          text,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Comment updated');
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public deleteComment = async (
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

      const result = await this.approvalCommentUseCase.deleteComment(
        {
          userId,
          commentId,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result, 'Comment deleted');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getParticipants = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.query.postId as string | undefined;
      const limit = parseInt(req.query.limit as string) || undefined;

      const result = await this.approvalCommentUseCase.getParticipants(
        {
          userId,
          postId,
          limit,
        },
        req.id || 'unknown'
      );

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
}
