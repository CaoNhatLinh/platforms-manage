import { ValidationError } from '../errors';

enum CommentType {
  TEXT = 'text',
  ACTION = 'action',
  SYSTEM = 'system',
}

enum ApprovalAction {
  APPROVED = 'approved',
  ESCALATED = 'escalated',
  EXPIRED = 'expired',
  MISSED_DEADLINE = 'missed_deadline',
  POST_EDITED = 'post_edited',
  REJECTED = 'rejected',
  REVISION_REQUESTED = 'revision_requested',
  REVISION_SUBMITTED = 'revision_submitted',
  SUBMITTED = 'submitted',
}

interface CommentId {
  readonly value: string;
}

interface CommentAttachment {
  readonly url: string;
  readonly type: 'image' | 'video' | 'file';
  readonly name?: string;
  readonly size?: number;
}

interface ApprovalCommentProps {
  id: CommentId;
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  type: CommentType;
  text: string;
  action?: ApprovalAction;
  attachments: CommentAttachment[];
  mentions: string[];
  isEdited: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const MAX_COMMENT_LENGTH = 5000;

const ACTION_TEXTS: Record<ApprovalAction, (name: string) => string> = {
  [ApprovalAction.APPROVED]: name => `${name} approved this post`,
  [ApprovalAction.ESCALATED]: name => `${name} escalated post for management review`,
  [ApprovalAction.EXPIRED]: name => `${name} approval deadline has expired`,
  [ApprovalAction.MISSED_DEADLINE]: name => `${name} missed approval deadline`,
  [ApprovalAction.POST_EDITED]: name => `${name} edited this post`,
  [ApprovalAction.REJECTED]: name => `${name} rejected this post`,
  [ApprovalAction.REVISION_REQUESTED]: name => `${name} requested revisions`,
  [ApprovalAction.REVISION_SUBMITTED]: name => `${name} submitted revisions`,
  [ApprovalAction.SUBMITTED]: name => `${name} submitted this post for approval`,
};

class ApprovalComment {
  private constructor(private readonly props: ApprovalCommentProps) { }

  get id() { return this.props.id; }
  get postId() { return this.props.postId; }
  get userId() { return this.props.userId; }
  get userName() { return this.props.userName; }
  get userAvatar() { return this.props.userAvatar; }
  get type() { return this.props.type; }
  get text() { return this.props.text; }
  get action() { return this.props.action; }
  get attachments() { return this.props.attachments; }
  get mentions() { return this.props.mentions; }
  get isEdited() { return this.props.isEdited; }
  get deletedAt() { return this.props.deletedAt; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Partial<ApprovalCommentProps> & Pick<ApprovalCommentProps, 'id' | 'postId' | 'userId' | 'userName'>): ApprovalComment => {
    if (!params.postId) throw new ValidationError({ requestId: '', businessId: params.userId, platform: 'approval', action: 'create_comment' }, 'postId is required');
    if (!params.userId) throw new ValidationError({ requestId: '', businessId: '', platform: 'approval', action: 'create_comment' }, 'userId is required');

    const type = params.type ?? CommentType.TEXT;
    if (type === CommentType.TEXT && (!params.text || !params.text.trim())) {
      throw new ValidationError({ requestId: '', businessId: params.userId, platform: 'approval', action: 'create_comment' }, 'Text comment must have content');
    }
    if (type === CommentType.ACTION && !params.action) {
      throw new ValidationError({ requestId: '', businessId: params.userId, platform: 'approval', action: 'create_comment' }, 'Action comment must specify an action');
    }
    if (params.text && params.text.length > MAX_COMMENT_LENGTH) {
      throw new ValidationError({ requestId: '', businessId: params.userId, platform: 'approval', action: 'create_comment' }, `Comment text must not exceed ${MAX_COMMENT_LENGTH} characters`);
    }

    const now = new Date();
    let cleanMentions: string[] = [];
    if (params.mentions && Array.isArray(params.mentions)) {
      cleanMentions = params.mentions.filter(
        (m): m is string => typeof m === 'string' && m.trim() !== ''
      );
    }

    return new ApprovalComment({
      ...params,
      type,
      text: params.text ?? '',
      attachments: params.attachments ?? [],
      mentions: cleanMentions,
      isEdited: params.isEdited ?? false,
      deletedAt: params.deletedAt ?? null,
      createdAt: params.createdAt ?? now,
      updatedAt: params.updatedAt ?? now,
    } as ApprovalCommentProps);
  };

  public static createAction = (params: Pick<ApprovalCommentProps, 'id' | 'postId' | 'userId' | 'userName' | 'action'> & { text?: string }): ApprovalComment =>
    ApprovalComment.create({
      ...params,
      type: CommentType.ACTION,
      text: params.text || ACTION_TEXTS[params.action!](params.userName)
    });

  public static createSystem = (params: Pick<ApprovalCommentProps, 'id' | 'postId' | 'text'>): ApprovalComment =>
    ApprovalComment.create({
      ...params,
      userId: 'system',
      userName: 'System',
      type: CommentType.SYSTEM
    });

  private copyWith = (updates: Partial<ApprovalCommentProps>): ApprovalComment =>
    new ApprovalComment({ ...this.props, ...updates, updatedAt: new Date() });

  public editText = (newText: string, userId: string): ApprovalComment => {
    if (this.type !== CommentType.TEXT) throw new ValidationError({ requestId: '', businessId: userId, platform: 'approval', action: 'edit_comment' }, 'Only text comments can be edited');
    if (this.userId !== userId) throw new ValidationError({ requestId: '', businessId: userId, platform: 'approval', action: 'edit_comment' }, 'Only the author can edit their comment');
    if (this.deletedAt) throw new ValidationError({ requestId: '', businessId: userId, platform: 'approval', action: 'edit_comment' }, 'Cannot edit a deleted comment');
    if (!newText || !newText.trim()) throw new ValidationError({ requestId: '', businessId: userId, platform: 'approval', action: 'edit_comment' }, 'Comment text cannot be empty');
    if (newText.length > MAX_COMMENT_LENGTH) throw new ValidationError({ requestId: '', businessId: userId, platform: 'approval', action: 'edit_comment' }, `Comment text must not exceed ${MAX_COMMENT_LENGTH} characters`);

    return this.copyWith({ text: newText, isEdited: true });
  };

  public softDelete = (): ApprovalComment => this.deletedAt ? this : this.copyWith({ deletedAt: new Date() });
  public isDeleted = (): boolean => this.deletedAt != null;
  public isTextComment = (): boolean => this.type === CommentType.TEXT;
  public isActionComment = (): boolean => this.type === CommentType.ACTION;
  public isSystemComment = (): boolean => this.type === CommentType.SYSTEM;
}

export {
  ApprovalAction,
  ApprovalComment,
  CommentAttachment,
  CommentId,
  CommentType,
  MAX_COMMENT_LENGTH,
};
