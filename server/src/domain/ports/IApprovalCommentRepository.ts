import { ApprovalComment, CommentId } from '../entities/ApprovalComment';

interface ApprovalCommentFilter {
  postId: string;
  userId?: string;
  includeDeleted?: boolean;
  limit?: number;
  afterDate?: Date;
  beforeDate?: Date;
}

interface PaginatedComments {
  comments: ApprovalComment[];
  total: number;
  hasMore: boolean;
  oldestDate?: Date;
  newestDate?: Date;
}

interface CommentParticipant {
  userId: string;
  userName: string;
  userAvatar?: string;
  lastActive: Date;
}

interface IApprovalCommentRepository {
  save(comment: ApprovalComment): Promise<void>;
  findById(commentId: CommentId): Promise<ApprovalComment | null>;
  findByPostId(postId: string, includeDeleted?: boolean): Promise<ApprovalComment[]>;
  findByFilter(filter: ApprovalCommentFilter): Promise<ApprovalComment[]>;
  update(comment: ApprovalComment): Promise<void>;
  deleteByPostId(postId: string): Promise<number>;
  countByPostId(postId: string): Promise<number>;
  countByPostIds(postIds: string[]): Promise<Map<string, number>>;
  batchSave(comments: ApprovalComment[]): Promise<void>;
  findLatestByPostIds(postIds: string[]): Promise<Map<string, ApprovalComment>>;
  findPaginated(postId: string, limit: number, beforeDate?: Date): Promise<PaginatedComments>;
  findParticipantsByPostId(postId: string): Promise<CommentParticipant[]>;
  findAllParticipants(limit?: number): Promise<CommentParticipant[]>;
}

export {
  ApprovalCommentFilter,
  CommentParticipant,
  IApprovalCommentRepository,
  PaginatedComments
};
