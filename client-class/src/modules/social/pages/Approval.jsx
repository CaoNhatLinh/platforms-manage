/**
 * Approval Page
 *
 * Full approval management page.
 *
 * Features:
 * - Filter by approval status
 * - Post list with quick actions (approve, reject, revision)
 * - Bulk actions
 * - Full review panel with embedded chat
 * - Real-time updates via Socket.IO
 * - Unread counts per post
 * - Performance dashboard
 * - Notification center
 *
 * Class component with HOCs — matches PostManagement.jsx pattern.
 */

import React, { Component } from "react";
import { withRouter, withUser } from "@/shared/hoc";
import { logError, logInfo } from "@/shared/utils/logger";
import { approvalService } from "@/shared/services/approvalService";
import { postsService } from "@/shared/services/postsService";
import { socketService } from "@/shared/services/socketService";
import { toast } from "react-hot-toast";

import {
  Stack,
  Button,
  EmptyState,
  LoadingSpinner,
  Section,
  ConfirmationModal,
} from "@/shared/components/ui";
import { SearchInput } from "@/shared/components/Filter";
import UnreadBadge from "@/shared/components/ui/UnreadBadge";
import PerformanceDashboard from "@/shared/components/ui/PerformanceDashboard";
import * as accountsService from "@/shared/services/accountsService";
import {
  HiShieldCheck,
  HiClock,
  HiCheckCircle,
  HiXCircle,
  HiArrowPath,
  HiInboxStack,
  HiChartBar,
  HiBell,
  HiXMark,
} from "react-icons/hi2";

import ApprovalFilterBar from "../features/approval/components/ApprovalFilterBar";
import ApprovalPostCard from "../features/approval/components/ApprovalPostCard";
import ApprovalReviewPanel from "../features/approval/components/ApprovalReviewPanel";
import ReviewModal from "../features/approval/components/ReviewModal";
import Composer from "../features/posts/components/Composer";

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

      // Full review panel (replaces chat-only slide-in)
      reviewPanelPost: null,
      reviewPanelAccounts: [],

      // Bulk review modal
      reviewModalOpen: false,
      reviewAction: null,
      reviewPostIds: [],

      limit: 50,
      offset: 0,
      hasMore: false,

      // Enhanced features
      unreadCounts: {}, // postId -> unread count
      showDashboard: false,
      showNotifications: false,
      notifications: [],
      dashboardData: null,

      // Edit workflow
      editingPost: null,
      showEditModal: false,
      socialAccounts: [],

      // Delete workflow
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

  // ─── Socket.IO ───────────────────────────────────────────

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

  // ─── Data Loading ────────────────────────────────────────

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

  // ─── Filter / Search ─────────────────────────────────────

  handleFilterChange = (filter) => {
    this.setState({ activeFilter: filter, offset: 0 }, this.loadPosts);
  };

  handleSearchChange = (e) => {
    this.setState({ search: e.target.value });
  };

  // ─── Selection ───────────────────────────────────────────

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

  // ─── Review Actions ──────────────────────────────────────

  handleQuickReview = (postId, action) => {
    // Quick actions from the card → open bulk modal for confirmation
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

  // ─── View Post → Full Review Panel ───────────────────────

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
    // Find the full item for accounts if needed
    const item = this.state.posts.find((p) => p.post.id === post.id);
    const fullPost = item?.post || post;

    this.setState({
      editingPost: fullPost,
      showEditModal: true,
      reviewPanelPost: null, // Close review panel if open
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
      reviewPanelPost: null, // Close review panel to show confirmation modal clearly
    });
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

  // ─── Render Helpers ──────────────────────────────────────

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

    // Calculate total unread
    const totalUnread = Object.values(unreadCounts).reduce(
      (sum, count) => sum + count,
      0,
    );

    return (
      <div className="min-h-full pb-20">
        {/* Page Header */}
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

            {/* Header Actions */}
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

        {/* Filter Bar */}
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

        {/* Bulk Actions Bar */}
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
                onClick={() => this.handleBulkAction("approve")}
              >
                Approve All
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={<HiArrowPath className="w-4 h-4" />}
                onClick={() => this.handleBulkAction("request_revision")}
              >
                Request Revision
              </Button>
              <Button
                size="sm"
                variant="danger"
                icon={<HiXCircle className="w-4 h-4" />}
                onClick={() => this.handleBulkAction("reject")}
              >
                Reject
              </Button>
            </div>
          </div>
        )}

        {/* Select All */}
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

        {/* Post List — single column like other post lists */}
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

        {/* Full Review Panel (replaces chat-only slide-in) */}
        {reviewPanelPost && (
          <ApprovalReviewPanel
            post={reviewPanelPost}
            accounts={reviewPanelAccounts}
            creator={reviewPanelCreator}
            currentUserId={user?.uid}
            onClose={this.handleCloseReviewPanel}
            onReviewSubmit={this.handleReviewSubmit}
            onEdit={(p) => this.handleEditPost(p)}
            onDelete={(p) => this.handleDeletePost(p)}
          />
        )}

        {/* Bulk Review Modal (only for bulk actions from list) */}
        {reviewModalOpen && reviewAction && (
          <ReviewModal
            action={reviewAction}
            postIds={reviewPostIds}
            onSubmit={this.handleReviewSubmit}
            onClose={() =>
              this.setState({
                reviewModalOpen: false,
                reviewAction: null,
                reviewPostIds: [],
              })
            }
          />
        )}

        {/* Performance Dashboard Modal */}
        {showDashboard && (
          <PerformanceDashboard
            data={dashboardData}
            onClose={() => this.setState({ showDashboard: false })}
          />
        )}

        {/* Edit Post Modal overlay */}
        {showEditModal && editingPost && (
          <Composer
            isOpen={showEditModal}
            initialPost={editingPost}
            socialAccounts={this.state.socialAccounts}
            onClose={this.handleCloseEditModal}
            onPostCreated={() => {
              this.handleCloseEditModal();
              this.loadPosts();
            }}
          />
        )}

        {/* Confirmation Modal for Delete */}
        <ConfirmationModal
          isOpen={!!this.state.confirmingDeletePost}
          title="Delete Post"
          message="Are you sure you want to delete this post? This will reject the approval request and remove the post."
          confirmText="Delete Post"
          cancelText="Cancel"
          variant="danger"
          onConfirm={this.handleConfirmDelete}
          onClose={() => this.setState({ confirmingDeletePost: null })}
        />
      </div>
    );
  }
}

export default withRouter(withUser(Approval));
