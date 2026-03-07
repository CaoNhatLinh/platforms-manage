
import { Response } from 'express';

import { CreateScheduleGroupUseCase } from '../../../application/use-cases/schedule-groups/CreateScheduleGroupUseCase';
import { UpdateScheduleGroupUseCase } from '../../../application/use-cases/schedule-groups/UpdateScheduleGroupUseCase';
import {
  AddAccountToGroupUseCase,
  RemoveAccountFromGroupUseCase,
} from '../../../application/use-cases/schedule-groups/AccountManagementUseCases';
import { PauseResumeGroupUseCase } from '../../../application/use-cases/schedule-groups/PauseResumeGroupUseCase';
import { RecalculateGroupStatusUseCase } from '../../../application/use-cases/schedule-groups/RecalculateGroupStatusUseCase';
import { GetScheduleGroupUseCase } from '../../../application/use-cases/schedule-groups/GetScheduleGroupUseCase';
import { DeleteScheduleGroupUseCase } from '../../../application/use-cases/schedule-groups/DeleteScheduleGroupUseCase';
import {
  CreateScheduleGroupRequest,
  UpdateScheduleGroupRequest,
  ScheduleGroupResponse,
  ConflictResponse,
} from '../../../application/use-cases/schedule-groups/types';
import { AuthenticatedRequest } from '../../../types';
import { createLogger } from '../../../utils/logger';
import { BaseController } from '../../base.controller';

export class ScheduleGroupsController extends BaseController {
  private readonly logger = createLogger('ScheduleGroupsController');

  private createGroupUseCase?: CreateScheduleGroupUseCase;
  private updateGroupUseCase?: UpdateScheduleGroupUseCase;
  private addAccountUseCase?: AddAccountToGroupUseCase;
  private removeAccountUseCase?: RemoveAccountFromGroupUseCase;
  private pauseResumeUseCase?: PauseResumeGroupUseCase;
  private recalculateStatusUseCase?: RecalculateGroupStatusUseCase;
  private getGroupUseCase?: GetScheduleGroupUseCase;
  private deleteGroupUseCase?: DeleteScheduleGroupUseCase;

  public setUseCases(useCases: {
    createScheduleGroup: CreateScheduleGroupUseCase;
    updateScheduleGroup: UpdateScheduleGroupUseCase;
    addAccountToGroup: AddAccountToGroupUseCase;
    removeAccountFromGroup: RemoveAccountFromGroupUseCase;
    pauseResumeGroup: PauseResumeGroupUseCase;
    recalculateGroupStatus: RecalculateGroupStatusUseCase;
    getScheduleGroup: GetScheduleGroupUseCase;
    deleteScheduleGroup: DeleteScheduleGroupUseCase;
  }): void {
    this.createGroupUseCase = useCases.createScheduleGroup;
    this.updateGroupUseCase = useCases.updateScheduleGroup;
    this.addAccountUseCase = useCases.addAccountToGroup;
    this.removeAccountUseCase = useCases.removeAccountFromGroup;
    this.pauseResumeUseCase = useCases.pauseResumeGroup;
    this.recalculateStatusUseCase = useCases.recalculateGroupStatus;
    this.getGroupUseCase = useCases.getScheduleGroup;
    this.deleteGroupUseCase = useCases.deleteScheduleGroup;
  }
  public createGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.createGroupUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const {
        platform,
        content,
        title,
        mediaUrls,
        scheduleTimes,
        timezone,
        accountIds,
        firstComment,
        platformOptions,
      } = req.body;

      if (!platform || !content || !scheduleTimes?.length || !timezone || !accountIds?.length) {
        this.sendBadRequest(
          res,
          'Missing required fields: platform, content, scheduleTimes, timezone, accountIds'
        );
        return;
      }

      const parsedScheduleTimes = scheduleTimes.map((t: string | Date) =>
        typeof t === 'string' ? new Date(t) : t
      );

      const request: CreateScheduleGroupRequest = {
        userId,
        platform,
        content,
        title,
        mediaUrls,
        scheduleTimes: parsedScheduleTimes,
        timezone,
        accountIds,
        firstComment,
        platformOptions,
      };

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.createGroupUseCase.execute(request, requestId);

      this.sendSuccess(
        res,
        {
          group: this.serializeGroup(result.group),
          postsCreated: result.postsCreated,
        },
        'Group created successfully',
        201
      );
    });
  };
  public getGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.getGroupUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const result = await this.getGroupUseCase.getById(groupId, userId);

      if (!result) {
        this.sendNotFound(res, 'Schedule group not found');
        return;
      }

      this.sendSuccess(res, {
        group: this.serializeGroup(result.group),
        posts: result.posts.map((p) => this.serializePost(p)),
        statusCounts: result.statusCounts,
      });
    });
  };
  public getGroups = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.getGroupUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { platform } = req.query;
      const groups = await this.getGroupUseCase.getByUser(userId, platform as string | undefined);

      this.sendSuccess(res, {
        groups: groups.map((g) => this.serializeGroup(g)),
      });
    });
  };
  public updateGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.updateGroupUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const {
        expectedVersion,
        content,
        title,
        mediaUrls,
        scheduleTimes,
        firstComment,
        platformOptions,
        updateAllPosts,
        updateDetachedSchedules,
      } = req.body;

      if (expectedVersion === undefined) {
        this.sendBadRequest(res, 'expectedVersion is required for conflict detection');
        return;
      }

      const request: UpdateScheduleGroupRequest = {
        groupId,
        expectedVersion: Number(expectedVersion),
        content,
        title,
        mediaUrls,
        scheduleTimes: scheduleTimes?.map((t: string | Date) =>
          typeof t === 'string' ? new Date(t) : t
        ),
        firstComment,
        platformOptions,
        updateAllPosts,
        updateDetachedSchedules,
      };

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.updateGroupUseCase.execute(request, requestId);

      if ('isConflict' in result && result.isConflict) {
        const conflictResult = result;
        res.status(409).json({
          success: false,
          error: 'VERSION_CONFLICT',
          message: conflictResult.message,
          currentVersion: conflictResult.currentVersion,
          currentGroup: this.serializeGroup(conflictResult.currentGroup),
        });
        return;
      }

      const successResult = result as ScheduleGroupResponse;
      this.sendSuccess(res, {
        group: this.serializeGroup(successResult.group),
        postsUpdated: successResult.postsUpdated,
      });
    });
  };
  public deleteGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.deleteGroupUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      try {
        await this.deleteGroupUseCase.execute(groupId, userId, requestId);
        this.sendSuccess(res, { message: 'Group permanently deleted' });
      } catch (error) {
        const errorMessage = (error as Error).message;
        if (errorMessage.includes('currently publishing')) {
          res.status(423).json({
            success: false,
            error: 'PUBLISHING_IN_PROGRESS',
            message: errorMessage,
          });
          return;
        }

        throw error;
      }
    });
  };
  public addAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.addAccountUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const { accountId } = req.body;

      if (!accountId) {
        this.sendBadRequest(res, 'accountId is required');
        return;
      }

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const result = await this.addAccountUseCase.execute(
        { groupId, accountId, userId },
        requestId
      );

      this.sendSuccess(res, {
        group: this.serializeGroup(result.group),
        postsCreated: result.postsCreated,
      });
    });
  };
  public removeAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.removeAccountUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId, accountId } = req.params as { groupId: string; accountId: string };

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      try {
        const result = await this.removeAccountUseCase.execute(
          { groupId, accountId, userId },
          requestId
        );

        if (result.groupDeleted) {
          this.sendSuccess(res, {
            message: 'Last account removed, group archived',
            groupDeleted: true,
            postsDeleted: result.postsDeleted,
          });
        } else {
          this.sendSuccess(res, {
            group: this.serializeGroup(result.group!),
            postsDeleted: result.postsDeleted,
          });
        }
      } catch (error) {
        const errorMessage = (error as Error).message;
        if (errorMessage.includes('currently publishing')) {
          res.status(423).json({
            success: false,
            error: 'PUBLISHING_IN_PROGRESS',
            message: errorMessage,
          });
          return;
        }

        throw error;
      }
    });
  };
  public pauseGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.pauseResumeUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      try {
        const group = await this.pauseResumeUseCase.pause(groupId, requestId);

        this.sendSuccess(res, {
          group: this.serializeGroup(group),
        });
      } catch (error) {
        const errorMessage = (error as Error).message;

        if (errorMessage.includes('currently publishing')) {
          res.status(423).json({
            success: false,
            error: 'PUBLISHING_IN_PROGRESS',
            message: errorMessage,
          });
          return;
        }

        throw error;
      }
    });
  };
  public resumeGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      if (!this.pauseResumeUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }

      const { groupId } = req.params as { groupId: string };
      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;

      const group = await this.pauseResumeUseCase.resume(groupId, requestId);

      this.sendSuccess(res, {
        group: this.serializeGroup(group),
      });
    });
  };
  public resolveConflict = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await this.withAuth(req, res, async (userId) => {
      const { groupId } = req.params as { groupId: string };
      const { strategy, pendingChanges } = req.body;

      if (strategy === 'discard') {
        if (!this.getGroupUseCase) {
          this.sendError(res, new Error('Use cases not initialized'));
          return;
        }
        const result = await this.getGroupUseCase.getById(groupId, userId);
        if (!result) {
          this.sendNotFound(res, 'Group not found');
          return;
        }
        this.sendSuccess(res, {
          group: this.serializeGroup(result.group),
          strategy: 'discarded',
        });
      } else if (strategy === 'reapply') {
        if (!this.updateGroupUseCase || !this.getGroupUseCase) {
          this.sendError(res, new Error('Use cases not initialized'));
          return;
        }

        const current = await this.getGroupUseCase.getById(groupId, userId);
        if (!current) {
          this.sendNotFound(res, 'Group not found');
          return;
        }

        const request: UpdateScheduleGroupRequest = {
          groupId,
          expectedVersion: current.group.version,
          ...pendingChanges,
        };

        const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
        const result = await this.updateGroupUseCase.execute(request, requestId);

        if ('isConflict' in result && result.isConflict) {
          res.status(409).json({
            success: false,
            error: 'CONFLICT_PERSISTS',
            message: 'Another modification occurred during resolution',
          });
          return;
        }

        const successResult = result as ScheduleGroupResponse;
        this.sendSuccess(res, {
          group: this.serializeGroup(successResult.group),
          strategy: 'reapplied',
        });
      } else {
        this.sendBadRequest(res, 'Invalid strategy. Use "discard" or "reapply"');
      }
    });
  };

  private serializeGroup(group: any): Record<string, unknown> {
    const toIso = (d: any) => {
      if (!d) {
        return null;
      }
      if (typeof d.toISOString === 'function') {
        return d.toISOString();
      }
      if (typeof d.toDate === 'function') {
        return d.toDate().toISOString();
      }
      try {
        return new Date(d).toISOString();
      } catch (e) {
        return null;
      }
    };

    return {
      id: group.id.value,
      userId: group.userId,
      platform: group.platform,
      status: group.status,
      content: group.content,
      title: group.title,
      mediaUrls: group.mediaUrls,
      scheduleTimes: group.scheduleTimes?.map((t: any) => toIso(t)).filter(Boolean) || [],
      timezone: group.timezone,
      accountIds: group.accountIds,
      version: group.version,
      firstComment: group.firstComment,
      platformOptions: group.platformOptions,
      createdAt: toIso(group.createdAt),
      updatedAt: toIso(group.updatedAt),
      deletedAt: toIso(group.deletedAt),
    };
  }

  private serializePost(post: any): Record<string, unknown> {
    return {
      id: post.id.value,
      content: post.content.text,
      status: post.status,
      scheduledTime: post.scheduledTime?.value?.toISOString() || null,
      groupId: post.groupId,
      contentSource: post.contentSource,
      isDetachedSchedule: post.isDetachedSchedule,
      targetAccounts: post.targetAccounts.map((a: any) => a.value),
    };
  }
}

export const scheduleGroupsController = new ScheduleGroupsController();
