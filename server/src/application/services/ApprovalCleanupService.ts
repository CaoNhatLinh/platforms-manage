import { IApprovalCommentRepository } from '../../domain/ports/IApprovalCommentRepository';
import {
  IReactionRepository,
  IVersionRepository,
  IDeadlineRepository,
  IReadReceiptRepository,
} from '../../domain/ports/IApprovalEnhancedRepository';
import { ILogger } from '../../domain/ports/ILogger';

export interface CleanupResult {
  postId: string;
  commentsDeleted: number;
  reactionsDeleted: number;
  versionsDeleted: boolean;
  readReceiptsDeleted: boolean;
  deadlinesDeleted: boolean;
  errors: string[];
}

export class ApprovalCleanupService {
  constructor(
    private readonly approvalCommentRepository: IApprovalCommentRepository,
    private readonly reactionRepository: IReactionRepository,
    private readonly versionRepository: IVersionRepository,
    private readonly readReceiptRepository: IReadReceiptRepository,
    private readonly deadlineRepository: IDeadlineRepository,
    private readonly logger: ILogger
  ) {}

  async cleanupPostApprovalData(postId: string): Promise<CleanupResult> {
    const result: CleanupResult = {
      postId,
      commentsDeleted: 0,
      reactionsDeleted: 0,
      versionsDeleted: false,
      readReceiptsDeleted: false,
      deadlinesDeleted: false,
      errors: [],
    };

    let commentIds: string[] = [];
    try {
      const comments = await this.approvalCommentRepository.findByPostId(postId);
      commentIds = comments.map((c) => c.id.value);
    } catch (error) {
      result.errors.push(`Failed to fetch comments: ${(error as Error).message}`);
    }
    if (commentIds.length > 0) {
      try {
        result.reactionsDeleted = await this.reactionRepository.deleteByCommentIds(commentIds);
      } catch (error) {
        result.errors.push(`Failed to delete reactions: ${(error as Error).message}`);
      }
    }
    try {
      result.commentsDeleted = await this.approvalCommentRepository.deleteByPostId(postId);
    } catch (error) {
      result.errors.push(`Failed to delete comments: ${(error as Error).message}`);
    }
    try {
      await this.versionRepository.deleteByPostId(postId);
      result.versionsDeleted = true;
    } catch (error) {
      result.errors.push(`Failed to delete versions: ${(error as Error).message}`);
    }
    try {
      await this.readReceiptRepository.deleteByPostId(postId);
      result.readReceiptsDeleted = true;
    } catch (error) {
      result.errors.push(`Failed to delete read receipts: ${(error as Error).message}`);
    }
    try {
      await this.deadlineRepository.deleteByPostId(postId);
      result.deadlinesDeleted = true;
    } catch (error) {
      result.errors.push(`Failed to delete deadlines: ${(error as Error).message}`);
    }
    if (result.errors.length > 0) {
      this.logger.warn('Approval cleanup completed with errors', {
        metadata: {
          postId,
          commentsDeleted: result.commentsDeleted,
          reactionsDeleted: result.reactionsDeleted,
          errors: result.errors,
        },
      });
    } else {
      const hasData =
        result.commentsDeleted > 0 ||
        result.reactionsDeleted > 0 ||
        result.versionsDeleted ||
        result.readReceiptsDeleted ||
        result.deadlinesDeleted;

      if (hasData) {
        this.logger.info('Approval data cleaned up for deleted post', {
          metadata: {
            postId,
            commentsDeleted: result.commentsDeleted,
            reactionsDeleted: result.reactionsDeleted,
            versionsDeleted: result.versionsDeleted,
            readReceiptsDeleted: result.readReceiptsDeleted,
            deadlinesDeleted: result.deadlinesDeleted,
          },
        });
      }
    }

    return result;
  }
}
