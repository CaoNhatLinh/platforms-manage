import { ApprovalComment, CommentAttachment, CommentType } from '../../../domain/entities/ApprovalComment';
import { ValidationError } from '../../../domain/errors';
import {
  CommentParticipant,
  IApprovalCommentRepository,
} from '../../../domain/ports/IApprovalCommentRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaStoragePort } from '../../../domain/ports/IMediaStoragePort';
import { INotificationRepository } from '../../../domain/ports/INotificationRepository';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocketPort } from '../../../domain/ports/ISocketPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';

const DEFAULT_COMMENT_LIMIT = 30;
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'application/pdf'];
const MENTION_TRUNCATE_LENGTH = 100;

export interface AddCommentRequest {
  readonly userId: string;
  readonly userName: string;
  readonly userAvatar?: string;
  readonly postId: string;
  readonly text: string;
  readonly mentions?: string[];
  readonly file?: {
    readonly path: string;
    readonly originalname: string;
    readonly mimetype: string;
    readonly size: number;
  };
}

export interface AddCommentResponse {
  readonly success: boolean;
  readonly comment: ApprovalComment;
}

export interface EditCommentRequest {
  readonly userId: string;
  readonly commentId: string;
  readonly text: string;
}

export interface EditCommentResponse {
  readonly success: boolean;
  readonly comment: ApprovalComment;
}

export interface DeleteCommentRequest {
  readonly userId: string;
  readonly commentId: string;
}

export interface GetCommentsRequest {
  readonly userId: string;
  readonly postId: string;
  readonly includeDeleted?: boolean;
  readonly limit?: number;
  readonly afterDate?: Date;
  readonly beforeDate?: Date;
}

export interface GetCommentsResponse {
  readonly success: boolean;
  readonly comments: ApprovalComment[];
  readonly total: number;
  readonly hasMore: boolean;
  readonly oldestDate?: Date;
  readonly newestDate?: Date;
}

export interface GetParticipantsRequest {
  readonly userId: string;
  readonly postId?: string;
  readonly limit?: number;
}

export interface GetParticipantsResponse {
  readonly success: boolean;
  readonly participants: CommentParticipant[];
}

export class ApprovalCommentUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly commentRepository: IApprovalCommentRepository,
    private readonly logger: ILogger,
    private readonly socketPort?: ISocketPort,
    private readonly notificationRepository?: INotificationRepository,
    private readonly mediaStorage?: IMediaStoragePort,
  ) {}

  async addComment(request: AddCommentRequest, requestId: string): Promise<AddCommentResponse> {
    const post = await this.postRepository.findById({ value: request.postId });
    if (!post) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'add_comment' },
        `Post ${request.postId} not found`,
      );
    }

    const attachments = await this.processFileAttachment(request.file, requestId);

    const comment = ApprovalComment.create({
      id: { value: IdGenerator.generateCommentId() },
      postId: request.postId,
      userId: request.userId,
      userName: request.userName,
      userAvatar: request.userAvatar,
      type: CommentType.TEXT,
      text: request.text,
      mentions: request.mentions,
      attachments,
    });

    await this.commentRepository.save(comment);

    this.logger.info('Approval comment added', {
      requestId,
      businessId: request.userId,
      action: 'approval_comment_added',
      metadata: { postId: request.postId, commentId: comment.id.value, hasAttachment: attachments.length > 0 },
    });

    await this.emitNewCommentEvent(comment, post.userId.value, request, attachments);
    await this.notifyMentionedUsers(comment, request, requestId);

    return { success: true, comment };
  }

  async editComment(request: EditCommentRequest, requestId: string): Promise<EditCommentResponse> {
    const comment = await this.commentRepository.findById({ value: request.commentId });
    if (!comment) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'edit_comment' },
        `Comment ${request.commentId} not found`,
      );
    }

    const updatedComment = comment.editText(request.text, request.userId);
    await this.commentRepository.update(updatedComment);

    if (this.socketPort) {
      const post = await this.postRepository.findById({ value: comment.postId });
      if (post) {
        this.socketPort.emitToUser(post.userId.value, 'approval:comment_updated', {
          postId: comment.postId,
          commentId: comment.id.value,
          text: request.text,
          isEdited: true,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return { success: true, comment: updatedComment };
  }

  async deleteComment(request: DeleteCommentRequest, requestId: string): Promise<{ success: boolean }> {
    const comment = await this.commentRepository.findById({ value: request.commentId });
    if (!comment) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'delete_comment' },
        `Comment ${request.commentId} not found`,
      );
    }

    if (comment.userId !== request.userId) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'delete_comment' },
        'Only the author can delete their comment',
      );
    }

    const deletedComment = comment.softDelete();
    await this.commentRepository.update(deletedComment);

    if (this.socketPort) {
      const post = await this.postRepository.findById({ value: comment.postId });
      if (post) {
        this.socketPort.emitToUser(post.userId.value, 'approval:comment_deleted', {
          postId: comment.postId,
          commentId: comment.id.value,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return { success: true };
  }

  async getComments(request: GetCommentsRequest, requestId: string): Promise<GetCommentsResponse> {
    const post = await this.postRepository.findById({ value: request.postId });
    if (!post) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'approval', action: 'get_comments' },
        `Post ${request.postId} not found`,
      );
    }

    const limit = request.limit || DEFAULT_COMMENT_LIMIT;

    if (request.beforeDate) {
      const paginated = await this.commentRepository.findPaginated(request.postId, limit, request.beforeDate);
      return {
        success: true,
        comments: paginated.comments,
        total: paginated.total,
        hasMore: paginated.hasMore,
        oldestDate: paginated.oldestDate,
        newestDate: paginated.newestDate,
      };
    }

    if (request.afterDate || request.limit) {
      const comments = await this.commentRepository.findByFilter({
        postId: request.postId,
        includeDeleted: request.includeDeleted,
        limit,
        afterDate: request.afterDate,
      });
      const total = await this.commentRepository.countByPostId(request.postId);
      return {
        success: true,
        comments,
        total,
        hasMore: comments.length >= limit,
        oldestDate: comments.length > 0 ? comments[0].createdAt : undefined,
        newestDate: comments.length > 0 ? comments[comments.length - 1].createdAt : undefined,
      };
    }

    const paginated = await this.commentRepository.findPaginated(request.postId, limit);
    return {
      success: true,
      comments: paginated.comments,
      total: paginated.total,
      hasMore: paginated.hasMore,
      oldestDate: paginated.oldestDate,
      newestDate: paginated.newestDate,
    };
  }

  async getParticipants(request: GetParticipantsRequest, requestId: string): Promise<GetParticipantsResponse> {
    let participants: CommentParticipant[];

    if (request.postId) {
      participants = await this.commentRepository.findParticipantsByPostId(request.postId);
    } else {
      participants = await this.commentRepository.findAllParticipants(request.limit || 50);
    }

    return { success: true, participants };
  }

  private async processFileAttachment(
    file: AddCommentRequest['file'],
    requestId: string,
  ): Promise<CommentAttachment[]> {
    if (!file || !this.mediaStorage) return [];

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new ValidationError(
        { requestId, businessId: '', platform: 'approval', action: 'upload_attachment' },
        `File size exceeds maximum of ${MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024)}MB`,
      );
    }

    if (!ALLOWED_ATTACHMENT_TYPES.includes(file.mimetype)) {
      throw new ValidationError(
        { requestId, businessId: '', platform: 'approval', action: 'upload_attachment' },
        `File type ${file.mimetype} is not allowed`,
      );
    }

    const uploadResult = await this.mediaStorage.upload(file.path, {
      folder: 'approval-attachments',
    });

    const attachmentType = file.mimetype.startsWith('video/') ? 'video'
      : file.mimetype.startsWith('image/') ? 'image'
        : 'file';

    return [{
      url: uploadResult.url,
      type: attachmentType,
      name: file.originalname,
      size: file.size,
    }];
  }

  private async emitNewCommentEvent(
    comment: ApprovalComment,
    postOwnerId: string,
    request: AddCommentRequest,
    attachments: CommentAttachment[],
  ): Promise<void> {
    if (!this.socketPort) return;

    const commentPayload = {
      postId: request.postId,
      comment: {
        id: comment.id.value,
        userId: comment.userId,
        userName: comment.userName,
        userAvatar: comment.userAvatar,
        text: comment.text,
        type: comment.type,
        mentions: comment.mentions,
        attachments,
        createdAt: comment.createdAt.toISOString(),
      },
      timestamp: new Date().toISOString(),
    };

    const recipientIds = new Set<string>();
    recipientIds.add(postOwnerId);

    try {
      const participants = await this.commentRepository.findParticipantsByPostId(request.postId);
      for (const participant of participants) {
        recipientIds.add(participant.userId);
      }
    } catch (err) {
      this.logger.warn('Failed to fetch thread participants for notification', {
        metadata: { postId: request.postId, error: String(err) },
      });
    }

    recipientIds.delete(request.userId);

    for (const recipientId of recipientIds) {
      this.socketPort.emitToUser(recipientId, 'approval:new_comment', commentPayload);
    }
  }

  private async notifyMentionedUsers(
    comment: ApprovalComment,
    request: AddCommentRequest,
    requestId: string,
  ): Promise<void> {
    if (!request.mentions?.length || !this.socketPort) return;

    const truncatedText = comment.text.length > MENTION_TRUNCATE_LENGTH
      ? comment.text.substring(0, MENTION_TRUNCATE_LENGTH) + '...'
      : comment.text;

    for (const mentionedUserId of request.mentions) {
      if (mentionedUserId === request.userId) continue;

      this.socketPort.emitToUser(mentionedUserId, 'notification:mention', {
        type: 'approval_mention',
        postId: request.postId,
        commentId: comment.id.value,
        senderName: request.userName,
        senderAvatar: request.userAvatar,
        message: truncatedText,
        timestamp: new Date().toISOString(),
      });

      if (this.notificationRepository) {
        try {
          await this.notificationRepository.create({
            userId: mentionedUserId,
            type: 'approval_mention',
            severity: 'info',
            postId: request.postId,
            message: `${request.userName} mentioned you: "${truncatedText}"`,
          });
        } catch (err) {
          this.logger.warn('Failed to create mention notification', {
            requestId,
            metadata: { mentionedUserId, error: String(err) },
          });
        }
      }
    }
  }
}
