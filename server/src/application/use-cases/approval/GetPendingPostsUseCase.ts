/**
 * GetPendingPostsUseCase
 *
 * Retrieves posts that are pending approval or in revision states.
 * Supports filtering by approval status type: pending, approved, revision_requested.
 * Enriches results with latest comment preview and comment count.
 *
 * Used for the "Pending" management UI with dropdown filter:
 * - "Pending" (pending_approval)
 * - "Approved" (approved)
 * - "Needs Revision" (revision_requested)
 * - "Rejected" (rejected)
 */

import { Post, ApprovalStatus, PostStatus } from '../../../domain/entities/Post';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IApprovalCommentRepository } from '../../../domain/ports/IApprovalCommentRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { ILogger } from '../../../domain/ports/ILogger';

export interface GetPendingPostsRequest {
  readonly userId: string;
  readonly approvalFilter?: ApprovalStatus | ApprovalStatus[];
  readonly postStatus?: PostStatus | PostStatus[];
  readonly limit?: number;
  readonly offset?: number;
  readonly groupId?: string; // Filter by schedule group
  readonly includeCommentPreview?: boolean; // Include latest comment
  readonly viewAs?: 'owner' | 'reviewer'; // owner = my posts, reviewer = all pending posts I can review
}

export interface PendingPostItem {
  readonly post: Post;
  readonly commentCount: number;
  readonly latestComment?: {
    text: string;
    userName: string;
    createdAt: Date;
    type: string;
  };
  readonly accounts?: Array<{
    id: string;
    name: string;
    provider: string;
    avatar?: string;
  }>;
}

export interface GetPendingPostsResponse {
  readonly success: boolean;
  readonly posts: PendingPostItem[];
  readonly total: number;
  readonly pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  readonly counts: {
    pending: number;
    approved: number;
    revision_requested: number;
    rejected: number;
  };
}

export class GetPendingPostsUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly commentRepository: IApprovalCommentRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  async execute(
    request: GetPendingPostsRequest,
    requestId: string
  ): Promise<GetPendingPostsResponse> {
    const limit = Math.min(request.limit ?? 20, 100);
    const offset = request.offset ?? 0;

    this.logger.info('Getting pending posts', {
      requestId,
      businessId: request.userId,
      action: 'get_pending_posts',
      metadata: {
        approvalFilter: request.approvalFilter,
        limit,
        offset,
      },
    });

    // 1. Get posts based on view mode
    let allUserPosts: Post[];

    if (request.viewAs === 'reviewer') {
      // Reviewer mode: show all users' posts in approval workflow (excluding own posts)
      const approvalStatuses = [
        ApprovalStatus.PENDING_APPROVAL,
        ApprovalStatus.APPROVED,
        ApprovalStatus.REVISION_REQUESTED,
        ApprovalStatus.REJECTED,
      ];
      const allPosts = await this.postRepository.findByApprovalStatus(approvalStatuses);
      // Exclude reviewer's own posts — they should not review their own
      allUserPosts = allPosts.filter((p) => p.userId.value !== request.userId);
    } else {
      // Owner mode: show only my posts
      allUserPosts = await this.postRepository.findPosts({
        userId: { value: request.userId },
      });
    }

    // Filter out deleted and published posts for approval context
    const approvalRelevantPosts = allUserPosts.filter(
      (p) =>
        !p.isDeleted() &&
        p.status !== PostStatus.PUBLISHED &&
        p.approvalStatus !== ApprovalStatus.NONE &&
        p.approvalStatus !== undefined
    );

    // 2. Count by approval status
    const counts = {
      pending: approvalRelevantPosts.filter((p) => p.approvalStatus === ApprovalStatus.PENDING_APPROVAL).length,
      approved: approvalRelevantPosts.filter((p) => p.approvalStatus === ApprovalStatus.APPROVED).length,
      revision_requested: approvalRelevantPosts.filter((p) => p.approvalStatus === ApprovalStatus.REVISION_REQUESTED).length,
      rejected: approvalRelevantPosts.filter((p) => p.approvalStatus === ApprovalStatus.REJECTED).length,
    };

    // 3. Apply filters
    let filteredPosts = approvalRelevantPosts;

    if (request.approvalFilter) {
      const filters = Array.isArray(request.approvalFilter)
        ? request.approvalFilter
        : [request.approvalFilter];
      filteredPosts = filteredPosts.filter((p) =>
        filters.includes(p.approvalStatus as ApprovalStatus)
      );
    }

    if (request.postStatus) {
      const statuses = Array.isArray(request.postStatus)
        ? request.postStatus
        : [request.postStatus];
      filteredPosts = filteredPosts.filter((p) => statuses.includes(p.status));
    }

    if (request.groupId) {
      filteredPosts = filteredPosts.filter((p) => p.groupId === request.groupId);
    }

    // 4. Sort by updatedAt descending (most recently acted on first)
    filteredPosts.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    const total = filteredPosts.length;

    // 5. Paginate
    const paginatedPosts = filteredPosts.slice(offset, offset + limit);

    // 6. Enrich with comment data and account info
    const postIds = paginatedPosts.map((p) => p.id.value);
    let latestComments = new Map<string, any>();
    let commentCounts = new Map<string, number>();

    if (request.includeCommentPreview !== false && postIds.length > 0) {
      // Get latest comments for all posts in batch
      latestComments = await this.commentRepository.findLatestByPostIds(postIds);

      // Get comment counts in batch (optimized - single query per chunk)
      commentCounts = await this.commentRepository.countByPostIds(postIds);
    }

    // 7. Load accounts for post display
    const userAccounts = await this.accountRepository.findByUserId(request.userId);
    const accountMap = new Map(userAccounts.map((acc) => [acc.id, acc]));

    // 8. Build enriched response
    const enrichedPosts: PendingPostItem[] = paginatedPosts.map((post) => {
      const latestComment = latestComments.get(post.id.value);
      const accounts = post.targetAccounts
        .map((acc) => {
          const account = accountMap.get(acc.value);
          if (!account) return null;
          return {
            id: account.id ?? acc.value,
            name: account.name || account.providerId,
            provider: account.provider,
            avatar: account.avatar,
          };
        })
        .filter(Boolean) as PendingPostItem['accounts'];

      return {
        post,
        commentCount: commentCounts.get(post.id.value) ?? 0,
        latestComment: latestComment
          ? {
              text: latestComment.text,
              userName: latestComment.userName,
              createdAt: latestComment.createdAt,
              type: latestComment.type,
            }
          : undefined,
        accounts,
      };
    });

    return {
      success: true,
      posts: enrichedPosts,
      total,
      pagination: {
        limit,
        offset,
        hasMore: offset + limit < total,
      },
      counts,
    };
  }
}
