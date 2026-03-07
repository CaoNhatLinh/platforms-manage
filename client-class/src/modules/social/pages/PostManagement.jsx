import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { HiTrash } from "react-icons/hi2";

import { getConnectedAccounts } from "../services/accountService";
import { APIErrorBoundary } from "../features/shared/feedback";
import {
  Button,
  Section,
} from "../features/shared/ui";
import { withRouter, withUser } from "../hoc";
import { withApiState } from "../hoc/withApiState";
import { postsService } from "../services/postsService";
import { socketService } from "../services/socketService";
import { logError } from "../utils/logger";
import {
  APPROVAL_SUB_FILTER_MAP,
  POSTS_PER_PAGE,
  PUBLISH_STATUS_TABS,
  deduplicateById,
} from "../constants/postManagement";
import {
  FilterStatus,
  PostManagementContent,
  PostManagementHeader,
  PostManagementToolbar,
  handleSelectPost as _handleSelectPost,
  handleSelectAll as _handleSelectAll,
  handleBulkAction as _handleBulkAction,
  handleBulkDelete as _handleBulkDelete,
  handleDelete as _handleDelete,
  handleDuplicateConfirmed as _handleDuplicate,
  handleSingleRetry as _handleSingleRetry,
  handlePublishNow as _handlePublishNow,
  handleReschedulePost as _handleReschedule,
  createDataClickHandlers,
  buildPostRowHandlers,
} from "../features/posts/post";
import { PostModals } from "../features/posts/post-management";

class PostManagement extends Component {
  constructor(props) {
    super(props);
    this.state = {
      // ── Core data ──
      posts: [],
      accounts: [],
      isLoading: true,
      isRefreshing: false,
      error: null,
      // ── Tab / View ──
      activeTab: "queued",
      viewMode: "list",
      // ── Filter / Search ──
      filterAccountIds: [],
      filterPlatform: "",
      searchQuery: "",
      startDate: null,
      endDate: null,
      // ── Pagination ──
      page: 1,
      nextCursor: null,
      hasMore: true,
      isLoadingMore: false,
      // ── Settings ──
      shouldIncludeStats:
        localStorage.getItem("postManagement_includeStats") !== "false",
      isSettingsDropdownOpen: false,
      // ── Selection / Bulk ──
      selectedPostIds: new Set(),
      isSelectAll: false,
      isBulkProcessing: false,
      bulkProgress: 0,
      // ── Post CRUD ──
      selectedPost: null,
      isDetailModalOpen: false,
      isCreatePostModalOpen: false,
      createStoryMode: false,
      editingPost: null,
      confirmDeletePost: null,
      confirmDuplicatePost: null,
      isDuplicating: false,
      publishNowLoading: null,
      // ── Schedule Groups ──
      isGroupEditModalOpen: false,
      selectedGroupId: null,
      // ── Approval (sub-filter for fetch) ──
      approvalSubFilter: "pending_approval",
      // ── Reschedule ──
      isRescheduleModalOpen: false,
      reschedulePost: null,
      rescheduleDate: "",
      rescheduleTime: "",
      isRescheduleLoading: false,
    };

    this.settingsRef = React.createRef();
    this.approvalTabRef = React.createRef();
    this.observer = null;
    this.loaderNode = null;

    this.dataClickHandlers = createDataClickHandlers(
      () => this.state,
      {
        onOpenDetail: (post) => this.handleOpenDetail(post),
        onSelectPost: (postId) => _handleSelectPost((s) => this.setState(s), postId),
        onEditPost: (post) => this.handleEditPost(post),
        onDeleteWithConfirm: (post) => this.handleDeleteWithConfirm(post),
        onDuplicateWithConfirm: (post) => this.handleDuplicateWithConfirm(post),
        onSingleRetry: (post) => _handleSingleRetry(post, this.fetchPosts),
        onReschedule: (post) => this.openRescheduleModal(post),
        onPublishNow: (post) => _handlePublishNow((s) => this.setState(s), post, this.fetchPosts),
      },
    );
  }

  componentDidMount() {
    this.fetchAccounts();
    this.fetchPosts();
    this.setupSocketListeners();
    document.addEventListener("mousedown", this.handleClickOutside);
    window.addEventListener("postsUpdated", this.handlePostsUpdated);
  }

  componentWillUnmount() {
    this.cleanupSocketListeners();
    document.removeEventListener("mousedown", this.handleClickOutside);
    window.removeEventListener("postsUpdated", this.handlePostsUpdated);
    if (this.observer) this.observer.disconnect();
  }

  setupSocketListeners = () => {
    this.socketUnsubs = [
      socketService.onApprovalSubmitted(() => {
        if (this.state.activeTab === "pending_review") this.fetchPosts();
      }),
      socketService.onApprovalReviewed((data) => {
        const actionLabels = {
          approve: "approved",
          reject: "rejected",
          request_revision: "sent for revision",
        };
        toast.success(
          `Post ${actionLabels[data.action] || "reviewed"} by ${data.reviewerName}`,
        );
        this.fetchPosts();
      }),
      socketService.onApprovalResubmitted(() => {
        if (this.state.activeTab === "pending_review") this.fetchPosts();
      }),
    ];
  };

  cleanupSocketListeners = () => {
    (this.socketUnsubs || []).forEach((fn) => typeof fn === "function" && fn());
    this.socketUnsubs = [];
  };

  setLoaderRef = (node) => {
    this.loaderNode = node;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (node) {
      this.observer = new IntersectionObserver(
        (entries) => {
          const target = entries[0];
          if (
            target.isIntersecting &&
            this.state.hasMore &&
            !this.state.isLoading &&
            !this.state.isLoadingMore
          ) {
            this.loadMorePosts();
          }
        },
        { root: null, rootMargin: "200px", threshold: 0.1 },
      );
      this.observer.observe(node);
    }
  };

  componentDidUpdate(prevProps, prevState) {
    const isLoading =
      this.state.isLoading ||
      this.state.isRefreshing ||
      this.state.isLoadingMore;

    if (prevProps.user !== this.props.user && !isLoading) {
      this.fetchPosts();
    }

    if (prevState.activeTab !== this.state.activeTab) {
      this.fetchPosts();
    }

    if (
      prevState.approvalSubFilter !== this.state.approvalSubFilter &&
      this.state.activeTab === "pending_review"
    ) {
      this.fetchPosts();
    }

    const statsChanged = prevState.shouldIncludeStats !== this.state.shouldIncludeStats;
    const isDeliveredTab = this.state.activeTab === "delivered";

    if (statsChanged && isDeliveredTab && !isLoading) {
      this.fetchPosts();
    }
  }

  handleClickOutside = (event) => {
    if (
      this.settingsRef.current &&
      !this.settingsRef.current.contains(event.target)
    ) {
      this.setState({ isSettingsDropdownOpen: false });
    }
  };

  handlePostsUpdated = () => {
    this.fetchPosts();
  };

  handleNoOp = () => {};

  toggleIncludeStats = () => {
    this.setState((prev) => {
      const newValue = !prev.shouldIncludeStats;
      localStorage.setItem("postManagement_includeStats", String(newValue));
      return { shouldIncludeStats: newValue };
    });
  };

  handleDateRangeChange = ({ startDate, endDate }) => {
    this.setState({ startDate, endDate }, () => this.fetchPosts());
  };

  loadMorePosts = () => {
    this.fetchPosts({ isLoadMore: true });
  };

  fetchAccounts = async () => {
    try {
      const result = await getConnectedAccounts();
      let accounts = result.data || result.accounts || [];

      this.setState({ accounts });
    } catch (error) {
      logError("Failed to fetch accounts", error);
    }
  };

  fetchPosts = async (options = {}) => {
    const { user } = this.props;
    const {
      activeTab,
      shouldIncludeStats,
      filterAccountIds,
      filterPlatform,
      searchQuery,
      startDate,
      endDate,
      nextCursor,
    } = this.state;
    const isLoadMore = options.isLoadMore;

    if (!user) {
      this.setState({ isLoading: false, error: "Please login to view posts" });
      return;
    }

    if (isLoadMore) {
      this.setState({ isLoadingMore: true, error: null });
    } else {
      this.setState({ isLoading: true, error: null, posts: [] });
    }

    try {
      const currentTab = PUBLISH_STATUS_TABS.find((t) => t.id === activeTab);
      const status = currentTab?.status;

      const queryParams = {
        status,
        accountIds: filterAccountIds.length > 0 ? filterAccountIds : undefined,
        platform: filterPlatform || undefined,
        search: searchQuery || undefined,
        includeStats: activeTab === "delivered" ? shouldIncludeStats : false,
        startDate,
        endDate,
        limit: POSTS_PER_PAGE,
        cursor: isLoadMore ? nextCursor : undefined,
      };

      if (activeTab === "pending_review") {
        delete queryParams.status;
        queryParams.approvalStatus =
          APPROVAL_SUB_FILTER_MAP[this.state.approvalSubFilter] ||
          "pending_approval";
      }

      if (activeTab === "queued") {
        queryParams.approvalStatus = "none";
      }

      const result = await postsService.getPosts(queryParams);
      if (!result.success) {
        throw new Error(result.message || "Failed to load posts");
      }
      const newPosts = result.data || [];
      const resultMeta = result.meta || {};

      this.setState((prevState) => ({
        posts: isLoadMore
          ? deduplicateById([...prevState.posts, ...newPosts])
          : newPosts,
        isLoading: false,
        isLoadingMore: false,
        selectedPostIds: isLoadMore ? prevState.selectedPostIds : new Set(),
        isSelectAll: false,
        nextCursor: resultMeta.nextCursor,
        hasMore: !!resultMeta.nextCursor,
      }));
    } catch (error) {
      logError("Failed to fetch posts", error);
      this.setState({
        isLoading: false,
        isLoadingMore: false,
        error: error.message || "Failed to load posts",
      });
    }
  };

  handleFilterApply = ({ accountIds, platform }) => {
    this.setState(
      { filterAccountIds: accountIds || [], filterPlatform: platform || "" },
      () => this.fetchPosts(),
    );
  };

  handleSearchSubmit = () => {
    this.fetchPosts();
  };

  handleClearFilters = () => {
    this.setState(
      { filterAccountIds: [], filterPlatform: "", searchQuery: "" },
      () => this.fetchPosts(),
    );
  };

  // ── Selection / Bulk ──

  handleSelectPost = (postId) => {
    _handleSelectPost((s) => this.setState(s), postId);
  };

  handleSelectAll = () => {
    _handleSelectAll((s) => this.setState(s), this.state.posts);
  };

  handleBulkAction = (action) => {
    _handleBulkAction((s) => this.setState(s), this.state.selectedPostIds, action, this.fetchPosts);
  };

  handleBulkDelete = () => {
    _handleBulkDelete((s) => this.setState(s), this.state.selectedPostIds, this.fetchPosts);
  };

  // ── Post CRUD ──

  toggleCreatePostModal = (isOpen) => {
    this.setState({ isCreatePostModalOpen: isOpen });
  };

  handlePostCreated = () => {
    this.toggleCreatePostModal(false);
    this.fetchPosts();
  };

  handleOpenDetail = (post) => {
    this.setState({ selectedPost: post, isDetailModalOpen: true });
  };

  handleCloseDetail = () => {
    this.setState({ selectedPost: null, isDetailModalOpen: false });
  };

  handleDelete = (post) => {
    _handleDelete((s) => this.setState(s), post);
  };

  handleDeleteWithConfirm = (post) => {
    this.setState({ confirmDeletePost: post, isDetailModalOpen: false });
  };

  handleDuplicateWithConfirm = (post) => {
    this.setState({ confirmDuplicatePost: post });
  };

  handleDuplicateConfirmed = () => {
    _handleDuplicate((s) => this.setState(s), this.state.confirmDuplicatePost, this.fetchPosts);
  };

  handleEditPost = (post) => {
    this.setState({ editingPost: post, isDetailModalOpen: false });
  };

  handleSingleRetry = (post) => {
    _handleSingleRetry(post, this.fetchPosts);
  };

  handlePublishNow = (post) => {
    _handlePublishNow((s) => this.setState(s), post, this.fetchPosts);
  };

  // ── Schedule Group ──

  handleOpenGroupEdit = (groupId) => {
    this.setState({ selectedGroupId: groupId, isGroupEditModalOpen: true });
  };

  handleCloseGroupEdit = () => {
    this.setState({ selectedGroupId: null, isGroupEditModalOpen: false });
  };

  handleGroupUpdated = () => {
    this.fetchPosts();
    this.handleCloseGroupEdit();
  };

  // ── Reschedule ──

  openRescheduleModal = (post) => {
    const currentTime = post.scheduledTime ? new Date(post.scheduledTime) : new Date();
    this.setState({
      isRescheduleModalOpen: true,
      reschedulePost: post,
      rescheduleDate: currentTime.toISOString().split("T")[0],
      rescheduleTime: currentTime.toTimeString().slice(0, 5),
    });
  };

  handleCloseRescheduleModal = () => {
    this.setState({
      isRescheduleModalOpen: false,
      reschedulePost: null,
      rescheduleDate: "",
      rescheduleTime: "",
    });
  };

  handleReschedulePost = () => {
    _handleReschedule(
      (s) => this.setState(s),
      this.state.reschedulePost,
      this.state.rescheduleDate,
      this.state.rescheduleTime,
      this.fetchPosts,
      this.handleCloseRescheduleModal,
    );
  };

  getPostRowHandlers = () => buildPostRowHandlers(this.dataClickHandlers);

  // ── Create / Edit composer ──

  handleOpenCreatePostModal = () => {
    this.setState({ isCreatePostModalOpen: true, createStoryMode: false });
  };

  handleOpenCreateStory = () => {
    this.setState({ isCreatePostModalOpen: true, createStoryMode: true });
  };

  handleCloseCreateComposer = () => {
    this.setState({ isCreatePostModalOpen: false, createStoryMode: false });
  };

  handleCloseEditComposer = () => {
    this.setState({ editingPost: null });
  };

  handleEditPostCreated = () => {
    this.setState({ editingPost: null });
    this.fetchPosts();
  };

  // ── Delete / Duplicate confirm ──

  handleCloseConfirmDelete = () => {
    this.setState({ confirmDeletePost: null });
  };

  handleConfirmDeletePost = () => {
    _handleDelete((s) => this.setState(s), this.state.confirmDeletePost);
    this.setState({ confirmDeletePost: null });
    this.fetchPosts();
  };

  handleCloseConfirmDuplicate = () => {
    this.setState({ confirmDuplicatePost: null });
  };

  // ── View / Search / Tab / Filter ──

  handleRefreshPosts = () => {
    this.setState({ isRefreshing: true }, () => this.fetchPosts());
  };

  handleSetActiveTab = (e) => {
    const tabId = e.currentTarget.dataset.tabId;
    this.setState({ activeTab: tabId, page: 1 });
  };

  handleSetViewMode = (mode) => {
    this.setState({ viewMode: mode });
  };

  handleSearchQueryChange = (e) => {
    this.setState({ searchQuery: e.target.value });
  };

  handleClearSelection = () => {
    this.setState({ selectedPostIds: new Set(), isSelectAll: false });
  };

  handleToggleSettingsDropdown = () => {
    this.setState((prev) => ({ isSettingsDropdownOpen: !prev.isSettingsDropdownOpen }));
  };

  handleDismissError = () => {
    this.setState({ error: null });
  };

  handleClearDateRange = () => {
    this.setState({ startDate: null, endDate: null }, () => this.fetchPosts());
  };

  handleApprovalSubFilterChange = (value) => {
    this.setState({ approvalSubFilter: value });
  };

  handleRescheduleDateChange = (e) => {
    this.setState({ rescheduleDate: e.target.value });
  };

  handleRescheduleTimeChange = (e) => {
    this.setState({ rescheduleTime: e.target.value });
  };

  renderBulkActionButtons = () => {
    const { selectedPostIds, isBulkProcessing } = this.state;
    if (!selectedPostIds.size) return null;
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={this.handleBulkDelete}
          disabled={isBulkProcessing}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50"
        >
          <HiTrash className="w-3.5 h-3.5" />
          Delete ({selectedPostIds.size})
        </button>
      </div>
    );
  };

  // ── Render ──

  render() {
    const {
      isLoading,
      isRefreshing,
      error,
      activeTab,
      accounts,
      posts,
      selectedPostIds,
      shouldIncludeStats,
      isSettingsDropdownOpen,
      isCreatePostModalOpen,
      filterAccountIds,
      filterPlatform,
      searchQuery,
      viewMode,
    } = this.state;

    return (
      <APIErrorBoundary onError={this.handleApiError} maxRetries={2}>
        <Section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <PostManagementHeader
            startDate={this.state.startDate}
            endDate={this.state.endDate}
            onDateRangeChange={this.handleDateRangeChange}
            onRefresh={this.handleRefreshPosts}
            onCreatePost={this.handleOpenCreatePostModal}
            onCreateStory={this.handleOpenCreateStory}
            onCreateReel={this.handleOpenCreatePostModal}
          />

          {/* ── Tab bar ── */}
          <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-hide">
            {PUBLISH_STATUS_TABS.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "primary" : "secondary"}
                size="sm"
                data-tab-id={tab.id}
                onClick={this.handleSetActiveTab}
                className={`rounded-md px-4 font-medium whitespace-nowrap shadow-sm transition-all border ${
                  activeTab === tab.id
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </div>
              </Button>
            ))}
          </div>

          <PostManagementToolbar
            activeTab={activeTab}
            viewMode={viewMode}
            onSetViewMode={this.handleSetViewMode}
            searchQuery={searchQuery}
            onSearchChange={this.handleSearchQueryChange}
            onSearchSubmit={this.handleSearchSubmit}
            accounts={accounts}
            filterAccountIds={filterAccountIds}
            filterPlatform={filterPlatform}
            onFilterApply={this.handleFilterApply}
            onClearFilters={this.handleClearFilters}
            selectedPostIds={selectedPostIds}
            onClearSelection={this.handleClearSelection}
            renderBulkActionButtons={this.renderBulkActionButtons}
            isSettingsDropdownOpen={isSettingsDropdownOpen}
            onToggleSettingsDropdown={this.handleToggleSettingsDropdown}
            shouldIncludeStats={shouldIncludeStats}
            onToggleIncludeStats={this.toggleIncludeStats}
            settingsRef={this.settingsRef}
          />

          <FilterStatus
            error={error}
            startDate={this.state.startDate}
            endDate={this.state.endDate}
            onDismissError={this.handleDismissError}
            onClearDateRange={this.handleClearDateRange}
          />

          {/* ── Content area ── */}
          <div className="space-y-4">
            <PostManagementContent
              activeTab={activeTab}
              viewMode={viewMode}
              posts={posts}
              accounts={accounts}
              isLoading={isLoading}
              isRefreshing={isRefreshing}
              isLoadingMore={this.state.isLoadingMore}
              error={error}
              selectedPostIds={selectedPostIds}
              shouldIncludeStats={shouldIncludeStats}
              publishNowLoading={this.state.publishNowLoading}
              postRowHandlers={this.getPostRowHandlers()}
              user={this.props.user}
              filterAccountIds={filterAccountIds}
              filterPlatform={filterPlatform}
              searchQuery={searchQuery}
              approvalTabRef={this.approvalTabRef}
              onRefresh={this.handleRefreshPosts}
              onOpenGroupEdit={this.handleOpenGroupEdit}
              onSelectPost={this.handleSelectPost}
              onEditPost={this.handleEditPost}
              onDeleteWithConfirm={this.handleDeleteWithConfirm}
              onApprovalSubFilterChange={this.handleApprovalSubFilterChange}
              setLoaderRef={this.setLoaderRef}
              onCreatePost={this.handleOpenCreatePostModal}
              onOpenDetail={this.handleOpenDetail}
            />

            {/* ── All modals via PostModals ── */}
            <PostModals
              isCreatePostModalOpen={isCreatePostModalOpen}
              editingPost={this.state.editingPost}
              accounts={accounts}
              createStoryMode={this.state.createStoryMode}
              onCloseCreateComposer={this.handleCloseCreateComposer}
              onPostCreated={this.handlePostCreated}
              onCloseEditComposer={this.handleCloseEditComposer}
              onEditPostCreated={this.handleEditPostCreated}
              selectedPost={this.state.selectedPost}
              isDetailModalOpen={this.state.isDetailModalOpen}
              onCloseDetail={this.handleCloseDetail}
              onDeleteWithConfirm={this.handleDeleteWithConfirm}
              onRefresh={this.fetchPosts}
              confirmDeletePost={this.state.confirmDeletePost}
              onCloseConfirmDelete={this.handleCloseConfirmDelete}
              onConfirmDelete={this.handleConfirmDeletePost}
              confirmDuplicatePost={this.state.confirmDuplicatePost}
              isDuplicating={this.state.isDuplicating}
              onCloseConfirmDuplicate={this.handleCloseConfirmDuplicate}
              onConfirmDuplicate={this.handleDuplicateConfirmed}
              isGroupEditModalOpen={this.state.isGroupEditModalOpen}
              selectedGroupId={this.state.selectedGroupId}
              onCloseGroupEdit={this.handleCloseGroupEdit}
              onGroupUpdated={this.handleGroupUpdated}
              isRescheduleModalOpen={this.state.isRescheduleModalOpen}
              rescheduleDate={this.state.rescheduleDate}
              rescheduleTime={this.state.rescheduleTime}
              onCloseReschedule={this.handleCloseRescheduleModal}
              onRescheduleDateChange={this.handleRescheduleDateChange}
              onRescheduleTimeChange={this.handleRescheduleTimeChange}
              onConfirmReschedule={this.handleReschedulePost}
              isRescheduleLoading={this.state.isRescheduleLoading}
            />
          </div>
        </Section>
      </APIErrorBoundary>
    );
  }
}

const PostManagementWithContext = withRouter(
  withUser(withApiState()(PostManagement)),
);
export default PostManagementWithContext;
