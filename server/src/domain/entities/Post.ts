import { ValidationError } from '../errors';
import { Media, MediaType } from '../value-objects/Media';
import { OriginalPayload, OriginalPayloadMedia, OriginalPayloadOverride } from '../value-objects/OriginalPayload';
import { PostContent } from '../value-objects/PostContent';
import { PostEngagement } from '../value-objects/PostEngagement';
import { RepeatConfig } from '../value-objects/RepeatConfig';
import { ScheduledTime } from '../value-objects/ScheduledTime';

enum PostStatus {
  ARCHIVED = 'archived',
  CANCELLED = 'cancelled',
  DRAFT = 'draft',
  FAILED = 'failed',
  PARTIAL = 'partial',
  PAUSED = 'paused',
  PUBLISHED = 'published',
  PUBLISHING = 'publishing',
  SCHEDULED = 'scheduled',
  WARNING = 'warning',
}

enum ApprovalStatus {
  APPROVED = 'approved',
  ESCALATED = 'escalated',
  EXPIRED = 'expired',
  MISSED_DEADLINE = 'missed_deadline',
  NONE = 'none',
  PENDING_APPROVAL = 'pending_approval',
  REJECTED = 'rejected',
  REVISION_REQUESTED = 'revision_requested',
}

enum ContentSource {
  GROUP = 'group',
  CUSTOM = 'custom',
}

interface PostId { readonly value: string; }
interface UserId { readonly value: string; }
interface AccountId { readonly value: string; }

interface PostParams {
  id: PostId;
  userId: UserId;
  content: PostContent;
  media: Media[];
  targetAccounts: AccountId[];
  scheduledTime: ScheduledTime | null;
  status: PostStatus;
  createdAt: Date;
  updatedAt: Date;
  engagement?: PostEngagement;
  platform?: string;
  platformIds: Map<string, string>;
  idempotencyKey?: string;
  publishAttempts: number;
  lastPublishAttempt?: Date;
  originalPayload?: OriginalPayload;
  firstComment?: string;
  firstCommentPosted: boolean;
  firstCommentId?: string;
  repeatConfig?: RepeatConfig;
  groupId?: string;
  contentSource?: ContentSource;
  isDetachedSchedule: boolean;
  displayTimezone?: string;
  deletedAt?: Date | null;
  deletedBy?: string | null;
  lastUpdatedBy?: string | null;
  approvalStatus: ApprovalStatus;
}

interface AccountMatcher {
  provider: string;
  id?: string;
  providerId?: string;
}

const MIN_PLATFORM_MATCH_LENGTH = 4;

const findAccountOverride = (overrides: OriginalPayloadOverride[], account: AccountMatcher): OriginalPayloadOverride | undefined => {
  const provider = account.provider.toLowerCase();
  const accountId = account.id?.toLowerCase();
  const providerId = account.providerId?.toLowerCase();

  if (accountId) {
    const match = overrides.find(o => o.accountId?.toLowerCase() === accountId);
    if (match) return match;
  }
  if (providerId) {
    const match = overrides.find(o => o.providerId?.toLowerCase() === providerId);
    if (match) return match;
  }
  const exact = overrides.find(o => o.platform.toLowerCase() === provider);
  if (exact) return exact;

  return overrides.find(o => {
    const target = o.platform.toLowerCase();
    return (provider.includes(target) && target.length >= MIN_PLATFORM_MATCH_LENGTH) || (target === 'google' && provider.includes('youtube'));
  });
};

class Post {
  private constructor(private readonly props: PostParams) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get content() { return this.props.content; }
  get media() { return this.props.media; }
  get targetAccounts() { return this.props.targetAccounts; }
  get scheduledTime() { return this.props.scheduledTime; }
  get status() { return this.props.status; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get engagement() { return this.props.engagement; }
  get platform() { return this.props.platform; }
  get platformIds() { return this.props.platformIds; }
  get idempotencyKey() { return this.props.idempotencyKey; }
  get publishAttempts() { return this.props.publishAttempts; }
  get lastPublishAttempt() { return this.props.lastPublishAttempt; }
  get originalPayload() { return this.props.originalPayload; }
  get firstComment() { return this.props.firstComment; }
  get firstCommentPosted() { return this.props.firstCommentPosted; }
  get firstCommentId() { return this.props.firstCommentId; }
  get repeatConfig() { return this.props.repeatConfig; }
  get groupId() { return this.props.groupId; }
  get contentSource() { return this.props.contentSource; }
  get isDetachedSchedule() { return this.props.isDetachedSchedule; }
  get displayTimezone() { return this.props.displayTimezone; }
  get deletedAt() { return this.props.deletedAt; }
  get deletedBy() { return this.props.deletedBy; }
  get lastUpdatedBy() { return this.props.lastUpdatedBy; }
  get approvalStatus() { return this.props.approvalStatus; }

  public static create(params: Partial<PostParams> & { id: PostId; userId: UserId; content: PostContent; media: Media[]; targetAccounts: AccountId[] }): Post {
    const now = new Date();
    return new Post({
      ...params,
      status: params.status ?? (params.scheduledTime ? PostStatus.SCHEDULED : PostStatus.DRAFT),
      createdAt: params.createdAt ?? now,
      updatedAt: params.updatedAt ?? now,
      platformIds: params.platformIds ?? new Map(),
      publishAttempts: params.publishAttempts ?? 0,
      firstCommentPosted: params.firstCommentPosted ?? false,
      contentSource: params.contentSource ?? (params.groupId ? ContentSource.GROUP : undefined),
      isDetachedSchedule: params.isDetachedSchedule ?? false,
      approvalStatus: params.approvalStatus ?? ApprovalStatus.NONE,
    } as PostParams);
  }

  private copyWith(updates: Partial<PostParams>): Post {
    return new Post({ ...this.props, ...updates, updatedAt: new Date() });
  }

  public reschedule = (newTime: ScheduledTime, detachFromGroup = false, lastUpdatedBy?: string) =>
    this.copyWith({ scheduledTime: newTime, status: PostStatus.SCHEDULED, isDetachedSchedule: detachFromGroup || this.props.isDetachedSchedule, lastUpdatedBy: lastUpdatedBy ?? this.props.lastUpdatedBy });

  public markAsPublishing = () => {
    if (!this.canBePublished()) {
      throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'mark_as_publishing', metadata: { postId: this.id.value, currentStatus: this.status, approvalStatus: this.approvalStatus } }, `Cannot publish post: status=${this.status}, approvalStatus=${this.approvalStatus}`);
    }
    return this.copyWith({ status: PostStatus.PUBLISHING });
  };

  public markAsPublished = (platformIds?: Map<string, string>) =>
    this.copyWith({ scheduledTime: null, status: PostStatus.PUBLISHED, platform: undefined, platformIds: platformIds ?? this.props.platformIds, idempotencyKey: undefined, groupId: undefined, contentSource: undefined, isDetachedSchedule: false });

  public markAsFailed = () => this.copyWith({ status: PostStatus.FAILED });
  public markAsWarning = () => this.copyWith({ status: PostStatus.WARNING });
  public markAsPaused = () => this.copyWith({ status: PostStatus.PAUSED });

  public unpause = () => {
    if (this.status !== PostStatus.PAUSED) {
      throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'unpause_post', metadata: { postId: this.id.value, currentStatus: this.status } }, 'Can only unpause a paused post');
    }
    return this.copyWith({ status: PostStatus.SCHEDULED });
  };

  public moveToDraft = () => this.copyWith({ scheduledTime: null, status: PostStatus.DRAFT });
  public softDelete = (deletedBy: string) => this.copyWith({ deletedAt: new Date(), deletedBy });
  public restore = () => this.copyWith({ deletedAt: null, deletedBy: null });

  public isScheduled = () => this.status === PostStatus.SCHEDULED;
  public isPublished = () => this.status === PostStatus.PUBLISHED;
  public isPaused = () => this.status === PostStatus.PAUSED;
  public isWarning = () => this.status === PostStatus.WARNING;
  public isDeleted = () => this.props.deletedAt != null;
  public isPublishing = () => this.status === PostStatus.PUBLISHING;

  public canBePublished = () => {
    const validStatus = [PostStatus.DRAFT, PostStatus.SCHEDULED, PostStatus.WARNING].includes(this.status);
    const validApproval = [undefined, ApprovalStatus.NONE, ApprovalStatus.APPROVED].includes(this.approvalStatus);
    return validStatus && validApproval && !this.isDeleted();
  };

  public getOverrideForAccount = (account: AccountMatcher) => {
    const overrides = this.originalPayload?.platformOverrides;
    return (overrides && Array.isArray(overrides)) ? findAccountOverride(overrides, account) : undefined;
  };

  public getContentForAccount = (account: AccountMatcher) => {
    const override = this.getOverrideForAccount(account);
    return (override && override.content !== undefined) ? PostContent.create(override.content, this.content.link) : this.content;
  };

  public getMediaForAccount = (account: AccountMatcher) => {
    const override = this.getOverrideForAccount(account);
    if (!override) return this.media;

    if (override.mediaIndices && Array.isArray(override.mediaIndices)) {
      return override.mediaIndices.map((idx: number) => {
        const item = this.media[idx];
        if (!item) return item;
        const editOverride = override.mediaEditData?.find((ed) => ed.index === idx);
        return editOverride ? Media.create(item.url, item.type, item.mimeType, item.thumbnail, { ...item.metadata, editData: editOverride.editData }, item.originalUrl) : item;
      }).filter((m): m is Media => m !== undefined);
    }

    if (override.media && Array.isArray(override.media)) {
      return override.media.map((m: OriginalPayloadMedia) => Media.create(m.url, m.type === 'video' ? MediaType.VIDEO : MediaType.IMAGE, undefined, m.thumbnail));
    }

    return this.media;
  };

  public incrementPublishAttempts = () => this.copyWith({ publishAttempts: (this.publishAttempts || 0) + 1, lastPublishAttempt: new Date() });

  public updateContent = (newContent: PostContent, markAsCustom = true, lastUpdatedBy?: string) =>
    this.copyWith({ content: newContent, contentSource: markAsCustom ? ContentSource.CUSTOM : this.contentSource, lastUpdatedBy: lastUpdatedBy ?? this.lastUpdatedBy });

  public updateMedia = (newMedia: Media[], lastUpdatedBy?: string) =>
    this.copyWith({ media: newMedia, lastUpdatedBy: lastUpdatedBy ?? this.lastUpdatedBy });

  public updateFromGroupTemplate = (content: PostContent, media: Media[]) =>
    this.contentSource === ContentSource.CUSTOM ? this : this.copyWith({ content, media, contentSource: ContentSource.GROUP });

  public markFirstCommentPosted = (commentId?: string) =>
    this.copyWith({ firstCommentPosted: true, firstCommentId: commentId || this.firstCommentId });

  public submitForApproval = () => {
    if (this.isDeleted()) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'submit_for_approval', metadata: { postId: this.id.value } }, 'Cannot submit a deleted post for approval');
    if (![PostStatus.DRAFT, PostStatus.SCHEDULED, PostStatus.WARNING].includes(this.status)) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'submit_for_approval', metadata: { postId: this.id.value, currentStatus: this.status } }, `Cannot submit for approval: post status is ${this.status}`);
    if ([ApprovalStatus.PENDING_APPROVAL, ApprovalStatus.APPROVED].includes(this.approvalStatus)) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'submit_for_approval', metadata: { postId: this.id.value, approvalStatus: this.approvalStatus } }, `Post is already ${this.approvalStatus}`);
    return this.copyWith({ approvalStatus: ApprovalStatus.PENDING_APPROVAL });
  };

  public resetApprovalForEdit = () =>
    (!this.approvalStatus || this.approvalStatus === ApprovalStatus.NONE || this.approvalStatus === ApprovalStatus.PENDING_APPROVAL) ? this : this.copyWith({ approvalStatus: ApprovalStatus.PENDING_APPROVAL });

  public approve = (approvedBy?: string) => {
    if (![ApprovalStatus.PENDING_APPROVAL, ApprovalStatus.REVISION_REQUESTED].includes(this.approvalStatus)) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'approve_post', metadata: { postId: this.id.value, approvalStatus: this.approvalStatus } }, `Cannot approve post with approvalStatus=${this.approvalStatus}`);
    return this.copyWith({ lastUpdatedBy: approvedBy ?? this.lastUpdatedBy, approvalStatus: ApprovalStatus.APPROVED });
  };

  public reject = (rejectedBy?: string) => {
    if (![ApprovalStatus.PENDING_APPROVAL, ApprovalStatus.REVISION_REQUESTED].includes(this.approvalStatus)) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'reject_post', metadata: { postId: this.id.value, approvalStatus: this.approvalStatus } }, `Cannot reject post with approvalStatus=${this.approvalStatus}`);
    return this.copyWith({ lastUpdatedBy: rejectedBy ?? this.lastUpdatedBy, approvalStatus: ApprovalStatus.REJECTED });
  };

  public requestRevision = (requestedBy?: string) => {
    if (![ApprovalStatus.PENDING_APPROVAL, ApprovalStatus.REVISION_REQUESTED].includes(this.approvalStatus)) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'unknown', action: 'request_revision', metadata: { postId: this.id.value, approvalStatus: this.approvalStatus } }, `Cannot request revision for post with approvalStatus=${this.approvalStatus}`);
    return this.copyWith({ lastUpdatedBy: requestedBy ?? this.lastUpdatedBy, approvalStatus: ApprovalStatus.REVISION_REQUESTED });
  };

  public markAsPartial = (platformIds?: Map<string, string>) => this.copyWith({ status: PostStatus.PARTIAL, platformIds: platformIds ?? this.platformIds });
  public requiresApproval = () => [ApprovalStatus.PENDING_APPROVAL, ApprovalStatus.REVISION_REQUESTED].includes(this.approvalStatus);
  public isApproved = () => [undefined, ApprovalStatus.NONE, ApprovalStatus.APPROVED].includes(this.approvalStatus);
  public isExpired = () => this.approvalStatus === ApprovalStatus.EXPIRED;
  public isRejected = () => this.approvalStatus === ApprovalStatus.REJECTED;
  public isArchived = () => this.status === PostStatus.ARCHIVED;
  public hasSchedule = () => this.scheduledTime !== null;

  public scheduleForImmediatePublish = () => {
    if (this.approvalStatus !== ApprovalStatus.APPROVED) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'approval', action: 'schedule_immediate_publish' }, 'Cannot publish post: not approved');
    return this.copyWith({ scheduledTime: ScheduledTime.create(new Date(), true), status: PostStatus.SCHEDULED });
  };

  public scheduleToPublish = () => {
    if (this.approvalStatus !== ApprovalStatus.APPROVED) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'approval', action: 'schedule_to_publish' }, 'Cannot schedule post: not approved');
    if (!this.scheduledTime) throw new ValidationError({ requestId: '', businessId: this.userId.value, platform: this.platform || 'approval', action: 'schedule_to_publish' }, 'Cannot schedule post: no time set');
    return this.copyWith({ status: PostStatus.SCHEDULED });
  };

  public expire = () => {
    if (this.approvalStatus !== ApprovalStatus.PENDING_APPROVAL) return this;
    return this.copyWith({ lastUpdatedBy: 'system', approvalStatus: ApprovalStatus.EXPIRED });
  };

  public archive = () => {
    const archivableStatuses = [PostStatus.PUBLISHED, PostStatus.FAILED, PostStatus.CANCELLED, PostStatus.PARTIAL];
    const archivableApprovalStatuses = [ApprovalStatus.REJECTED, ApprovalStatus.EXPIRED, ApprovalStatus.NONE, ApprovalStatus.APPROVED];
    if (!archivableStatuses.includes(this.status) && !archivableApprovalStatuses.includes(this.approvalStatus)) return this;
    return this.copyWith({ status: PostStatus.ARCHIVED, lastUpdatedBy: 'system' });
  };

  public missDeadline = () => (this.approvalStatus !== ApprovalStatus.PENDING_APPROVAL) ? this : this.copyWith({ lastUpdatedBy: 'system', approvalStatus: ApprovalStatus.MISSED_DEADLINE });
  public escalate = () => (this.approvalStatus !== ApprovalStatus.MISSED_DEADLINE) ? this : this.copyWith({ lastUpdatedBy: 'system', approvalStatus: ApprovalStatus.ESCALATED });
}

export {
  AccountId,
  AccountMatcher,
  ApprovalStatus,
  ContentSource,
  Post,
  PostId,
  PostParams,
  PostStatus,
  UserId,
};
