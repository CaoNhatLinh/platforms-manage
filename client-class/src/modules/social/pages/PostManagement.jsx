import React, { Component } from "react";
import { withRouter, withUser } from "@/shared/hoc";
import { logError, logInfo } from "@/shared/utils/logger";
import { postsService } from "@/shared/services/postsService";
import { scheduleGroupsService } from "@/shared/services/scheduleGroupsService";
import { approvalService } from "@/shared/services/approvalService";
import { getConnectedAccounts } from "@/modules/social/features/accounts/services/accountService";
import { inferMediaType } from "@/shared/utils/postUtils";
import { formatNumber, truncateText } from "@/shared/utils/formatters";
import { resolvePostAccount } from "@/shared/utils/accountUtils";
import {
  Stack,
  Button,
  Section,
  Alert,
  EmptyState,
  LoadingSpinner,
  DateRangePicker,
  AccountAvatar,
} from "@/shared/components/ui";
import ConfirmModal from "@/shared/components/modals/ConfirmModal";
import PostListSkeleton from "@/shared/components/Skeleton/PostSkeleton";
import {
  HiCalendarDays,
  HiVideoCamera,
  HiPhoto,
  HiRectangleStack,
} from "react-icons/hi2";
import {
  HiClock,
  HiCheckCircle,
  HiXCircle,
  HiArrowPath,
  HiPlus,
  HiTrash,
  HiPencilSquare,
  HiDocumentDuplicate,
  HiExclamationTriangle,
  HiInboxStack,
  HiEye,
  HiChevronDown,
  HiChevronRight,
  HiHeart,
  HiChatBubbleLeft,
  HiShare,
  HiChartBar,
  HiCog6Tooth,
  HiPause,
  HiPlay,
  HiUserGroup,
  HiDocumentText,
  HiFilm,
  HiXMark,
} from "react-icons/hi2";
import { MdPhotoLibrary, MdAutoAwesomeMotion } from "react-icons/md";
import { HiLink as LinkIcon } from "react-icons/hi2";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import PostDetailModal from "@/modules/social/features/planner/components/PostDetailModal";
import GroupEditModal from "@/modules/social/features/posts/components/GroupEditModal";
import APIErrorBoundary from "@/shared/components/feedback/APIErrorBoundary";
import { withApiState } from "@/shared/hoc/withApiState";
import { postsQueueManager } from "@/shared/services/postsQueueManager";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import Composer from "@/modules/social/features/posts/components/Composer";
import { PostsFilter, SearchInput } from "@/shared/components/Filter";
import CreatePostButton from "@/shared/components/post/CreatePostButton";
import CalendarGrid from "@/modules/social/features/planner/components/CalendarGrid";
import { HiListBullet, HiCalendar } from "react-icons/hi2";
import ApprovalPostCard from "@/modules/social/features/approval/components/ApprovalPostCard";
import ApprovalFilterBar from "@/modules/social/features/approval/components/ApprovalFilterBar";
import ApprovalChatPanel from "@/modules/social/features/approval/components/ApprovalChatPanel";
import ReviewModal from "@/modules/social/features/approval/components/ReviewModal";
import ApprovalReviewPanel from "@/modules/social/features/approval/components/ApprovalReviewPanel";
import { socketService } from "@/shared/services/socketService";

// Media Type Icon Component
const MediaTypeIcon = ({ type, size = 12 }) => {
  const iconProps = { size, className: "text-white drop-shadow-md" };
  switch (type?.toLowerCase()) {
    case "video":
      return <HiVideoCamera {...iconProps} />;
    case "carousel":
      return <MdAutoAwesomeMotion {...iconProps} />;
    case "link":
      return <LinkIcon {...iconProps} />;
    case "text":
      return <span className="text-slate-400 font-bold text-xs">Aa</span>;
    case "image":
    default:
      return <MdPhotoLibrary {...iconProps} />;
  }
};

const PUBLISH_STATUS_TABS = [
  {
    id: "queued",
    label: "Scheduled",
    icon: HiClock,
    color: "blue",
    status: "scheduled",
  },
  {
    id: "unscheduled",
    label: "Drafts",
    icon: HiInboxStack,
    color: "slate",
    status: "draft",
  },
  {
    id: "pending_review",
    label: "Pending Approval",
    icon: HiEye,
    color: "amber",
    status: null,
  },
  {
    id: "delivered",
    label: "Published",
    icon: HiCheckCircle,
    color: "green",
    status: "published",
  },
  {
    id: "error",
    label: "Failed",
    icon: HiXCircle,
    color: "red",
    status: "failed",
  },
];

const APPROVAL_STATUS = {
  PENDING_APPROVAL: {
    label: "Pending Approval",
    color: "bg-amber-100 text-amber-700 border border-amber-200",
    Icon: HiClock,
    iconColor: "text-amber-500",
  },
  PENDING_CORRECTION: {
    label: "Needs Revision",
    color: "bg-orange-100 text-orange-700 border border-orange-200",
    Icon: HiPencilSquare,
    iconColor: "text-orange-500",
  },
  PENDING_CLIENT_APPROVAL: {
    label: "Client Review",
    color: "bg-purple-100 text-purple-700 border border-purple-200",
    Icon: HiEye,
    iconColor: "text-purple-500",
  },
  APPROVED: {
    label: "Approved",
    color: "bg-green-100 text-green-700 border border-green-200",
    Icon: HiCheckCircle,
    iconColor: "text-green-500",
  },
  DRAFT: {
    label: "Draft",
    color: "bg-slate-100 text-slate-600 border border-slate-200",
    Icon: HiDocumentDuplicate,
    iconColor: "text-slate-400",
  },
};

class PostManagement extends Component {
  constructor(props) {
    super(props);
    this.state = {
      // Data
      posts: [],
      accounts: [],

      // Loading states
      isLoading: true,
      isRefreshing: false,
      error: null,

      // Active Tab
      activeTab: "queued",
      viewMode: "list", // 'list' | 'calendar'

      // Filters (từ Calendar)
      filterAccountIds: [],
      filterPlatform: "",
      searchQuery: "",

      // Selection (bulk operations)
      selectedPostIds: new Set(),
      isSelectAll: false,

      // Modal states
      selectedPost: null,
      isDetailModalOpen: false,
      isCreatePostModalOpen: false,

      // Pagination & Date
      startDate: null,
      endDate: null,
      page: 1,
      nextCursor: null,
      hasMore: true,
      isLoadingMore: false,

      // Settings (đồng chi cho Delivered tab)
      includeStats:
        localStorage.getItem("postManagement_includeStats") !== "false",
      showSettingsDropdown: false,

      // ═══════════════════════════════════════════════════════════════════════
      // Schedule Groups State
      // ═══════════════════════════════════════════════════════════════════════
      expandedGroups: new Set(), // Track which groups are expanded
      isGroupEditModalOpen: false,
      selectedGroupId: null,
      groupActionLoading: null, // groupId being actioned (pause/resume/delete)

      // ═══════════════════════════════════════════════════════════════════════
      // Per-post Reschedule State
      // ═══════════════════════════════════════════════════════════════════════
      isRescheduleModalOpen: false,
      reschedulePost: null,
      rescheduleDate: "",
      rescheduleTime: "",
      rescheduleLoading: false,
      publishNowLoading: null, // postId being published

      // ═══════════════════════════════════════════════════════════════════════
      // Bulk Progress State
      // ═══════════════════════════════════════════════════════════════════════
      isBulkProcessing: false,
      bulkProgress: 0,

      // ═══════════════════════════════════════════════════════════════════════
      // Approval Panel State
      // ═══════════════════════════════════════════════════════════════════════
      approvalSubFilter: "pending_approval", // 'pending_approval' | 'approved' | 'revision_requested' | 'rejected'
      approvalCounts: {}, // { pending_approval: N, approved: N, ... }
      approvalChatPostId: null, // postId for open chat panel
      approvalChatPostContent: "", // content preview for chat
      approvalReviewModal: null, // { action, postIds } to open ReviewModal
      approvalReviewPost: null, // full post object for dedicated review panel

      // ═══════════════════════════════════════════════════════════════════════
      // Confirm / Edit Modal State
      // ═══════════════════════════════════════════════════════════════════════
      confirmDeletePost: null, // post to delete after confirmation
      confirmDuplicatePost: null, // post to duplicate after confirmation
      isDuplicating: false, // loading state for duplicate action
      editingPost: null, // post being edited in Composer
    };

    this.settingsRef = React.createRef();
    this.observer = null;
    this.loaderNode = null;
  }

  componentDidMount() {
    this.fetchAccounts();
    this.fetchPosts(); // Load initial tab data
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

  // ─────────────────────────────────────────────
  // Socket.IO Real-time listeners
  // ─────────────────────────────────────────────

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
    // ✅ GUARD: Prevent fetch during active loading
    const isLoading =
      this.state.isLoading ||
      this.state.isRefreshing ||
      this.state.isLoadingMore;

    // User changed → refetch (with loading guard)
    if (prevProps.user !== this.props.user && !isLoading) {
      this.fetchPosts();
    }

    // Tab changed → refetch
    if (prevState.activeTab !== this.state.activeTab) {
      this.fetchPosts();
    }

    // Approval sub-filter changed → refetch
    if (
      prevState.approvalSubFilter !== this.state.approvalSubFilter &&
      this.state.activeTab === "pending_review"
    ) {
      this.fetchPosts();
    }

    // includeStats changed (only when in Delivered tab and not loading)
    const statsChanged = prevState.includeStats !== this.state.includeStats;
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
      this.setState({ showSettingsDropdown: false });
    }
  };

  handlePostsUpdated = () => {
    this.fetchPosts();
  };

  toggleIncludeStats = () => {
    this.setState((prev) => {
      const newValue = !prev.includeStats;
      localStorage.setItem("postManagement_includeStats", String(newValue));
      return { includeStats: newValue };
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
      includeStats,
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
      this.setState({ isLoading: true, error: null, posts: [] }); // Reset posts on fresh fetch
    }

    try {
      // Map tab to status
      // ... (keep existing status mapping)
      const currentTab = PUBLISH_STATUS_TABS.find((t) => t.id === activeTab);
      const status = currentTab?.status;

      // Build query params
      const queryParams = {
        status,
        accountIds: filterAccountIds.length > 0 ? filterAccountIds : undefined,
        platform: filterPlatform || undefined,
        search: searchQuery || undefined,
        // Include stats logic
        includeStats: activeTab === "delivered" ? includeStats : false,
        // Date Range
        startDate,
        endDate,
        // Pagination
        limit: 15,
        cursor: isLoadMore ? nextCursor : undefined,
      };

      // Pending Review filter override — use sub-filter for detailed filtering
      if (activeTab === "pending_review") {
        delete queryParams.status;
        const subFilterMap = {
          pending_approval: "pending_approval",
          approved: "approved",
          revision_requested: "revision_requested",
          rejected: "rejected",
        };
        queryParams.approvalStatus =
          subFilterMap[this.state.approvalSubFilter] || "pending_approval";
      }

      // Scheduled tab: exclude posts in approval workflow
      if (activeTab === "queued") {
        queryParams.approvalStatus = "none";
      }

      const result = await postsService.getPosts(queryParams);
      if (!result.success) {
        throw new Error(result.message || "Failed to load posts");
      }
      const newPosts = result.data || [];
      const resultMeta = result.meta || {};

      // Deduplicate posts by ID to prevent React duplicate key warnings
      const dedupe = (arr) =>
        Array.from(new Map(arr.map((p) => [p.id, p])).values());
      this.setState((prevState) => ({
        posts: isLoadMore
          ? dedupe([...prevState.posts, ...newPosts])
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
      {
        filterAccountIds: accountIds || [],
        filterPlatform: platform || "",
      },
      () => {
        this.fetchPosts(); // Refetch với filters
      },
    );
  };

  handleSearchSubmit = () => {
    this.fetchPosts();
  };

  clearFilters = () => {
    this.setState(
      {
        filterAccountIds: [],
        filterPlatform: "",
        searchQuery: "",
      },
      () => {
        this.fetchPosts();
      },
    );
  };

  // ─────────────────────────────────────────────
  // Tab Counts (local count sau khi fetch)
  // ─────────────────────────────────────────────

  getTabCounts = () => {
    return {}; // Không cần counts vì mỗi tab fetch riêng
  };

  // ─────────────────────────────────────────────
  // Selection & Bulk Operations
  // ─────────────────────────────────────────────

  handleSelectPost = (postId) => {
    this.setState((prev) => {
      const newSelected = new Set(prev.selectedPostIds);
      if (newSelected.has(postId)) {
        newSelected.delete(postId);
      } else {
        newSelected.add(postId);
      }
      return {
        selectedPostIds: newSelected,
        isSelectAll: false,
      };
    });
  };

  handleSelectAll = () => {
    const { posts } = this.state;
    this.setState((prev) => {
      if (prev.isSelectAll) {
        return { selectedPostIds: new Set(), isSelectAll: false };
      } else {
        return {
          selectedPostIds: new Set(posts.map((p) => p.id)),
          isSelectAll: true,
        };
      }
    });
  };

  handleBulkAction = async (action) => {
    const { selectedPostIds } = this.state;
    if (selectedPostIds.size === 0) {
      toast.error("Please select at least one post");
      return;
    }

    const postIds = Array.from(selectedPostIds);
    this.setState({ isBulkProcessing: true, bulkProgress: 10 });

    try {
      this.setState({ bulkProgress: 30 });

      switch (action) {
        case "delete": {
          for (const id of postIds) {
            postsQueueManager.addDeleteToQueue(id, "Bulk Op");
          }
          this.setState({ bulkProgress: 80 });
          await new Promise((r) => setTimeout(r, 300));
          toast.success(`${postIds.length} posts queued for deletion`);
          break;
        }

        case "retry": {
          this.setState({ bulkProgress: 50 });
          const retryResult = await postsService.bulkRetry(postIds);
          if (!retryResult.success) {
            throw new Error(retryResult.message || "Failed to retry posts");
          }
          this.setState({ bulkProgress: 90 });
          toast.success(`${postIds.length} posts queued for retry`);
          break;
        }

        default:
          break;
      }

      this.setState({ bulkProgress: 100 });
      await new Promise((r) => setTimeout(r, 500));
      this.setState({ selectedPostIds: new Set(), isSelectAll: false });
      this.fetchPosts();
    } catch (error) {
      toast.error(error.message || "Operation failed");
    } finally {
      setTimeout(
        () => this.setState({ isBulkProcessing: false, bulkProgress: 0 }),
        1000,
      );
    }
  };

  // ─────────────────────────────────────────────
  // Modal Handlers
  // ─────────────────────────────────────────────

  toggleCreatePostModal = (isOpen) => {
    this.setState({
      isCreatePostModalOpen: isOpen,
    });
  };

  handlePostCreated = () => {
    this.toggleCreatePostModal(false);
    this.fetchPosts(); // Refresh list
  };

  handleOpenDetail = (post) => {
    this.setState({ selectedPost: post, isDetailModalOpen: true });
  };

  handleCloseDetail = () => {
    this.setState({ selectedPost: null, isDetailModalOpen: false });
  };

  handleDelete = async (post) => {
    // Called after confirmation
    const postTitle = truncateText(post.content, 30) || "Post";
    postsQueueManager.addDeleteToQueue(post.id, postTitle);
    this.setState((prev) => ({
      posts: prev.posts.filter((p) => p.id !== post.id),
      selectedPost: null,
      isDetailModalOpen: false,
      confirmDeletePost: null,
    }));
    toast.success("Post deleted");
  };

  handleDeleteWithConfirm = (post) => {
    // Show confirm modal; when confirmed, calls handleDelete
    this.setState({
      confirmDeletePost: post,
      isDetailModalOpen: false,
      approvalReviewPost: null,
    });
  };

  handleDuplicateWithConfirm = (post) => {
    this.setState({ confirmDuplicatePost: post });
  };

  handleDuplicateConfirmed = async () => {
    const { confirmDuplicatePost } = this.state;
    if (!confirmDuplicatePost) return;
    this.setState({ isDuplicating: true });
    try {
      await postsService.duplicatePost(confirmDuplicatePost.id);
      toast.success("Post duplicated — find it in Drafts");
      this.setState({ confirmDuplicatePost: null });
      this.fetchPosts();
    } catch (err) {
      logError("Duplicate post failed", err);
      toast.error(err?.message || "Failed to duplicate post");
    } finally {
      this.setState({ isDuplicating: false });
    }
  };

  handleEditPost = (post) => {
    this.setState({
      editingPost: post,
      isDetailModalOpen: false,
      approvalReviewPost: null,
    });
  };

  // ─────────────────────────────────────────────
  // Schedule Group Handlers
  // ─────────────────────────────────────────────

  /**
   * Group posts by their groupId for display
   * Returns: { ungrouped: Post[], groups: { [groupId]: { posts: Post[], info: {...} } } }
   */
  groupPostsByGroupId = () => {
    const { posts } = this.state;
    const groups = {};
    const ungrouped = [];

    for (const post of posts) {
      if (post.groupId) {
        if (!groups[post.groupId]) {
          groups[post.groupId] = {
            posts: [],
            // Extract group info from first post
            platform: post.platform,
            content: post.content,
            firstScheduledTime: post.scheduledTime,
            status: "active", // Will be updated
          };
        }
        groups[post.groupId].posts.push(post);

        // Update earliest scheduled time
        if (
          post.scheduledTime &&
          (!groups[post.groupId].firstScheduledTime ||
            new Date(post.scheduledTime) <
              new Date(groups[post.groupId].firstScheduledTime))
        ) {
          groups[post.groupId].firstScheduledTime = post.scheduledTime;
        }
      } else {
        ungrouped.push(post);
      }
    }

    // Calculate group status from posts
    for (const groupId of Object.keys(groups)) {
      const groupPosts = groups[groupId].posts;
      const hasScheduled = groupPosts.some((p) => p.status === "scheduled");
      const hasFailed = groupPosts.some((p) => p.status === "failed");
      const hasPaused = groupPosts.some((p) => p.status === "paused");
      const allPublished = groupPosts.every((p) => p.status === "published");

      if (allPublished) groups[groupId].status = "completed";
      else if (hasPaused) groups[groupId].status = "paused";
      else if (hasFailed) groups[groupId].status = "partial";
      else if (hasScheduled) groups[groupId].status = "active";
    }

    return { ungrouped, groups };
  };

  toggleGroupExpand = (groupId) => {
    this.setState((prev) => {
      const newExpanded = new Set(prev.expandedGroups);
      if (newExpanded.has(groupId)) {
        newExpanded.delete(groupId);
      } else {
        newExpanded.add(groupId);
      }
      return { expandedGroups: newExpanded };
    });
  };

  handleOpenGroupEdit = (groupId) => {
    this.setState({
      selectedGroupId: groupId,
      isGroupEditModalOpen: true,
    });
  };

  handleCloseGroupEdit = () => {
    this.setState({
      selectedGroupId: null,
      isGroupEditModalOpen: false,
    });
  };

  handleGroupUpdated = () => {
    this.fetchPosts(); // Refresh posts
    this.handleCloseGroupEdit();
  };

  handlePauseResumeGroup = async (groupId, currentStatus) => {
    this.setState({ groupActionLoading: groupId });

    try {
      if (currentStatus === "paused") {
        const result = await scheduleGroupsService.resumeGroup(groupId);
        toast.success(`Group resumed (${result.postsResumed || 0} posts)`);
      } else {
        const result = await scheduleGroupsService.pauseGroup(groupId);
        toast.success(`Group paused (${result.postsPaused || 0} posts)`);
      }
      this.fetchPosts();
    } catch (err) {
      toast.error(err.message || "Failed to pause/resume group");
    } finally {
      this.setState({ groupActionLoading: null });
    }
  };

  handleDeleteGroup = async (groupId) => {
    if (
      !window.confirm(
        "Delete this group? All scheduled posts in this group will be deleted.",
      )
    ) {
      return;
    }

    this.setState({ groupActionLoading: groupId });

    try {
      await scheduleGroupsService.deleteGroup(groupId);
      toast.success("Group deleted");
      this.fetchPosts();
    } catch (err) {
      toast.error(err.message || "Failed to delete group");
    } finally {
      this.setState({ groupActionLoading: null });
    }
  };

  // ─────────────────────────────────────────────
  // Approval Actions (integrated from Approval page)
  // ─────────────────────────────────────────────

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

  handleReviewModalSubmit = async (data) => {
    await this.handleApprovalReviewSubmit(data);
  };

  handleOpenApprovalChat = (postId) => {
    const post = this.state.posts.find((p) => p.id === postId);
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

  handleApprovalReviewSubmit = async ({
    postIds,
    action,
    message,
    applyToGroup,
  }) => {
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
        this.fetchPosts();
      }
    } catch (error) {
      toast.error(error.message || "Action failed");
    }
  };

  handleApprovalReview = (postId, action) => {
    if (action === "approve") {
      this.handleApprovePost(postId);
    } else if (action === "reject") {
      this.handleRejectPost(postId);
    } else if (action === "request_revision") {
      this.handleRequestRevision(postId);
    }
  };

  // ─────────────────────────────────────────────
  // Per-post Schedule Actions
  // ─────────────────────────────────────────────

  openRescheduleModal = (post) => {
    const currentTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : new Date();
    const dateStr = currentTime.toISOString().split("T")[0];
    const timeStr = currentTime.toTimeString().slice(0, 5);
    this.setState({
      isRescheduleModalOpen: true,
      reschedulePost: post,
      rescheduleDate: dateStr,
      rescheduleTime: timeStr,
    });
  };

  closeRescheduleModal = () => {
    this.setState({
      isRescheduleModalOpen: false,
      reschedulePost: null,
      rescheduleDate: "",
      rescheduleTime: "",
    });
  };

  handleReschedulePost = async () => {
    const { reschedulePost, rescheduleDate, rescheduleTime } = this.state;
    if (!rescheduleDate || !rescheduleTime) {
      toast.error("Please select date and time");
      return;
    }
    const newScheduledTime = new Date(`${rescheduleDate}T${rescheduleTime}`);
    if (newScheduledTime <= new Date()) {
      toast.error("Schedule time must be in the future");
      return;
    }
    this.setState({ rescheduleLoading: true });
    try {
      const result = await postsService.updatePostSchedule(
        reschedulePost.id,
        newScheduledTime.toISOString(),
      );
      if (!result.success) {
        throw new Error(result.message || "Failed to reschedule post");
      }
      toast.success("Post rescheduled");
      this.closeRescheduleModal();
      this.fetchPosts();
    } catch (error) {
      toast.error(error.message || "Failed to reschedule");
    } finally {
      this.setState({ rescheduleLoading: false });
    }
  };

  handlePublishNow = async (post) => {
    if (!window.confirm("Publish this post now?")) return;
    this.setState({ publishNowLoading: post.id });
    try {
      const result = await postsService.publishNow(post.id);
      if (!result.success) {
        throw new Error(result.message || "Failed to publish post");
      }
      toast.success("Post is being published");
      this.fetchPosts();
    } catch (error) {
      toast.error(error.message || "Failed to publish");
    } finally {
      this.setState({ publishNowLoading: null });
    }
  };

  /**
   * Render posts with group headers
   * Groups are collapsible and show aggregate info
   */
  renderGroupedPosts = () => {
    const { ungrouped, groups } = this.groupPostsByGroupId();
    const { expandedGroups, groupActionLoading, activeTab } = this.state;
    const elements = [];

    // Status badge colors for groups
    const groupStatusColors = {
      active: "bg-green-100 text-green-700 border-green-200",
      paused: "bg-yellow-100 text-yellow-700 border-yellow-200",
      partial: "bg-orange-100 text-orange-700 border-orange-200",
      completed: "bg-slate-100 text-slate-500 border-slate-200",
    };

    // Render groups first (only in queued tab where groups matter)
    if (activeTab === "queued") {
      for (const [groupId, groupInfo] of Object.entries(groups)) {
        const isExpanded = expandedGroups.has(groupId);
        const isLoading = groupActionLoading === groupId;
        const postCount = groupInfo.posts.length;

        elements.push(
          <div
            key={`group_${groupId}`}
            className="bg-slate-50 border-b border-slate-100"
          >
            {/* Group Header */}
            <div
              className="flex items-center gap-4 px-6 py-4 hover:bg-slate-100/50 cursor-pointer transition-colors"
              onClick={() => this.toggleGroupExpand(groupId)}
            >
              <div className="flex items-center gap-3">
                {isExpanded ? (
                  <HiChevronDown className="w-5 h-5 text-slate-400" />
                ) : (
                  <HiChevronRight className="w-5 h-5 text-slate-400" />
                )}
                <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm">
                  <HiUserGroup className="w-5 h-5" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <span className="text-base font-semibold text-slate-900">
                    Batch Schedule
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${groupStatusColors[groupInfo.status] || groupStatusColors.active}`}
                  >
                    {groupInfo.status}
                  </span>
                  {this.getPlatformIcon(groupInfo.platform)}
                </div>
                <p className="text-sm text-slate-500 mt-0.5">
                  {postCount} posts • {truncateText(groupInfo.content, 80)}
                </p>
              </div>

              {/* Schedule Times */}
              <div className="text-right mr-4">
                <div className="text-xs font-medium text-slate-700">
                  {groupInfo.firstScheduledTime &&
                    format(
                      new Date(groupInfo.firstScheduledTime),
                      "MMM d, h:mm a",
                    )}
                </div>
                <div className="text-xs text-slate-400">
                  First of {postCount} schedules
                </div>
              </div>

              {/* Group Actions */}
              <div
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                {groupInfo.status !== "completed" && (
                  <button
                    onClick={() =>
                      this.handlePauseResumeGroup(groupId, groupInfo.status)
                    }
                    disabled={isLoading}
                    className={`p-2 rounded-md transition-colors ${
                      groupInfo.status === "paused"
                        ? "text-green-600 hover:bg-green-50"
                        : "text-yellow-600 hover:bg-yellow-50"
                    }`}
                    title={
                      groupInfo.status === "paused"
                        ? "Resume Group"
                        : "Pause Group"
                    }
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : groupInfo.status === "paused" ? (
                      <HiPlay className="w-4 h-4" />
                    ) : (
                      <HiPause className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  onClick={() => this.handleOpenGroupEdit(groupId)}
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                  title="Edit Group"
                >
                  <HiPencilSquare className="w-4 h-4" />
                </button>
                <button
                  onClick={() => this.handleDeleteGroup(groupId)}
                  disabled={isLoading}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  title="Delete Group"
                >
                  <HiTrash className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Expanded Posts */}
            {isExpanded && (
              <div className="bg-slate-50/50 border-l-4 border-l-blue-300">
                {groupInfo.posts.map((post) => this.renderPostRow(post, true))}
              </div>
            )}
          </div>,
        );
      }
    } else {
      // For non-queued tabs, render grouped posts as normal (no grouping UI)
      for (const groupInfo of Object.values(groups)) {
        for (const post of groupInfo.posts) {
          elements.push(this.renderPostRow(post));
        }
      }
    }

    // Render ungrouped posts
    for (const post of ungrouped) {
      elements.push(this.renderPostRow(post));
    }

    return elements;
  };

  getAccountInfo = (post) => {
    return resolvePostAccount(post, this.state.accounts);
  };

  getPlatformIcon = (platform) => {
    return (
      <PlatformBadge
        platform={platform}
        className="w-4 h-4"
        showBackground={false}
      />
    );
  };

  getApprovalBadge = (approvalStatus) => {
    const config =
      APPROVAL_STATUS[approvalStatus?.toUpperCase()] || APPROVAL_STATUS.DRAFT;
    const IconComponent = config.Icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${config.color}`}
      >
        <IconComponent className={`w-3.5 h-3.5 ${config.iconColor}`} />
        {config.label}
      </span>
    );
  };

  getPublishStatusBadge = (status) => {
    // Normalize status - handle null/undefined và các alias
    const statusLower = (status || "").toLowerCase().trim();

    // Status mapping - bao gồm các alias từ API
    const configs = {
      // Scheduled posts
      scheduled: {
        label: "Scheduled",
        color: "bg-blue-100 text-blue-700 border border-blue-200",
        Icon: HiClock,
        iconColor: "text-blue-500",
      },
      pending: {
        label: "Pending",
        color: "bg-blue-100 text-blue-700 border border-blue-200",
        Icon: HiClock,
        iconColor: "text-blue-500",
      },
      queued: {
        label: "Queued",
        color: "bg-blue-100 text-blue-700 border border-blue-200",
        Icon: HiClock,
        iconColor: "text-blue-500",
      },

      // Publishing in progress
      publishing: {
        label: "Publishing...",
        color: "bg-yellow-100 text-yellow-700 border border-yellow-200",
        Icon: HiArrowPath,
        iconColor: "text-yellow-500 animate-spin",
      },
      processing: {
        label: "Processing...",
        color: "bg-yellow-100 text-yellow-700 border border-yellow-200",
        Icon: HiArrowPath,
        iconColor: "text-yellow-500 animate-spin",
      },

      // Published successfully
      published: {
        label: "Published",
        color: "bg-green-100 text-green-700 border border-green-200",
        Icon: HiCheckCircle,
        iconColor: "text-green-500",
      },
      delivered: {
        label: "Delivered",
        color: "bg-green-100 text-green-700 border border-green-200",
        Icon: HiCheckCircle,
        iconColor: "text-green-500",
      },
      success: {
        label: "Published",
        color: "bg-green-100 text-green-700 border border-green-200",
        Icon: HiCheckCircle,
        iconColor: "text-green-500",
      },

      // Failed
      failed: {
        label: "Failed",
        color: "bg-red-100 text-red-700 border border-red-200",
        Icon: HiXCircle,
        iconColor: "text-red-500",
      },
      error: {
        label: "Error",
        color: "bg-red-100 text-red-700 border border-red-200",
        Icon: HiXCircle,
        iconColor: "text-red-500",
      },

      // Paused/Hold
      paused: {
        label: "Paused",
        color: "bg-amber-100 text-amber-600 border border-amber-200",
        Icon: HiClock,
        iconColor: "text-amber-500",
      },
      hold: {
        label: "On Hold",
        color: "bg-amber-100 text-amber-600 border border-amber-200",
        Icon: HiClock,
        iconColor: "text-amber-500",
      },

      // Draft
      draft: {
        label: "Draft",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        Icon: HiDocumentDuplicate,
        iconColor: "text-slate-400",
      },
      unscheduled: {
        label: "Unscheduled",
        color: "bg-slate-100 text-slate-600 border border-slate-200",
        Icon: HiInboxStack,
        iconColor: "text-slate-400",
      },
    };

    // Nếu status rỗng hoặc không có, không render badge
    if (!statusLower) {
      return null;
    }

    const config = configs[statusLower];

    // Nếu không tìm thấy config, log warning và trả về unknown
    if (!config) {
      logInfo("[PostManagement] Unknown post status", status);
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
          <HiDocumentDuplicate className="w-3.5 h-3.5 text-slate-400" />
          {status}
        </span>
      );
    }

    const IconComponent = config.Icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border ${config.color}`}
      >
        <IconComponent className={`w-3.5 h-3.5 ${config.iconColor}`} />
        {config.label}
      </span>
    );
  };

  renderPostRow = (post) => {
    const { selectedPostIds, activeTab } = this.state;
    const account = this.getAccountInfo(post);
    const scheduledTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : null;
    const publishedTime = post.publishedAt ? new Date(post.publishedAt) : null;
    const isSelected = selectedPostIds.has(post.id);
    const engagement = post.engagement || {};

    // Determine media type for icon
    const mediaType = inferMediaType(post.media || [], post);

    // 2. Action Buttons
    const renderActionButtons = () => {
      const baseClasses =
        "p-2 rounded-lg transition-all duration-200 border border-transparent hover:border-slate-200 hover:shadow-sm";
      const isScheduled = post.status?.toLowerCase() === "scheduled";
      const isPaused = post.status?.toLowerCase() === "paused";
      const isPublishLoading = this.state.publishNowLoading === post.id;

      // Common Actions
      const EditBtn = (
        <button
          onClick={(e) => {
            e.stopPropagation();
            this.handleEditPost(post);
          }}
          className={`${baseClasses} text-slate-400 hover:text-slate-900 hover:bg-slate-50`}
          title="Edit"
        >
          <HiPencilSquare className="w-4 h-4" />
        </button>
      );
      const DeleteBtn = (
        <button
          onClick={(e) => {
            e.stopPropagation();
            this.handleDeleteWithConfirm(post);
          }}
          className={`${baseClasses} text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100`}
          title="Delete"
        >
          <HiTrash className="w-4 h-4" />
        </button>
      );
      const DuplicateBtn = (
        <button
          onClick={(e) => {
            e.stopPropagation();
            this.handleDuplicateWithConfirm(post);
          }}
          className={`${baseClasses} text-slate-400 hover:text-purple-600 hover:bg-purple-50`}
          title="Duplicate"
        >
          <HiDocumentDuplicate className="w-3.5 h-3.5" />
        </button>
      );
      const DetailsBtn = (
        <button
          onClick={(e) => {
            e.stopPropagation();
            this.handleOpenDetail(post);
          }}
          className={`${baseClasses} text-slate-400 hover:text-slate-900 hover:bg-slate-50`}
          title="View details"
        >
          <HiEye className="w-4 h-4" />
        </button>
      );

      if (activeTab === "error") {
        return (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                this.handleSingleRetry(post);
              }}
              className={`${baseClasses} text-slate-400 hover:text-green-600 hover:bg-green-50`}
              title="Retry"
            >
              <HiArrowPath className="w-3.5 h-3.5" />
            </button>
            {EditBtn}
            {DeleteBtn}
          </>
        );
      }

      if (activeTab === "pending_review") {
        return (
          <>
            <button
              onClick={() => this.handleApprovePost(post.id)}
              className="flex items-center justify-center w-8 h-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              title="Approve"
            >
              <HiCheckCircle className="w-5 h-5" />
            </button>
            <button
              onClick={() => this.handleRejectPost(post.id)}
              className="flex items-center justify-center w-8 h-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              title="Reject"
            >
              <HiXCircle className="w-5 h-5" />
            </button>
            <button
              onClick={() => this.handleRequestRevision(post.id)}
              className="flex items-center justify-center w-8 h-8 text-slate-400 hover:bg-amber-50 hover:text-amber-600 border border-slate-200 hover:border-amber-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              title="Request Revision"
            >
              <HiArrowPath className="w-[18px] h-[18px]" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                this.handleOpenDetail(post);
              }}
              className="flex items-center justify-center w-8 h-8 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)] ml-1"
              title="Review Details"
            >
              <HiEye className="w-5 h-5" />
            </button>
          </>
        );
      }

      // Queued/Scheduled tab - show schedule actions
      if (activeTab === "queued" && (isScheduled || isPaused)) {
        return (
          <>
            <button
              onClick={() => this.openRescheduleModal(post)}
              className={`${baseClasses} text-blue-500 hover:text-blue-600 hover:bg-blue-50`}
              title="Reschedule"
            >
              <HiCalendarDays className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => this.handlePublishNow(post)}
              disabled={isPublishLoading}
              className={`${baseClasses} text-green-500 hover:text-green-600 hover:bg-green-50 disabled:opacity-50`}
              title="Publish Now"
            >
              {isPublishLoading ? (
                <HiArrowPath className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <HiPlay className="w-3.5 h-3.5" />
              )}
            </button>
            {DetailsBtn}
            <div className="w-px h-3 bg-slate-200 mx-1" />
            {DeleteBtn}
          </>
        );
      }

      // Default Actions (delivered, drafts, etc.)
      return (
        <>
          {DetailsBtn}
          {EditBtn}
          {DuplicateBtn}
          <div className="w-px h-3 bg-slate-200 mx-1" />
          {DeleteBtn}
        </>
      );
    };

    const rowClasses = `group flex items-start p-5 gap-5 bg-white border border-slate-100 rounded-xl mb-4 transition-all hover:border-slate-300 hover:shadow-md ${isSelected ? "ring-2 ring-slate-900 border-transparent shadow-md" : "shadow-sm"}`;

    return (
      <div
        key={post.id}
        className={rowClasses}
        onClick={() => !isSelected && this.handleOpenDetail(post)}
      >
        {/* 1. Selection & Checkbox */}
        <div
          className="flex-shrink-0 self-center"
          onClick={(e) => {
            e.stopPropagation();
            this.handleSelectPost(post.id);
          }}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => {}} // Handled by parent div click
            className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/10 cursor-pointer"
          />
        </div>

        {/* 2. Media Preview */}
        <div className="relative w-24 h-24 shrink-0 bg-slate-50 rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center">
          {post.media?.[0] ||
          post.thumbnail ||
          post.picture ||
          post.full_picture ? (
            <>
              <img
                src={
                  post.media?.[0]?.thumbnailUrl ||
                  post.media?.[0]?.url ||
                  post.thumbnail ||
                  post.full_picture ||
                  post.picture
                }
                alt=""
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {/* Media Type Icon Overlay */}
              <div className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-sm text-white p-1 rounded-md shadow-sm">
                <MediaTypeIcon type={mediaType} size={10} />
              </div>
            </>
          ) : (
            <HiDocumentText className="w-7 h-7 text-slate-200" />
          )}
        </div>

        {/* 3. Content Area */}
        <div className="flex-1 min-w-0 flex flex-col justify-center xl:pr-4">
          {/* Header: Account & Date & Status */}
          <div className="flex justify-between items-start mb-[6px]">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 transition-colors">
                <AccountAvatar
                  account={account}
                  size="xs"
                  className="w-5 h-5 rounded-full border border-slate-100 shadow-sm"
                />
                <span className="text-xs font-medium text-slate-700 truncate max-w-[120px]">
                  {account.name || "Anonymous Account"}
                </span>
              </div>
              <span className="text-slate-300 text-[10px] hidden sm:inline">
                •
              </span>
              <span className="hidden sm:flex items-center gap-1 text-[11px] font-medium text-slate-500">
                {activeTab === "queued" && scheduledTime ? (
                  <>
                    <HiCalendarDays className="w-3.5 h-3.5" />
                    {format(scheduledTime, "MMM d, HH:mm")}
                  </>
                ) : publishedTime ? (
                  <>
                    <HiClock className="w-3.5 h-3.5" />
                    {format(publishedTime, "MMM d, HH:mm")}
                  </>
                ) : (
                  <>
                    <HiClock className="w-3.5 h-3.5" />
                    {format(new Date(post.updatedAt), "MMM d, HH:mm")}
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Middle: Content Message */}
          <p className="text-sm text-slate-800 line-clamp-1 font-medium mb-1 pr-4">
            {post.content || post.message ? (
              truncateText(post.content || post.message, 120)
            ) : (
              <span className="text-slate-400 italic font-normal">
                No text content
              </span>
            )}
          </p>

          {/* Bottom: Stats & Quick Info (Mobile mostly or when Delivered) */}
          <div className="flex items-center flex-wrap gap-2 mt-1 sm:hidden">
            {((activeTab === "queued" && scheduledTime) ||
              publishedTime ||
              post.updatedAt) && (
              <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                <HiCalendarDays className="w-3 h-3" />
                {format(
                  scheduledTime || publishedTime || new Date(post.updatedAt),
                  "MMM d, HH:mm",
                )}
              </span>
            )}
            {activeTab === "delivered" && this.state.includeStats && (
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "views", icon: HiEye, val: engagement.views || 0 },
                  { id: "likes", icon: HiHeart, val: engagement.likes || 0 },
                  {
                    id: "comments",
                    icon: HiChatBubbleLeft,
                    val: engagement.comments || 0,
                  },
                  { id: "shares", icon: HiShare, val: engagement.shares || 0 },
                ]
                  .filter((s) => s.val > 0)
                  .map((stat) => (
                    <div
                      key={stat.id}
                      className="flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100"
                    >
                      <stat.icon className="w-3 h-3 text-slate-400" />
                      {formatNumber(stat.val)}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Target Platforms Column (Desktop) — hidden for drafts */}
        {activeTab !== "unscheduled" && (
          <div className="hidden sm:flex flex-col w-32 xl:w-40 flex-shrink-0 px-2 h-10 justify-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Platforms
            </span>
            <div className="flex items-center gap-1.5">
              <PlatformBadge
                platform={post.platform || account.provider}
                className="w-5 h-5 shadow-sm"
                showBackground={false}
              />
              <span className="text-xs text-slate-600 font-medium capitalize truncate">
                {post.platform || account.provider || "Multi"}
              </span>
            </div>
          </div>
        )}

        {/* Status Column */}
        <div className="hidden sm:flex flex-col items-end w-24 lg:w-32 flex-shrink-0 px-2 justify-center gap-1.5 self-center">
          {this.getPublishStatusBadge(post.status)}
          {activeTab === "delivered" &&
            this.state.includeStats &&
            engagement.likes > 0 && (
              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600">
                <HiHeart className="w-3.5 h-3.5 text-slate-400" />
                {formatNumber(engagement.likes)}{" "}
                <span className="hidden lg:inline">Likes</span>
              </div>
            )}
        </div>

        {/* 4. Action Buttons (Always Visible on hover or touch) */}
        <div className="flex flex-row items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto xl:w-[220px] flex-shrink-0 pt-3 sm:pt-0 border-t border-slate-100 sm:border-t-0 mt-3 sm:mt-0 self-center">
          {/* Hover Actions Desktop */}
          <div
            className="hidden sm:flex items-center gap-1.5 transition-all duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {renderActionButtons()}
          </div>
          {/* Mobile Only: Simple row of actions */}
          <div
            className="flex sm:hidden items-center justify-between w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-shrink-0 scale-90 origin-left">
              {this.getPublishStatusBadge(post.status)}
            </div>
            <div className="flex items-center gap-1">
              {renderActionButtons()}
            </div>
          </div>
        </div>
      </div>
    );
  };

  handleBulkDelete = async () => {
    const { selectedPostIds } = this.state;
    if (selectedPostIds.size === 0) return;

    if (
      window.confirm(
        `Are you sure you want to delete ${selectedPostIds.size} posts?`,
      )
    ) {
      try {
        this.setState({ isLoading: true });
        const results = await Promise.allSettled(
          [...selectedPostIds].map((id) => postsService.deletePost(id)),
        );
        const succeeded = results.filter(
          (r) => r.status === "fulfilled",
        ).length;
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed === 0) {
          toast.success(`${succeeded} posts deleted successfully`);
        } else {
          toast.error(`${succeeded} deleted, ${failed} failed`);
        }
        this.setState({ selectedPostIds: new Set() });
        this.fetchPosts();
      } catch (error) {
        logError("Bulk delete error", error);
        toast.error("Failed to delete posts");
      } finally {
        this.setState({ isLoading: false });
      }
    }
  };

  handleSingleRetry = async (post) => {
    try {
      const result = await postsService.bulkRetry([post.id]);
      if (result?.success) {
        toast.success("Post queued for retry");
        this.fetchPosts();
      } else {
        throw new Error(result?.message || "Retry failed");
      }
    } catch (error) {
      logError("Single retry error", error);
      toast.error(error.message || "Failed to retry post");
    }
  };

  renderBulkActionButtons = () => {
    const { activeTab, selectedPostIds, approvalSubFilter } = this.state;

    if (
      activeTab === "pending_review" &&
      approvalSubFilter === "pending_approval"
    ) {
      return (
        <>
          <button
            onClick={() =>
              this.setState({
                approvalReviewModal: {
                  action: "approve",
                  postIds: [...selectedPostIds],
                },
              })
            }
            className="text-xs px-3 py-1 bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors font-medium"
          >
            Approve
          </button>
          <button
            onClick={() =>
              this.setState({
                approvalReviewModal: {
                  action: "request_revision",
                  postIds: [...selectedPostIds],
                },
              })
            }
            className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors font-medium"
          >
            Request Revision
          </button>
          <button
            onClick={() =>
              this.setState({
                approvalReviewModal: {
                  action: "reject",
                  postIds: [...selectedPostIds],
                },
              })
            }
            className="text-xs px-3 py-1 bg-rose-600 hover:bg-rose-700 rounded-md transition-colors font-medium"
          >
            Reject
          </button>
        </>
      );
    }

    return (
      <button
        onClick={this.handleBulkDelete}
        className="text-xs px-3 py-1 bg-red-600 hover:bg-red-700 rounded-md transition-colors flex items-center gap-1 font-medium"
      >
        <HiTrash className="w-3 h-3" />
        <span>Delete</span>
      </button>
    );
  };

  render() {
    const {
      isLoading,
      isRefreshing,
      error,
      activeTab,
      accounts,
      posts,
      selectedPostIds,
      includeStats,
      showSettingsDropdown,
      isCreatePostModalOpen,
      filterAccountIds,
      filterPlatform,
      searchQuery,
      viewMode,
    } = this.state;

    const hasSelection = selectedPostIds.size > 0;
    const hasActiveFilters =
      filterAccountIds.length > 0 || filterPlatform || searchQuery;

    return (
      <APIErrorBoundary
        onError={(error, errorInfo, errorType) => {
          logError("PostManagement API Error", error);
          // Could send to error tracking service
        }}
        maxRetries={2}
      >
        <Section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-1">
                Posts
              </h1>
              <p className="text-slate-500 text-sm">
                Manage, schedule and review all your social media content.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              {/* Date Range Picker */}
              <DateRangePicker
                startDate={this.state.startDate}
                endDate={this.state.endDate}
                onChange={this.handleDateRangeChange}
                className="shadow-sm border-gray-200"
              />

              {/* View Mode Toggle */}
              <div className="bg-white p-0.5 rounded-md border border-gray-200 shadow-sm flex items-center h-9">
                <button
                  onClick={() => this.setState({ viewMode: "list" })}
                  className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "list" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
                >
                  <HiListBullet size={18} />
                </button>
                <div className="w-px h-4 bg-gray-200 mx-0.5"></div>
                {activeTab === "queued" ? (
                  <button
                    onClick={() => this.setState({ viewMode: "calendar" })}
                    className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "calendar" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
                  >
                    <HiCalendar size={18} />
                  </button>
                ) : (
                  <button
                    onClick={() => this.setState({ viewMode: "grid" })}
                    className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "grid" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
                  >
                    <MdAutoAwesomeMotion size={18} />
                  </button>
                )}
              </div>

              {/* Settings (Only for Delivered) */}
              {activeTab === "delivered" && (
                <div className="relative" ref={this.settingsRef}>
                  <button
                    onClick={() =>
                      this.setState({
                        showSettingsDropdown: !showSettingsDropdown,
                      })
                    }
                    className={`h-9 w-9 flex items-center justify-center rounded-md border transition-colors shadow-sm ${showSettingsDropdown ? "bg-slate-900 text-white" : "bg-white text-slate-500 border-gray-200 hover:text-slate-900"}`}
                    title="Settings"
                  >
                    <HiCog6Tooth className="w-5 h-5" />
                  </button>

                  {showSettingsDropdown && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 p-0 z-50 animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                      <div className="bg-slate-50 border-b border-gray-100 px-4 py-3 text-left">
                        <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                          Display Settings
                        </h4>
                      </div>

                      <div className="p-4">
                        <label className="flex items-center justify-between cursor-pointer group">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg group-hover:border-slate-300 transition-colors">
                              <HiChartBar className="w-4 h-4 text-slate-400 group-hover:text-black transition-colors" />
                            </div>
                            <div className="flex flex-col text-left">
                              <span className="text-sm font-semibold text-slate-900">
                                Analytics Data
                              </span>
                              <span className="text-xs text-slate-500 text-left">
                                Include impression stats
                              </span>
                            </div>
                          </div>

                          <div className="relative">
                            <input
                              type="checkbox"
                              checked={includeStats}
                              onChange={this.toggleIncludeStats}
                              className="sr-only peer"
                            />
                            <div className="w-10 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
                          </div>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Button
                variant="secondary"
                size="md"
                onClick={() => this.fetchPosts()}
                className="rounded-md border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm"
              >
                <HiArrowPath className="w-4 h-4 mr-1.5" />
                <span className="font-medium">Refresh</span>
              </Button>

              <CreatePostButton
                onCreatePost={() => this.toggleCreatePostModal(true)}
                onCreateStory={() =>
                  this.setState({
                    isCreatePostModalOpen: true,
                    createStoryMode: true,
                  })
                }
                onCreateReel={() => this.toggleCreatePostModal(true)}
                className="rounded-md shadow-sm bg-slate-900 hover:bg-slate-800 text-white"
              />
            </div>
          </div>

          {/* Filters (Pill Style from Posts.jsx) */}
          <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-hide">
            {PUBLISH_STATUS_TABS.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? "primary" : "secondary"}
                size="sm"
                onClick={() =>
                  this.setState({
                    activeTab: tab.id,
                    selectedPostIds: new Set(),
                  })
                }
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

          {/* Secondary Filters Bar */}
          <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center mb-6">
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <SearchInput
                value={searchQuery}
                onChange={(value) => this.setState({ searchQuery: value })}
                onSubmit={this.handleSearchSubmit}
                placeholder="Search posts..."
                className="w-full sm:w-64"
                inputClassName="rounded-full border-gray-200 focus:ring-slate-900 focus:border-slate-900"
              />

              <PostsFilter
                accounts={accounts}
                selectedAccountIds={filterAccountIds}
                selectedPlatform={filterPlatform}
                onApply={this.handleFilterApply}
                triggerClassName="rounded-full border-gray-200"
              />

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={this.clearFilters}
                  className="text-slate-400 hover:text-rose-500 font-bold px-3"
                >
                  <HiXMark className="w-4 h-4 mr-1" />
                  Clear Filters
                </Button>
              )}
            </div>

            {/* Bulk Actions Indicator */}
            {hasSelection && (
              <div className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-full shadow-lg animate-in slide-in-from-right-4 duration-300">
                <span className="text-xs font-semibold">
                  {selectedPostIds.size} selected
                </span>
                <div className="h-4 w-px bg-slate-700" />
                <div className="flex items-center gap-1">
                  {this.renderBulkActionButtons()}
                </div>
                <button
                  onClick={() => this.setState({ selectedPostIds: new Set() })}
                  className="p-1 hover:bg-slate-800 rounded-full transition-colors"
                >
                  <HiXMark className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Content Area */}
          <div className="space-y-4">
            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <HiXCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-red-800 mb-1">
                    Error Loading Posts
                  </h4>
                  <p className="text-sm text-red-700">{error}</p>
                </div>
                <button
                  onClick={() => this.setState({ error: null })}
                  className="text-red-600 hover:text-red-800 p-1"
                  title="Dismiss"
                >
                  <HiXCircle className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Active Filters Summary (Optional but good UX) */}
            {(this.state.startDate || this.state.endDate) && (
              <div className="flex items-center gap-2 text-sm text-slate-500 px-1">
                <span>Filtering by date:</span>
                <span className="font-medium text-slate-700">
                  {this.state.startDate
                    ? format(this.state.startDate, "MMM d, yyyy")
                    : "Start"}
                  {" - "}
                  {this.state.endDate
                    ? format(this.state.endDate, "MMM d, yyyy")
                    : "End"}
                </span>
                <button
                  onClick={() =>
                    this.handleDateRangeChange({
                      startDate: null,
                      endDate: null,
                    })
                  }
                  className="text-blue-600 hover:underline ml-2 text-xs"
                >
                  Clear
                </button>
              </div>
            )}

            {activeTab === "queued" && viewMode === "calendar" ? (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-[600px] flex flex-col">
                <CalendarGrid
                  user={this.props.user}
                  filterAccountIds={filterAccountIds}
                  filterPlatform={filterPlatform}
                  searchQuery={searchQuery}
                  onEditPost={this.handleOpenDetail}
                  className="flex-1"
                />
              </div>
            ) : activeTab === "pending_review" ? (
              /* ═══════════════ APPROVAL VIEW ═══════════════ */
              <div className="flex gap-0 relative">
                {/* Left: Cards + Filter */}
                <div
                  className={`flex-1 transition-all duration-300 ${this.state.approvalChatPostId ? "mr-[420px]" : ""}`}
                >
                  {/* Approval Sub-Filter Bar */}
                  <div className="mb-4">
                    <ApprovalFilterBar
                      activeFilter={this.state.approvalSubFilter}
                      onFilterChange={(f) =>
                        this.setState({
                          approvalSubFilter: f,
                          selectedPostIds: new Set(),
                        })
                      }
                      counts={this.state.approvalCounts || {}}
                    />
                  </div>

                  {/* Post Cards Grid */}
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
                          {this.state.approvalSubFilter === "pending_approval"
                            ? "No posts pending approval"
                            : this.state.approvalSubFilter === "approved"
                              ? "No approved posts"
                              : this.state.approvalSubFilter ===
                                  "revision_requested"
                                ? "No posts needing revision"
                                : "No rejected posts"}
                        </h3>
                        <p className="text-slate-500 max-w-sm">
                          {this.state.approvalSubFilter === "pending_approval"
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
                          const needsRevision =
                            post.approvalStatus === "PENDING_CORRECTION";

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
                                  approvalStatus: (() => {
                                    const STATUS_MAP = {
                                      pending: "pending_approval",
                                      pending_approval: "pending_approval",
                                      pending_correction: "revision_requested",
                                      approved: "approved",
                                      rejected: "rejected",
                                      none: "none",
                                      draft: "none",
                                    };
                                    const raw = (
                                      post.approvalStatus || "PENDING"
                                    ).toLowerCase();
                                    return (
                                      STATUS_MAP[raw] || "pending_approval"
                                    );
                                  })(),
                                }}
                                accounts={postAccounts}
                                creator={
                                  this.props.user
                                    ? {
                                        displayName:
                                          this.props.user.displayName ||
                                          this.props.user.email,
                                        photoURL: this.props.user.photoURL,
                                        name:
                                          this.props.user.displayName ||
                                          this.props.user.email,
                                        avatar: this.props.user.photoURL,
                                      }
                                    : null
                                }
                                isSelected={selectedPostIds.has(post.id)}
                                onSelect={(id) => this.handleSelectPost(id)}
                                onReview={(id, action) =>
                                  this.handleApprovalReview(id, action)
                                }
                                onOpenChat={(id) =>
                                  this.handleOpenApprovalChat(id)
                                }
                                onViewPost={(p) =>
                                  this.handleOpenApprovalReview(p)
                                }
                                commentCount={post.commentCount || 0}
                                latestComment={post.latestComment}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Infinite Scroll Loader */}
                    <div ref={this.setLoaderRef} className="py-4">
                      {this.state.isLoadingMore && (
                        <PostListSkeleton count={2} />
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Chat Panel (slides in) */}
                {this.state.approvalChatPostId && (
                  <div className="fixed right-0 top-0 bottom-0 w-[420px] z-40 animate-in slide-in-from-right duration-300">
                    <ApprovalChatPanel
                      postId={this.state.approvalChatPostId}
                      postContent={this.state.approvalChatPostContent}
                      currentUserId={this.props.user?.uid}
                      onClose={this.handleCloseApprovalChat}
                    />
                  </div>
                )}

                {/* Review Modal */}
                {this.state.approvalReviewModal && (
                  <ReviewModal
                    action={this.state.approvalReviewModal.action}
                    postIds={this.state.approvalReviewModal.postIds}
                    onSubmit={this.handleReviewModalSubmit}
                    onClose={() => this.setState({ approvalReviewModal: null })}
                  />
                )}

                {/* Dedicated Approval Review Panel (full-page overlay) */}
                {this.state.approvalReviewPost && (
                  <ApprovalReviewPanel
                    post={this.state.approvalReviewPost}
                    accounts={(this.state.approvalReviewPost.accountIds || [])
                      .map((id) => accounts.find((a) => a.id === id))
                      .filter(Boolean)}
                    currentUserId={this.props.user?.uid}
                    onClose={this.handleCloseApprovalReview}
                    onReviewSubmit={this.handleApprovalReviewSubmit}
                    onEdit={this.handleEditPost}
                    onDelete={this.handleDeleteWithConfirm}
                  />
                )}
              </div>
            ) : (
              <>
                {/* List Content */}
                <div className="min-h-[400px]">
                  {isLoading && !isRefreshing ? (
                    <div className="space-y-4">
                      <PostListSkeleton count={5} />
                    </div>
                  ) : error ? (
                    <div className="py-12">
                      <Alert type="error" message={error} />
                    </div>
                  ) : posts.length === 0 ? (
                    <div className="bg-white border border-gray-200 border-dashed rounded-xl p-16 flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                        <HiInboxStack className="text-slate-400 w-8 h-8" />
                      </div>
                      <h3 className="text-slate-900 font-bold text-xl mb-2">
                        No posts found
                      </h3>
                      <p className="text-slate-500 max-w-sm mb-8">
                        No posts match your filtered criteria. Try adjusting
                        your filters or date range.
                      </p>
                      <Button
                        onClick={() => this.toggleCreatePostModal(true)}
                        variant="primary"
                        className="rounded-full px-8 py-2.5 font-bold"
                      >
                        Create Your First Post
                      </Button>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {this.renderGroupedPosts()}

                      {/* Infinite Scroll Loader */}
                      <div ref={this.setLoaderRef} className="py-8 w-full">
                        {this.state.isLoadingMore && (
                          <div className="w-full">
                            <PostListSkeleton count={1} />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Composer Modal (create new) */}
            {isCreatePostModalOpen && !this.state.editingPost && (
              <Composer
                isOpen={isCreatePostModalOpen}
                onClose={() => {
                  this.toggleCreatePostModal(false);
                  this.setState({ createStoryMode: false });
                }}
                socialAccounts={accounts}
                onPostCreated={this.handlePostCreated}
                initialIsStory={this.state.createStoryMode || false}
              />
            )}

            {/* Composer Modal (edit existing post) */}
            {this.state.editingPost && (
              <Composer
                isOpen={!!this.state.editingPost}
                onClose={() => this.setState({ editingPost: null })}
                socialAccounts={accounts}
                initialPost={this.state.editingPost}
                onPostCreated={() => {
                  this.setState({ editingPost: null });
                  this.fetchPosts();
                }}
              />
            )}

            {/* Post Detail Modal */}
            <PostDetailModal
              isOpen={this.state.isDetailModalOpen}
              post={this.state.selectedPost}
              onClose={this.handleCloseDetail}
              onDelete={this.handleDeleteWithConfirm}
              onRefresh={this.fetchPosts}
            />

            {/* Confirm Delete Modal */}
            <ConfirmModal
              isOpen={!!this.state.confirmDeletePost}
              onClose={() => this.setState({ confirmDeletePost: null })}
              onConfirm={() => this.handleDelete(this.state.confirmDeletePost)}
              title="Delete Post"
              message={`Are you sure you want to delete this post${this.state.confirmDeletePost?.content ? ` "${truncateText(this.state.confirmDeletePost.content, 60)}"` : ""}? This action cannot be undone.`}
              confirmText="Delete"
              cancelText="Cancel"
              type="danger"
            />

            {/* Confirm Duplicate Modal */}
            <ConfirmModal
              isOpen={!!this.state.confirmDuplicatePost}
              onClose={() => this.setState({ confirmDuplicatePost: null })}
              onConfirm={this.handleDuplicateConfirmed}
              title="Duplicate Post"
              message={`Duplicate this post${this.state.confirmDuplicatePost?.content ? ` "${truncateText(this.state.confirmDuplicatePost.content, 60)}"` : ""}? A copy will be saved to Drafts.`}
              confirmText={
                this.state.isDuplicating ? "Duplicating…" : "Duplicate"
              }
              cancelText="Cancel"
              type="info"
            />

            {/* Group Edit Modal */}
            <GroupEditModal
              isOpen={this.state.isGroupEditModalOpen}
              groupId={this.state.selectedGroupId}
              onClose={this.handleCloseGroupEdit}
              onUpdated={this.handleGroupUpdated}
              socialAccounts={accounts}
            />

            {/* Reschedule Modal */}
            {this.state.isRescheduleModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                  onClick={this.closeRescheduleModal}
                />
                <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                        <HiCalendarDays className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          Reschedule Post
                        </h3>
                        <p className="text-xs text-slate-500">
                          Pick a new date and time for this post.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={this.closeRescheduleModal}
                      className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50 transition-colors"
                    >
                      <HiXMark className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-8">
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-semibold text-slate-600 ml-1">
                            Date
                          </label>
                          <input
                            type="date"
                            value={this.state.rescheduleDate}
                            onChange={(e) =>
                              this.setState({ rescheduleDate: e.target.value })
                            }
                            min={new Date().toISOString().split("T")[0]}
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-semibold text-slate-600 ml-1">
                            Time
                          </label>
                          <input
                            type="time"
                            value={this.state.rescheduleTime}
                            onChange={(e) =>
                              this.setState({ rescheduleTime: e.target.value })
                            }
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      {this.state.rescheduleDate &&
                        this.state.rescheduleTime && (
                          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                            <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center text-indigo-600 flex-shrink-0">
                              <HiClock className="w-5 h-5" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-medium text-slate-400">
                                Scheduled for
                              </span>
                              <span className="text-sm font-bold text-slate-900">
                                {format(
                                  new Date(
                                    `${this.state.rescheduleDate}T${this.state.rescheduleTime}`,
                                  ),
                                  "EEEE, MMM do • HH:mm",
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                    </div>
                    <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-50">
                      <Button
                        onClick={this.closeRescheduleModal}
                        variant="ghost"
                        className="rounded-full px-6 text-slate-500"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={this.handleReschedulePost}
                        disabled={
                          this.state.rescheduleLoading ||
                          !this.state.rescheduleDate ||
                          !this.state.rescheduleTime
                        }
                        className="rounded-full px-8 bg-slate-900 text-white font-bold disabled:opacity-50"
                      >
                        {this.state.rescheduleLoading ? (
                          <HiArrowPath className="w-5 h-5 animate-spin mr-2" />
                        ) : null}
                        Confirm Schedule
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Section>
        <ConfirmModal
          isOpen={this.state.isRescheduleConfirmOpen}
          onClose={() => this.setState({ isRescheduleConfirmOpen: false })}
          onConfirm={this.confirmReschedule}
          title="Reschedule Post"
          message="Are you sure you want to reschedule this post to the new date and time?"
        />
      </APIErrorBoundary>
    );
  }
}

const PostManagementWithContext = withRouter(
  withUser(withApiState()(PostManagement)),
);
export default PostManagementWithContext;
