import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiArrowPath,
  HiCheckCircle,
  HiChartBar,
  HiInboxStack,
  HiShieldCheck,
  HiXCircle,
} from "react-icons/hi2";

import { SearchInput } from "../components/shared/filter";
import {
  Button,
  ConfirmationModal,
  EmptyState,
  LoadingSpinner,
} from "../components/shared/ui";
import {
  ApprovalFilterBar,
  ApprovalPostCard,
  ApprovalReviewPanel,
  PerformanceDashboard,
  ReviewModal,
} from "../components/approval";
import { UnreadBadge } from "../components/shared/badges";
import { Composer } from "../components/content/composer";
import { withRouter, withUser } from "../hoc";
import * as accountsService from "../services/accountService";
import { approvalService } from "../services/approvalService";
import { postsService } from "../services/postsService";
import { socketService } from "../services/socketService";
import { logError, logInfo } from "../utils/logger";

const DEFAULT_APPROVAL_LIMIT = 50;

class Approval extends Component {
  constructor(props) {
    super(props);
    this.state = {
      posts: [],
      counts: { pending: 0, approved: 0, revision_requested: 0, rejected: 0 },
      totalCount: 0,
      loading: true,
      activeFilter: "pending_approval",
      search: "",
      selectedIds: new Set(),

      reviewPanelPost: null,
      reviewPanelAccounts: [],

      reviewModalOpen: false,
      reviewAction: null,
      reviewPostIds: [],

      limit: DEFAULT_APPROVAL_LIMIT,
      offset: 0,
      hasMore: false,

      unreadCounts: {},
      showDashboard: false,
      showNotifications: false,
      notifications: [],
      dashboardData: null,

      editingPost: null,
      showEditModal: false,
      socialAccounts: [],

      confirmingDeletePost: null,
    };

    this.socketUnsubs = [];
  }

  componentDidMount() {
    this.loadPosts();
    this.loadUnreadCounts();
    this.loadSocialAccounts();
    this.setupSocketListeners();
  }

  componentWillUnmount() {
    this.cleanupSocketListeners();
  }

  setupSocketListeners = () => {
    const unsub1 = socketService.onApprovalSubmitted((data) => {
      logInfo("Approval", `Post submitted: ${data.postId}`);
      toast.success(`Post submitted for approval`);
      this.loadPosts();
    });

    const unsub2 = socketService.onApprovalReviewed((data) => {
      logInfo("Approval", `Post reviewed: ${data.postId} → ${data.action}`);
      const actionLabels = {
        approve: "approved",
        reject: "rejected",
        request_revision: "sent back for revision",
      };
      toast.success(
        `Post ${actionLabels[data.action] || "reviewed"} by ${data.reviewerName}`,
      );
      this.loadPosts();
    });

    const unsub3 = socketService.onApprovalResubmitted((data) => {
      logInfo("Approval", `Post resubmitted: ${data.postId}`);
      toast.success(`Post resubmitted for approval`);
      this.loadPosts();
    });

    this.socketUnsubs = [unsub1, unsub2, unsub3];
  };

  cleanupSocketListeners = () => {
    this.socketUnsubs.forEach((fn) => typeof fn === "function" && fn());
    this.socketUnsubs = [];
  };

  loadSocialAccounts = async () => {
    try {
      const result = await accountsService.fetchConnectedAccountsWithAvatars();
      if (result.success) {
        this.setState({ socialAccounts: result.accounts });
      }
    } catch (err) {
      logError("Approval.loadSocialAccounts", err);
    }
  };

  loadPosts = async () => {
    const { activeFilter, limit, offset } = this.state;

    this.setState({ loading: true });
    try {
      const result = await approvalService.getPendingPosts({
        approvalFilter: activeFilter === "all" ? undefined : activeFilter,
        limit,
        offset,
        includeCommentPreview: true,
      });

      if (result?.success) {
        const data = result.data || result;
        const posts = (data.posts || []).map((item) => ({
          ...item,
          post: {
            ...(item.post || {}),
            id: item.post?.id?.value || item.post?.id || item.postId,
            content: item.post?.content?.value || item.post?.content || "",
            mediaUrls:
              item.post?.media?.map((m) => m.url || m) ||
              item.post?.mediaUrls ||
              [],
            scheduledTime: item.post?.scheduledTime,
            approvalStatus: item.post?.approvalStatus || "none",
            targetAccounts: item.post?.targetAccounts || [],
            firstComment: item.post?.firstComment,
            creator: item.creator || item.post?.creator || null,
          },
        }));

        this.setState({
          posts,
          counts: data.counts || {
            pending: 0,
            approved: 0,
            revision_requested: 0,
            rejected: 0,
          },
          totalCount: data.total || posts.length,
          hasMore: data.pagination?.hasMore || false,
          loading: false,
          selectedIds: new Set(),
        });
      } else {
        this.setState({ posts: [], loading: false });
      }
    } catch (err) {
      logError("Approval.loadPosts", err);
      toast.error("Failed to load approval posts");
      this.setState({ loading: false });
    }
  };

  loadUnreadCounts = async () => {
    try {
      const result = await approvalService.getUnreadCounts();
      if (result?.success) {
        this.setState({
          unreadCounts: result.data?.byPost || result.byPost || {},
        });
      }
    } catch (err) {
      logError("Approval.loadUnreadCounts", err);
    }
  };

  loadDashboard = async () => {
    try {
      const result = await approvalService.getDashboard();
      if (result?.success) {
        this.setState({
          dashboardData: result.data?.dashboard || result.dashboard || null,
          showDashboard: true,
        });
      }
    } catch (err) {
      logError("Approval.loadDashboard", err);
      toast.error("Failed to load dashboard");
    }
  };

  handleFilterChange = (filter) => {
    this.setState({ activeFilter: filter, offset: 0 }, this.loadPosts);
  };

  handleSearchChange = (e) => {
    this.setState({ search: e.target.value });
  };

  handleSelectPost = (postId) => {
    this.setState((prev) => {
      const next = new Set(prev.selectedIds);
      next.has(postId) ? next.delete(postId) : next.add(postId);
      return { selectedIds: next };
    });
  };

  handleSelectAll = () => {
    this.setState((prev) => {
      const allIds = prev.posts.map((p) => p.post.id);
      const allSelected = allIds.every((id) => prev.selectedIds.has(id));
      return { selectedIds: allSelected ? new Set() : new Set(allIds) };
    });
  };

  handleQuickReview = (postId, action) => {
    this.setState({
      reviewModalOpen: true,
      reviewAction: action,
      reviewPostIds: [postId],
    });
  };

  handleBulkAction = (action) => {
    const { selectedIds } = this.state;
    if (selectedIds.size === 0) return;
    this.setState({
      reviewModalOpen: true,
      reviewAction: action,
      reviewPostIds: Array.from(selectedIds),
    });
  };

  handleBulkApprove = () => this.handleBulkAction("approve");

  handleBulkRequestRevision = () => this.handleBulkAction("request_revision");

  handleBulkReject = () => this.handleBulkAction("reject");

  handleReviewSubmit = async (data) => {
    try {
      const result = await approvalService.reviewPosts(data);
      if (result?.success) {
        const count =
          result.data?.successCount ||
          result.successCount ||
          data.postIds.length;
        toast.success(
          `${count} post(s) ${data.action === "approve" ? "approved" : data.action === "reject" ? "rejected" : "sent for revision"}`,
        );
        this.setState({
          reviewModalOpen: false,
          reviewAction: null,
          reviewPostIds: [],
          reviewPanelPost: null,
        });
        this.loadPosts();
      }
    } catch (err) {
      logError("Approval.handleReviewSubmit", err);
      toast.error("Review action failed");
    }
  };

  handleViewPost = (post) => {
    const item = this.state.posts.find((p) => p.post.id === post.id);
    this.setState({
      reviewPanelPost: item?.post || post,
      reviewPanelAccounts: item?.accounts || [],
      reviewPanelCreator: item?.creator || item?.post?.creator || null,
    });
  };

  handleCloseReviewPanel = () => {
    this.setState({ reviewPanelPost: null, reviewPanelAccounts: [] });
  };

  handleEditPost = (post) => {
    const item = this.state.posts.find((p) => p.post.id === post.id);
    const fullPost = item?.post || post;

    this.setState({
      editingPost: fullPost,
      showEditModal: true,
      reviewPanelPost: null,
    });
  };

  handleCloseEditModal = () => {
    this.setState({
      showEditModal: false,
      editingPost: null,
    });
  };

  handleDeletePost = (post) => {
    this.setState({
      confirmingDeletePost: post,
      reviewPanelPost: null,
    });
  };

  handleCancelDelete = () => {
    this.setState({ confirmingDeletePost: null });
  };

  handleCloseReviewModal = () => {
    this.setState({
      reviewModalOpen: false,
      reviewAction: null,
      reviewPostIds: [],
    });
  };

  handleCloseDashboard = () => {
    this.setState({ showDashboard: false });
  };

  handlePostCreated = () => {
    this.handleCloseEditModal();
    this.loadPosts();
  };

  handleConfirmDelete = async () => {
    const post = this.state.confirmingDeletePost;
    if (!post) return;

    try {
      const result = await postsService.deletePost(post.id);
      if (result?.success) {
        toast.success("Post deleted successfully");
        this.setState({ reviewPanelPost: null, confirmingDeletePost: null });
        this.loadPosts();
      } else {
        toast.error(
          "Failed to delete post: " + (result?.message || "Unknown error"),
        );
        this.setState({ confirmingDeletePost: null });
      }
    } catch (err) {
      logError("Approval.handleConfirmDelete", err);
      toast.error(err?.message || "Failed to delete post");
      this.setState({ confirmingDeletePost: null });
    }
  };

  getFilteredPosts = () => {
    const { posts, search } = this.state;
    if (!search.trim()) return posts;
    const q = search.toLowerCase();
    return posts.filter((item) => {
      const content = (item.post?.content || "").toLowerCase();
      const accounts = (item.accounts || [])
        .map((a) => a.name?.toLowerCase() || "")
        .join(" ");
      return content.includes(q) || accounts.includes(q);
    });
  };

  render() {
    const {
      loading,
      activeFilter,
      counts,
      totalCount,
      selectedIds,
      reviewPanelPost,
      reviewPanelAccounts,
      reviewPanelCreator,
      reviewModalOpen,
      reviewAction,
      reviewPostIds,
      search,
      unreadCounts,
      showDashboard,
      dashboardData,
      showEditModal,
      editingPost,
    } = this.state;

    const user = this.props.user;

    const filteredPosts = this.getFilteredPosts();
    const hasSelection = selectedIds.size > 0;
    const allSelected =
      filteredPosts.length > 0 &&
      filteredPosts.every((p) => selectedIds.has(p.post.id));

    const totalUnread = Object.values(unreadCounts).reduce(
      (sum, count) => sum + count,
      0,
    );

    return (
      <div className="min-h-full pb-20">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 mb-1">
              <HiShieldCheck className="w-7 h-7 text-[var(--color-primary)]" />
              <h1 className="text-xl font-bold text-[var(--color-text-main)]">
                Approval
              </h1>
              {totalCount > 0 && (
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {totalCount}
                </span>
              )}
              {totalUnread > 0 && (
                <UnreadBadge count={totalUnread} variant="primary" size="sm" />
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={this.loadDashboard}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-all"
              >
                <HiChartBar className="w-4 h-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
            </div>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] ml-10">
            Review and manage post approvals. Collaborate with your team via
            comments.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
          <ApprovalFilterBar
            activeFilter={activeFilter}
            onFilterChange={this.handleFilterChange}
            counts={counts}
            totalCount={totalCount}
          />
          <SearchInput
            placeholder="Search posts..."
            value={search}
            onChange={this.handleSearchChange}
            className="w-full sm:w-64"
          />
        </div>

        {hasSelection && (
          <div className="flex items-center gap-2 mb-4 px-4 py-2.5 bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 rounded-xl">
            <span className="text-sm font-medium text-[var(--color-text-main)]">
              {selectedIds.size} selected
            </span>
            <div className="flex items-center gap-1.5 ml-auto">
              <Button
                size="sm"
                variant="primary"
                icon={<HiCheckCircle className="w-4 h-4" />}
                onClick={this.handleBulkApprove}
              >
                Approve All
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={<HiArrowPath className="w-4 h-4" />}
                onClick={this.handleBulkRequestRevision}
              >
                Request Revision
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={<HiXCircle className="w-4 h-4" />}
                onClick={this.handleBulkReject}
              >
                Reject
              </Button>
            </div>
          </div>
        )}

        {filteredPosts.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={this.handleSelectAll}
              className="w-4 h-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer"
            />
            <span className="text-xs text-[var(--color-text-muted)]">
              Select all ({filteredPosts.length})
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : filteredPosts.length === 0 ? (
          <EmptyState
            icon={<HiInboxStack className="w-8 h-8" />}
            title="No posts found"
            message={
              activeFilter === "all"
                ? "No posts require approval at this time."
                : `No ${activeFilter.replace(/_/g, " ")} posts.`
            }
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] overflow-hidden divide-y divide-slate-100/80">
            {filteredPosts.map((item) => (
              <ApprovalPostCard
                key={item.post.id}
                post={item.post}
                commentCount={item.commentCount || 0}
                latestComment={item.latestComment}
                accounts={item.accounts || []}
                creator={item.creator || item.post?.creator}
                isSelected={selectedIds.has(item.post.id)}
                onSelect={this.handleSelectPost}
                onReview={this.handleQuickReview}
                onViewPost={this.handleViewPost}
                unreadCount={unreadCounts[item.post.id] || 0}
              />
            ))}
          </div>
        )}

        {reviewPanelPost && (
          <ApprovalReviewPanel
            post={reviewPanelPost}
            accounts={reviewPanelAccounts}
            creator={reviewPanelCreator}
            currentUserId={user?.uid}
            onClose={this.handleCloseReviewPanel}
            onReviewSubmit={this.handleReviewSubmit}
            onEdit={this.handleEditPost}
            onDelete={this.handleDeletePost}
          />
        )}

        {reviewModalOpen && reviewAction && (
          <ReviewModal
            action={reviewAction}
            postIds={reviewPostIds}
            onSubmit={this.handleReviewSubmit}
            onClose={this.handleCloseReviewModal}
          />
        )}

        {showDashboard && (
          <PerformanceDashboard
            data={dashboardData}
            onClose={this.handleCloseDashboard}
          />
        )}

        {showEditModal && editingPost && (
          <Composer
            isOpen={showEditModal}
            initialPost={editingPost}
            socialAccounts={this.state.socialAccounts}
            onClose={this.handleCloseEditModal}
            onPostCreated={this.handlePostCreated}
          />
        )}

        <ConfirmationModal
          isOpen={!!this.state.confirmingDeletePost}
          title="Delete Post"
          message="Are you sure you want to delete this post? This will reject the approval request and remove the post."
          confirmText="Delete Post"
          cancelText="Cancel"
          variant="danger"
          onConfirm={this.handleConfirmDelete}
          onClose={this.handleCancelDelete}
        />
      </div>
    );
  }
}

export default withRouter(withUser(Approval));
