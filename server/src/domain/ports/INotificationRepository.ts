type NotificationSeverity = 'error' | 'info' | 'success' | 'warning';

type NotificationType =
  | 'account_disconnected'
  | 'approval_approved'
  | 'approval_comment'
  | 'approval_deadline_escalated'
  | 'approval_deadline_expired'
  | 'approval_deadline_reminder'
  | 'approval_mention'
  | 'approval_rejected'
  | 'approval_revision_requested'
  | 'approval_submitted'
  | 'bulk_completed'
  | 'bulk_failed'
  | 'bulk_partial_failure'
  | 'bulk_progress'
  | 'bulk_started'
  | 'media_failed'
  | 'media_processing'
  | 'media_ready'
  | 'media_uploaded'
  | 'post_cancelled'
  | 'post_deleted'
  | 'post_failed'
  | 'post_published'
  | 'post_scheduled'
  | 'post_updated'
  | 'rate_limit_exceeded'
  | 'schedule_created'
  | 'schedule_deleted'
  | 'schedule_updated'
  | 'token_expired';

interface Notification {
  accountName?: string;
  createdAt: Date;
  id: string;
  message: string;
  platform?: string;
  postId?: string;
  readAt?: Date;
  severity: NotificationSeverity;
  type: NotificationType;
  userId: string;
}

interface INotificationRepository {
  create(notification: Omit<Notification, 'id' | 'createdAt'>): Promise<Notification>;
  findUnreadByUserId(userId: string): Promise<Notification[]>;
  markAllAsRead(userId: string): Promise<void>;
  markAsRead(id: string): Promise<void>;
}

export { INotificationRepository, Notification, NotificationSeverity, NotificationType };
