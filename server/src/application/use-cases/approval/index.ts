/**
 * Approval Use Cases - Barrel Export
 */

export { SubmitForApprovalUseCase } from './SubmitForApprovalUseCase';
export type { SubmitForApprovalRequest, SubmitForApprovalResponse } from './SubmitForApprovalUseCase';

export { ReviewPostUseCase } from './ReviewPostUseCase';
export type { ReviewPostRequest, ReviewPostResponse, ReviewPostResult, ReviewAction } from './ReviewPostUseCase';

export { GetPendingPostsUseCase } from './GetPendingPostsUseCase';
export type { GetPendingPostsRequest, GetPendingPostsResponse, PendingPostItem } from './GetPendingPostsUseCase';

export { ApprovalCommentUseCase } from './ApprovalCommentUseCase';
export type {
  AddCommentRequest,
  AddCommentResponse,
  EditCommentRequest,
  EditCommentResponse,
  DeleteCommentRequest,
  GetCommentsRequest,
  GetCommentsResponse,
} from './ApprovalCommentUseCase';

export { ResubmitRevisionUseCase } from './ResubmitRevisionUseCase';
export type { ResubmitRevisionRequest, ResubmitRevisionResponse } from './ResubmitRevisionUseCase';

export { ApprovalEnhancedUseCase } from './ApprovalEnhancedUseCase';
export { ApprovalLifecycleUseCase } from './ApprovalLifecycleUseCase';
