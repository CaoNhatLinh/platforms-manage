
import { createLogger } from '../../utils/logger';

const logger = createLogger('AuditLogger');

export enum AuditAction {
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  POST_CREATED = 'post.created',
  POST_UPDATED = 'post.updated',
  POST_DELETED = 'post.deleted',
  POST_PUBLISHED = 'post.published',
  POST_SCHEDULED = 'post.scheduled',
  BULK_CREATED = 'bulk.created',
  BULK_DELETED = 'bulk.deleted',
  ACCOUNT_CONNECTED = 'account.connected',
  ACCOUNT_DISCONNECTED = 'account.disconnected',
  ACCOUNT_REFRESHED = 'account.refreshed',
  GROUP_CREATED = 'group.created',
  GROUP_UPDATED = 'group.updated',
  GROUP_DELETED = 'group.deleted',
  GROUP_PAUSED = 'group.paused',
  GROUP_RESUMED = 'group.resumed',
  MEDIA_UPLOADED = 'media.uploaded',
  MEDIA_DELETED = 'media.deleted',
  APPROVAL_SUBMITTED = 'approval.submitted',
  APPROVAL_APPROVED = 'approval.approved',
  APPROVAL_REJECTED = 'approval.rejected',
  SETTINGS_UPDATED = 'settings.updated',
  API_KEY_GENERATED = 'api_key.generated',
}

export interface AuditEntry {
  userId: string;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: Date;
}
class AuditLogger {
  record(entry: AuditEntry): void {
    const auditRecord = {
      ...entry,
      timestamp: entry.timestamp ?? new Date(),
    };

    logger.info(`AUDIT: ${entry.action}`, {
      requestId: 'audit',
      businessId: entry.userId,
      platform: 'system',
      action: entry.action,
      metadata: {
        resource: entry.resource,
        resourceId: entry.resourceId,
        ...entry.metadata,
      },
    });
  }
  recordFromRequest(
    req: { user?: { uid?: string }; ip?: string; headers?: Record<string, any> },
    action: AuditAction,
    resource: string,
    resourceId?: string,
    metadata?: Record<string, unknown>
  ): void {
    this.record({
      userId: req.user?.uid ?? 'anonymous',
      action,
      resource,
      resourceId,
      metadata,
      ipAddress: req.ip,
      userAgent: req.headers?.['user-agent'],
    });
  }
}

export const auditLog = new AuditLogger();
