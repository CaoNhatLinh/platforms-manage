import { Response } from 'express';

import { INotificationRepository } from '../../../domain/ports/INotificationRepository';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class NotificationsController extends BaseController {
  private notificationRepo!: INotificationRepository;

  public setRepository(repo: INotificationRepository) {
    this.notificationRepo = repo;
  }

  public getUnread = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }
      if (!this.notificationRepo) {
        this.sendError(res, new Error('Notification repository not initialized'));
        return;
      }
      const notifications = await this.notificationRepo.findUnreadByUserId(userId);
      this.sendSuccess(res, notifications);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public markAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      if (!this.notificationRepo) {
        throw new ValidationError(
          {
            requestId: req.id || 'unknown',
            businessId: req.user?.uid || '',
            platform: 'system',
            action: 'mark_notification_read',
            metadata: { notificationId: id },
          },
          'Repo not initialized'
        );
      }
      await this.notificationRepo.markAsRead(id);
      this.sendSuccess(res, { success: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public markAllAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }
      if (!this.notificationRepo) {
        throw new ValidationError(
          {
            requestId: req.id || 'unknown',
            businessId: userId,
            platform: 'system',
            action: 'mark_all_notifications_read',
            metadata: {},
          },
          'Repo not initialized'
        );
      }
      await this.notificationRepo.markAllAsRead(userId);
      this.sendSuccess(res, { success: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const notificationsController = new NotificationsController();
