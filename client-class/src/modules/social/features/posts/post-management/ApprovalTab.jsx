import React, { Component } from "react";

import {
  HiExclamationTriangle,
  HiEye,
} from "react-icons/hi2";

import {
  ApprovalChatPanel,
  ApprovalFilterBar,
  ApprovalPostCard,
  ApprovalReviewPanel,
  ReviewModal,
} from "../approval";
import {
  Alert,
  PostListSkeleton,
} from "../../shared/ui";
import { approvalService } from "../../../services/approvalService";
import { logError } from "../../../utils/logger";
import { normalizeApprovalStatus } from "../../../constants/postManagement";
import { toast } from "react-hot-toast";

class ApprovalTab extends Component {
  constructor(props) {
    super(props);
    this.state = {
      approvalSubFilter: "pending_approval",
      approvalCounts: {},
      approvalChatPostId: null,
      approvalChatPostContent: "",
      approvalReviewModal: null,
      approvalReviewPost: null,
    };
  }

  handleApprovePost = (postId) => {
    this.setState({
      approvalReviewModal: { action: "approve", postIds: [postId] },
    });
  };

  handleRejectPost = (postId) => {
    this.setState({
      approvalReviewModal: { action: "reject", postIds: [postId] },
    });
  };

  handleRequestRevision = (postId) => {
    this.setState({
      approvalReviewModal: { action: "request_revision", postIds: [postId] },
    });
  };

  handleApprovalReview = (postId, action) => {
    if (action === "approve") this.handleApprovePost(postId);
    else if (action === "reject") this.handleRejectPost(postId);
    else if (action === "request_revision") this.handleRequestRevision(postId);
  };

  handleReviewModalSubmit = async (data) => {
    await this.handleApprovalReviewSubmit(data);
  };

  handleApprovalReviewSubmit = async ({ postIds, action, message, applyToGroup }) => {
    try {
      const result = await approvalService.reviewPosts({
        postIds,
        action,
        message: message || "",
        applyToGroup,
      });
      if (result?.success) {
        const actionLabels = {
          approve: "approved",
          reject: "rejected",
          request_revision: "revision requested",
        };
        toast.success(`Post ${actionLabels[action] || action}`);
        this.setState({ approvalReviewPost: null, approvalReviewModal: null });
        if (this.props.onRefresh) this.props.onRefresh();
      }
    } catch (error) {
      toast.error(error.message || "Action failed");
    }
  };

  handleOpenApprovalChat = (postId) => {
    const post = (this.props.posts || []).find((p) => p.id === postId);
    this.setState({
      approvalChatPostId: postId,
      approvalChatPostContent: post?.content || "",
    });
  };

  handleCloseApprovalChat = () => {
    this.setState({ approvalChatPostId: null, approvalChatPostContent: "" });
  };

  handleOpenApprovalReview = (post) => {
    this.setState({ approvalReviewPost: post });
  };

  handleCloseApprovalReview = () => {
    this.setState({ approvalReviewPost: null });
  };

  handleCloseApprovalReviewModal = () => {
    this.setState({ approvalReviewModal: null });
  };

  handleSubFilterChange = (f) => {
    this.setState({ approvalSubFilter: f, }, () => {
      if (this.props.onSubFilterChange) this.props.onSubFilterChange(f);
    });
  };

  handleBulkApproveClick = () => {
    this.setState({
      approvalReviewModal: {
        action: "approve",
        postIds: [...(this.props.selectedPostIds || [])],
      },
    });
  };

  handleBulkRevisionClick = () => {
    this.setState({
      approvalReviewModal: {
        action: "request_revision",
        postIds: [...(this.props.selectedPostIds || [])],
      },
    });
  };

  handleBulkRejectClick = () => {
    this.setState({
      approvalReviewModal: {
        action: "reject",
        postIds: [...(this.props.selectedPostIds || [])],
      },
    });
  };

  getApprovalSubFilter = () => {
    return this.state.approvalSubFilter;
  };

  renderBulkActionButtons = () => {
    if (this.state.approvalSubFilter !== "pending_approval") return null;
    return (
      <>
        <button
          onClick={this.handleBulkApproveClick}
          className="text-xs px-3 py-1 bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors font-medium"
        >
          Approve
        </button>
        <button
          onClick={this.handleBulkRevisionClick}
          className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors font-medium"
        >
          Request Revision
        </button>
        <button
          onClick={this.handleBulkRejectClick}
          className="text-xs px-3 py-1 bg-rose-600 hover:bg-rose-700 rounded-md transition-colors font-medium"
        >
          Reject
        </button>
      </>
    );
  };

  render() {
    const { posts, accounts, isLoading, isRefreshing, error, selectedPostIds, user, onSelectPost, onEditPost, onDeleteWithConfirm, setLoaderRef, isLoadingMore } = this.props;
    const { approvalSubFilter, approvalCounts, approvalChatPostId, approvalChatPostContent, approvalReviewModal, approvalReviewPost } = this.state;

    return (
      <div className="flex gap-0 relative">
        <div className={`flex-1 transition-all duration-300 ${approvalChatPostId ? "mr-[420px]" : ""}`}>
          <div className="mb-4">
            <ApprovalFilterBar
              activeFilter={approvalSubFilter}
              onFilterChange={this.handleSubFilterChange}
              counts={approvalCounts || {}}
            />
          </div>

          <div className="min-h-[400px]">
            {isLoading && !isRefreshing ? (
              <PostListSkeleton count={4} />
            ) : error ? (
              <Alert type="error" message={error} />
            ) : posts.length === 0 ? (
              <div className="bg-white border border-gray-200 border-dashed rounded-xl p-16 flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-6">
                  <HiEye className="text-amber-400 w-8 h-8" />
                </div>
                <h3 className="text-slate-900 font-bold text-xl mb-2">
                  {approvalSubFilter === "pending_approval"
                    ? "No posts pending approval"
                    : approvalSubFilter === "approved"
                      ? "No approved posts"
                      : approvalSubFilter === "revision_requested"
                        ? "No posts needing revision"
                        : "No rejected posts"}
                </h3>
                <p className="text-slate-500 max-w-sm">
                  {approvalSubFilter === "pending_approval"
                    ? "Posts submitted for approval will appear here."
                    : "Try switching filters or adjusting your date range."}
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] overflow-hidden divide-y divide-slate-100/80">
                {posts.map((post) => {
                  const postAccounts = (post.accountIds || [])
                    .map((id) => accounts.find((a) => a.id === id))
                    .filter(Boolean);
                  const needsRevision = post.approvalStatus === "PENDING_CORRECTION";

                  return (
                    <div key={post.id} className="relative">
                      {needsRevision && (
                        <div className="absolute -top-1 -right-1 z-10">
                          <span className="flex items-center gap-1 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse">
                            <HiExclamationTriangle className="w-3 h-3" />
                            Needs Edit
                          </span>
                        </div>
                      )}
                      <ApprovalPostCard
                        post={{
                          ...post,
                          approvalStatus: normalizeApprovalStatus(post.approvalStatus),
                        }}
                        accounts={postAccounts}
                        creator={
                          user
                            ? {
                                displayName: user.displayName || user.email,
                                photoURL: user.photoURL,
                                name: user.displayName || user.email,
                                avatar: user.photoURL,
                              }
                            : null
                        }
                        isSelected={selectedPostIds.has(post.id)}
                        onSelect={onSelectPost}
                        onReview={this.handleApprovalReview}
                        onOpenChat={this.handleOpenApprovalChat}
                        onViewPost={this.handleOpenApprovalReview}
                        commentCount={post.commentCount || 0}
                        latestComment={post.latestComment}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div ref={setLoaderRef} className="py-4">
              {isLoadingMore && <PostListSkeleton count={2} />}
            </div>
          </div>
        </div>

        {approvalChatPostId && (
          <div className="fixed right-0 top-0 bottom-0 w-[420px] z-40 animate-in slide-in-from-right duration-300">
            <ApprovalChatPanel
              postId={approvalChatPostId}
              postContent={approvalChatPostContent}
              currentUserId={user?.uid}
              onClose={this.handleCloseApprovalChat}
            />
          </div>
        )}

        {approvalReviewModal && (
          <ReviewModal
            action={approvalReviewModal.action}
            postIds={approvalReviewModal.postIds}
            onSubmit={this.handleReviewModalSubmit}
            onClose={this.handleCloseApprovalReviewModal}
          />
        )}

        {approvalReviewPost && (
          <ApprovalReviewPanel
            post={approvalReviewPost}
            accounts={(approvalReviewPost.accountIds || [])
              .map((id) => accounts.find((a) => a.id === id))
              .filter(Boolean)}
            currentUserId={user?.uid}
            onClose={this.handleCloseApprovalReview}
            onReviewSubmit={this.handleApprovalReviewSubmit}
            onEdit={onEditPost}
            onDelete={onDeleteWithConfirm}
          />
        )}
      </div>
    );
  }
}

export default ApprovalTab;
