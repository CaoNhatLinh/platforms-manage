import React, { Component, PureComponent } from "react";
import { truncateText } from "@/shared/utils/formatters";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
} from "date-fns";
import { HiChevronLeft, HiChevronRight, HiPlus } from "react-icons/hi2";
import {
  MdOutlineVideoLibrary,
  MdOutlineCircle,
  MdOutlineLayers,
} from "react-icons/md";
import { toast } from "react-hot-toast";

import { withDrag, withDrop, withClickOutside } from "@/shared/hoc/dndHoc.jsx";
import { ItemTypes } from "@/shared/hoc/dndConstants";
import CalendarPostCard from "./CalendarPostCard";
import PostDetailModal from "./PostDetailModal";
import PostHoverPreview from "./PostHoverPreview";
import ConfirmModal from "@/shared/components/modals/ConfirmModal";
import { postsService } from "@/shared/services/postsService";
import { calendarService } from "@/shared/services/calendarService";
import { postsQueueManager } from "@/shared/services/postsQueueManager";
import { CalendarCellSkeleton } from "@/shared/components/Skeleton/PostSkeleton";
import {
  getDeleteCapability,
  detectPostType,
} from "@/shared/constants/apiLimitations";
import { logError } from "@/shared/utils/logger";

class DraggablePostBase extends Component {
  render() {
    const { post, onClick, onHover, dragRef, isDragging, compact, accountMap } =
      this.props;

    const style = {
      opacity: isDragging ? 0.5 : 1,
      cursor: "grab",
    };

    return (
      <div ref={dragRef} style={style}>
        <CalendarPostCard
          post={post}
          onClick={onClick}
          onHover={onHover}
          compact={compact}
          accountMap={accountMap}
        />
      </div>
    );
  }
}
const DraggablePost = withDrag(DraggablePostBase, ItemTypes.CALENDAR_POST);

class DraggablePostWrapper extends React.PureComponent {
  render() {
    const { post, onClick, onHover, compact, accountMap } = this.props;
    const canDrag =
      !post.status ||
      post.status === "scheduled" ||
      post.status === "SCHEDULED";
    return (
      <DraggablePost
        post={post}
        onClick={onClick}
        onHover={onHover}
        dragId={post.id}
        dragData={post}
        canDrag={canDrag}
        compact={compact}
        accountMap={accountMap}
      />
    );
  }
}

class QuickScheduleDropdownBase extends PureComponent {
  render() {
    const { isOpen, onClose, onSelect, containerRef } = this.props;

    if (!isOpen) return null;

    const menuItems = [
      { id: "post", label: "Schedule post", Icon: MdOutlineVideoLibrary },
      { id: "story", label: "Schedule story", Icon: MdOutlineCircle },
      { id: "reel", label: "Create reel", Icon: MdOutlineLayers },
    ];

    return (
      <div
        ref={containerRef}
        className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-xl border border-slate-300 py-1 z-50 min-w-[160px]"
        onClick={(e) => e.stopPropagation()}
      >
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              onSelect(item.id);
              onClose();
            }}
            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors"
          >
            <item.Icon className="w-4 h-4 text-slate-500" />
            {item.label}
          </button>
        ))}
      </div>
    );
  }
}

const QuickScheduleDropdown = withClickOutside(QuickScheduleDropdownBase);

class DroppableDayBase extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      isHovered: false,
      showDropdown: false,
    };
  }

  handleMouseEnter = () => {
    this.setState({ isHovered: true });
  };

  handleMouseLeave = () => {
    this.setState({ isHovered: false, showDropdown: false });
  };

  handleOverlayClick = (e) => {
    e.stopPropagation();
    const { day, onQuickSchedule } = this.props;
    onQuickSchedule && onQuickSchedule(day, "post");
  };

  handlePlusClick = (e) => {
    e.stopPropagation();
    this.setState((prev) => ({ showDropdown: !prev.showDropdown }));
  };

  handleSelectType = (type) => {
    const { day, onQuickSchedule } = this.props;
    onQuickSchedule && onQuickSchedule(day, type);
    this.setState({ showDropdown: false });
  };

  handleCloseDropdown = () => {
    this.setState({ showDropdown: false });
  };

  render() {
    const { children, isCurrentMonth, isFutureDay, dropRef, isOver } =
      this.props;
    const { isHovered, showDropdown } = this.state;

    const style = {
      backgroundColor: isOver ? "#E3F2FD" : undefined,
    };

    return (
      <div
        ref={dropRef}
        style={style}
        className={`bg-white p-2 flex flex-col transition-colors relative ${!isCurrentMonth ? "bg-slate-50/50" : ""}`}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
      >
        {isFutureDay && isHovered && (
          <div
            className="absolute inset-0 bg-blue-100/80 cursor-pointer z-0 transition-all border-2 border-blue-300 border-dashed"
            onClick={this.handleOverlayClick}
          />
        )}
        <div className="relative z-10">
          {typeof children === "function"
            ? children({
                isHovered,
                isFutureDay,
                showDropdown,
                onPlusClick: this.handlePlusClick,
                onSelectType: this.handleSelectType,
                onCloseDropdown: this.handleCloseDropdown,
              })
            : children}
        </div>
      </div>
    );
  }
}

const DroppableDayHOC = withDrop(DroppableDayBase, [ItemTypes.CALENDAR_POST]);
const DroppableDay = DroppableDayHOC; // Create alias for DroppableDay

class DatePickerHeader extends PureComponent {
  handleDropItem = (item) => {
    const { day, onPostDrop } = this.props;
    if (onPostDrop) {
      onPostDrop(item, day);
    }
  };

  render() {
    const { day, children, isCurrentMonth, isFutureDay, onQuickSchedule } =
      this.props;
    return (
      <DroppableDayHOC
        day={day}
        children={children}
        isCurrentMonth={isCurrentMonth}
        isFutureDay={isFutureDay}
        onQuickSchedule={onQuickSchedule}
        onDropItem={this.handleDropItem}
      />
    );
  }
}

// ==========================================
// CalendarGrid - Main Class Component
// ==========================================
export default class CalendarGrid extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      currentDate: new Date(),
      selectedPost: null,
      posts: [],
      viewMoreDate: null,
      hoveredPost: null,
      hoverPosition: { x: 0, y: 0 },
      postDetailsCache: {},
      loadingPostDetails: false,
      activeDragPost: null,
      viewMode: "week",
      loadedPeriods: new Set(),
      isLoadingPeriod: false,
      postToDelete: null,
      showDeleteConfirmModal: false,
    };
    this.hoverTimeout = null;
    this.abortController = null;
    this.currentRequestId = 0;
  }
  componentDidMount() {
    this.loadPostsForCurrentPeriod();
    window.addEventListener("postsUpdated", this.handlePostsUpdated);
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    if (this.abortController) {
      this.abortController.abort();
    }
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
    }
    window.removeEventListener("postsUpdated", this.handlePostsUpdated);
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (event) => {
    if (
      this.filterRef?.current &&
      !this.filterRef.current.contains(event.target)
    ) {
      this.setState({ showFilterDropdown: false });
    }
  };

  handlePostsUpdated = () => {
    this.loadPostsForCurrentPeriod();
  };

  applyFilters = () => {
    this.setState(
      {
        loadedPeriods: new Set(), // Clear cache to force reload with new filters
      },
      () => {
        this.loadPostsForCurrentPeriod();
      },
    );
  };

  // ─────────────────────────────────────────────
  // Data Loading Methods
  // ─────────────────────────────────────────────

  fetchPosts = () => {
    const periodKey = this.getPeriodKey(this.state.currentDate);
    this.setState(
      (prevState) => ({
        loadedPeriods: new Set(
          [...prevState.loadedPeriods].filter((m) => m !== periodKey),
        ),
      }),
      () => {
        this.loadPostsForCurrentPeriod();
      },
    );
  };
  getPeriodKey = (date) => {
    const { viewMode } = this.state;
    if (viewMode === "week") {
      const weekStart = startOfWeek(date);
      return `week-${format(weekStart, "yyyy-MM-dd")}`;
    }
    return `month-${format(date, "yyyy-MM")}`;
  };
  setViewMode = (mode) => {
    this.setState({ viewMode: mode }, () => {
      this.loadPostsForCurrentPeriod();
    });
  };
  loadPostsForCurrentPeriod = async () => {
    const { viewMode } = this.state;
    if (viewMode === "week") {
      await this.loadPostsForCurrentWeek();
    } else {
      await this.loadPostsForCurrentMonth();
    }
  };
  getMonthKey = (date) => {
    return format(date, "yyyy-MM");
  };
  getWeekKey = (date) => {
    const weekStart = startOfWeek(date);
    return format(weekStart, "yyyy-MM-dd");
  };
  loadPostsForCurrentWeek = async () => {
    const { currentDate, loadedPeriods } = this.state;
    const {
      filterAccountIds = [],
      filterPlatform = "",
      searchQuery = "",
    } = this.props;
    const weekKey = `week-${this.getWeekKey(currentDate)}`;
    if (loadedPeriods.has(weekKey)) {
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
    }

    this.abortController = new AbortController();
    const requestId = ++this.currentRequestId;

    this.setState({ isLoadingPeriod: true });

    try {
      const weekStart = startOfWeek(currentDate);
      const weekEnd = endOfWeek(currentDate);
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();

      const result = await calendarService.getCalendarEvents(
        month,
        year,
        {
          includePublished: true,
          includeScheduled: true,
          startDate: weekStart,
          endDate: weekEnd,
          accountIds:
            filterAccountIds.length > 0 ? filterAccountIds : undefined,
          platform: filterPlatform || undefined,
          search: searchQuery || undefined,
        },
        this.abortController?.signal,
      );

      if (!result.success) {
        throw new Error(result.message || "Failed to load calendar events");
      }

      const events = result.data;

      if (requestId !== this.currentRequestId) {
        return;
      }
      const weekEvents = events;

      const postsFromEvents = weekEvents.map((event) => ({
        id: event.id,
        content: event.title || "",
        type: event.type,
        status: event.status,
        platform: event.platform?.[0] || "facebook",
        platforms: event.platform,
        scheduledTime: event.scheduledTime,
        createdAt: event.publishedAt || event.scheduledTime,
        media: event.media,
        account: event.account,
        permalink: event.permalink,
        sharedLink: event.sharedLink,
        thumbnailUrl: event.thumbnailUrl,
        mediaUrl: event.thumbnailUrl,
        mediaUrls: event.mediaUrls || [],
        mediaType: event.mediaType,
        isReel: event.type === "reel",
        isStory: event.type === "story",
      }));

      this.setState((prevState) => {
        const mergedPosts = [...prevState.posts, ...postsFromEvents];
        // Use Map to ensure unique ID, latest version wins
        const uniquePosts = Array.from(
          new Map(mergedPosts.map((p) => [p.id, p])).values(),
        );

        return {
          posts: uniquePosts,
          isLoadingPeriod: false,
          loadedPeriods: new Set([...prevState.loadedPeriods, weekKey]), // Only add on success
        };
      });
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      if (requestId !== this.currentRequestId) {
        return;
      }

      logError("Failed to fetch posts for week", error);
      this.setState({ isLoadingPeriod: false });
    }
  };
  loadPostsForCurrentMonth = async () => {
    const { currentDate, loadedPeriods } = this.state;
    const {
      filterAccountIds = [],
      filterPlatform = "",
      searchQuery = "",
    } = this.props;
    const monthKey = `month-${this.getMonthKey(currentDate)}`;
    if (loadedPeriods.has(monthKey)) {
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
    }
    this.abortController = new AbortController();
    const requestId = ++this.currentRequestId;

    this.setState({ isLoadingPeriod: true });

    try {
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();

      const result = await calendarService.getCalendarEvents(
        month,
        year,
        {
          includePublished: true,
          includeScheduled: true,
          accountIds:
            filterAccountIds.length > 0 ? filterAccountIds : undefined,
          platform: filterPlatform || undefined,
          search: searchQuery || undefined,
        },
        this.abortController?.signal,
      );

      if (!result.success) {
        throw new Error(result.message || "Failed to load calendar events");
      }

      const events = result.data;

      if (requestId !== this.currentRequestId) {
        return;
      }

      const postsFromEvents = events.map((event) => {
        return {
          id: event.id,
          content: event.title || "",
          type: event.type,
          status: event.status,
          platform: event.platform?.[0] || "facebook",
          platforms: event.platform,
          scheduledTime: event.scheduledTime,
          createdAt: event.publishedAt || event.scheduledTime,
          media: event.media,
          permalink: event.permalink,
          sharedLink: event.sharedLink,
          thumbnailUrl: event.thumbnailUrl,
          mediaUrl: event.thumbnailUrl,
          mediaUrls: event.mediaUrls || [],
          mediaType: event.mediaType,
          isReel: event.type === "reel",
          isStory: event.type === "story",
          account: event.account,
          accountName: event.accountName || event.account?.name,
        };
      });

      this.setState((prevState) => {
        const mergedPosts = [...prevState.posts, ...postsFromEvents];
        // Use Map to ensure unique ID, latest version wins
        const uniquePosts = Array.from(
          new Map(mergedPosts.map((p) => [p.id, p])).values(),
        );

        return {
          posts: uniquePosts,
          isLoadingPeriod: false,
          loadedPeriods: new Set([...prevState.loadedPeriods, monthKey]), // Only add on success
        };
      });
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      if (requestId !== this.currentRequestId) {
        return;
      }

      logError("Failed to fetch posts for month", error);
      this.setState({ isLoadingPeriod: false });
    }
  };
  next = () => {
    const { viewMode } = this.state;
    if (viewMode === "week") {
      this.setState(
        (prevState) => ({ currentDate: addWeeks(prevState.currentDate, 1) }),
        () => this.loadPostsForCurrentPeriod(),
      );
    } else {
      this.setState(
        (prevState) => ({ currentDate: addMonths(prevState.currentDate, 1) }),
        () => this.loadPostsForCurrentPeriod(),
      );
    }
  };
  prev = () => {
    const { viewMode } = this.state;
    if (viewMode === "week") {
      this.setState(
        (prevState) => ({ currentDate: subWeeks(prevState.currentDate, 1) }),
        () => this.loadPostsForCurrentPeriod(),
      );
    } else {
      this.setState(
        (prevState) => ({ currentDate: subMonths(prevState.currentDate, 1) }),
        () => this.loadPostsForCurrentPeriod(),
      );
    }
  };
  goToToday = () => {
    this.setState({ currentDate: new Date() }, () =>
      this.loadPostsForCurrentPeriod(),
    );
  };
  getPostsForDay = (day) => {
    // Filtering is now done server-side, just use posts directly
    const { posts } = this.state;
    return posts.filter((post) => {
      const postDate = new Date(post.scheduledTime || post.createdAt);
      return postDate && isSameDay(postDate, day);
    });
  };
  requestDeletePost = (post) => {
    const isScheduled =
      post?.status === "scheduled" || post?.status === "SCHEDULED";

    if (!isScheduled) {
      const { platform, contentType } = detectPostType(post);
      const deleteCapability = getDeleteCapability(platform, contentType);
      if (!deleteCapability.canDelete) {
        const platformName =
          platform.charAt(0).toUpperCase() + platform.slice(1);
        const typeName =
          contentType.charAt(0).toUpperCase() + contentType.slice(1);
        toast.error(
          `Cannot delete ${platformName} ${typeName}. ${deleteCapability.reason}`,
          { duration: 5000 },
        );
        return;
      }
    }

    this.setState({
      postToDelete: post,
      showDeleteConfirmModal: true,
      selectedPost: null, // Close detail modal if open
    });
  };

  confirmDeletePost = async () => {
    const { postToDelete } = this.state;
    if (postToDelete) {
      const isScheduled =
        postToDelete?.status === "scheduled" ||
        postToDelete?.status === "SCHEDULED";

      if (isScheduled) {
        const postTitle =
          truncateText(postToDelete.content, 30) || "Scheduled post";
        postsQueueManager.addDeleteToQueue(postToDelete.id, postTitle);
        toast.success("Deletion started in background");
        this.setState((prevState) => ({
          posts: prevState.posts.filter((p) => p.id !== postToDelete.id),
          showDeleteConfirmModal: false,
          postToDelete: null,
        }));
      } else {
        try {
          await postsService.deletePublishedPost(postToDelete.id);
          toast.success("Post deleted successfully!");
          this.setState((prev) => ({
            posts: prev.posts.filter((p) => p.id !== postToDelete.id),
            showDeleteConfirmModal: false,
            postToDelete: null,
          }));
        } catch (error) {
          logError("Failed to delete published post", error);
          const errorMsg =
            error.response?.data?.message ||
            error.message ||
            "Failed to delete post";
          toast.error(errorMsg);
          this.setState({ showDeleteConfirmModal: false });
        }
      }
    }
  };

  cancelDeletePost = () => {
    this.setState({
      showDeleteConfirmModal: false,
      postToDelete: null,
    });
  };
  setSelectedPost = (post) => {
    this.setState({ selectedPost: post });
  };
  setViewMoreDate = (date) => {
    this.setState({ viewMoreDate: date });
  };
  handlePostHover = async (post, event) => {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
    }
    if (!post) {
      this.setState({ hoveredPost: null });
      return;
    }
    const rect = event?.currentTarget?.getBoundingClientRect();
    if (rect) {
      this.setState({
        hoverPosition: { x: rect.right, y: rect.top },
      });
    }
    this.hoverTimeout = setTimeout(async () => {
      if (this.state.postDetailsCache[post.id]) {
        this.setState({
          hoveredPost: post,
          loadingPostDetails: false,
        });
        return;
      }
      this.setState({
        hoveredPost: post,
        loadingPostDetails: true,
      });
      try {
        const engagement = await postsService.getPostEngagement(post.id);

        // Flatten engagement data v�o root level d? PostHoverPreview access d?
        this.setState((prevState) => ({
          postDetailsCache: {
            ...prevState.postDetailsCache,
            [post.id]: {
              ...post,
              ...engagement, // Spread all engagement keys (reach, reaction, comment)
              engagement,
              // Maintain backward compatibility for older components if any
              totalReactions:
                engagement?.reaction || engagement?.totalReactions,
              totalComments: engagement?.comment || engagement?.totalComments,
              totalShares: engagement?.share || engagement?.totalShares,
              reach: engagement?.reach,
              impressions: engagement?.impressions,
            },
          },
          loadingPostDetails: false,
        }));
      } catch (error) {
        logError("Failed to fetch post engagement", error);
        this.setState({ loadingPostDetails: false });
      }
    }, 1500);
  };
  handlePostClick = (post) => {
    this.setState({ hoveredPost: null });
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
    }
    this.setSelectedPost(post);
  };

  handlePostDrop = async (item, targetDay) => {
    const post = item; // item ch?a data t? drag

    if (!post || !targetDay) return;

    const originalDate = new Date(post.scheduledTime || post.createdAt);
    const newScheduledTime = new Date(targetDay);
    newScheduledTime.setHours(
      originalDate.getHours(),
      originalDate.getMinutes(),
      0,
      0,
    );

    const now = new Date();
    const minTimePost = new Date(now.getTime() + 10 * 60 * 1000);
    const minTimeStory = new Date(now.getTime() + 20 * 60 * 1000);
    const maxTime = new Date(now.getTime() + 29 * 24 * 60 * 60 * 1000);

    const isStory =
      post.isStory ||
      post.type === "story" ||
      post.media_product_type === "STORY";
    const minTime = isStory ? minTimeStory : minTimePost;

    if (newScheduledTime < minTime) {
      toast.error(
        `Scheduled time must be at least ${isStory ? "20" : "10"} minutes from now`,
      );
      return;
    }

    if (newScheduledTime > maxTime) {
      toast.error("Scheduled time cannot be more than 29 days from now");
      return;
    }

    // Optimistic UI Update: C?p nh?t state ngay l?p t?c
    this.setState((prevState) => ({
      posts: prevState.posts.map((p) =>
        p.id === post.id
          ? { ...p, scheduledTime: newScheduledTime.toISOString() }
          : p,
      ),
    }));

    try {
      // S? d?ng Queue cho Reschedule (Edit)
      postsQueueManager.addEditToQueue(post.id, {
        ...post,
        scheduledAt: newScheduledTime.toISOString(),
      });

      toast.success(
        `Rescheduled to ${format(newScheduledTime, "MMM d, h:mm a")}`,
      );
    } catch (error) {
      logError("Reschedule failed", error);
      // Rollback n?u l?i
      this.setState((prevState) => ({
        posts: prevState.posts.map((p) =>
          p.id === post.id
            ? { ...p, scheduledTime: originalDate.toISOString() }
            : p,
        ),
      }));
      toast.error(error.response?.data?.message || "Failed to reschedule post");
    }
  };
  render() {
    const {
      currentDate,
      selectedPost,
      viewMoreDate,
      hoveredPost,
      hoverPosition,
      postDetailsCache,
      loadingPostDetails,
      activeDragPost,
      viewMode,
      isLoadingPeriod,
    } = this.state;
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    let calendarDays;
    if (viewMode === "week") {
      const weekStart = startOfWeek(currentDate);
      const weekEnd = endOfWeek(currentDate);
      calendarDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
    } else {
      const startDate = startOfWeek(monthStart);
      const endDate = endOfWeek(monthEnd);
      calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
    }
    const headerText =
      viewMode === "week"
        ? `${format(startOfWeek(currentDate), "MMM d")} - ${format(endOfWeek(currentDate), "MMM d, yyyy")}`
        : format(currentDate, "MMMM yyyy");

    // Performance Optimization: Create a map for O(1) account lookup
    const accountMap = (this.props.accounts || []).reduce((acc, accObj) => {
      const id = accObj.id || accObj.providerId || accObj._id;
      if (id) acc[id] = accObj;
      return acc;
    }, {});

    // Performance Optimization: Group posts by date once before rendering grid
    // This avoids O(Days * Posts) complexity by using a Map lookup O(1) inside the loop
    const postsByDate = this.state.posts.reduce((acc, post) => {
      const dateStr = format(
        new Date(post.scheduledTime || post.createdAt),
        "yyyy-MM-dd",
      );
      if (!acc[dateStr]) acc[dateStr] = [];
      acc[dateStr].push(post);
      return acc;
    }, {});

    return (
      <div className="bg-white rounded-lg shadow-sm border border-slate-300 overflow-hidden flex flex-col h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)]">
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 sm:p-3 border-b border-slate-300 bg-white">
          <div className="flex items-center bg-slate-100 rounded-md p-1">
            <button
              onClick={() => this.setViewMode("week")}
              className={`px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${
                viewMode === "week"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Week
            </button>
            <button
              onClick={() => this.setViewMode("month")}
              className={`px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${
                viewMode === "month"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Month
            </button>
          </div>

          <h2 className="text-xs sm:text-sm font-semibold text-slate-700 order-first sm:order-none w-full sm:w-auto text-center">
            {headerText}
          </h2>
          <div className="flex items-center gap-1 bg-slate-100 rounded-md p-1">
            <button
              onClick={this.prev}
              className="p-1 hover:bg-white rounded-md transition-all text-slate-500"
            >
              <HiChevronLeft size={18} />
            </button>
            <button
              onClick={this.goToToday}
              className="px-2 sm:px-3 py-1 text-xs sm:text-sm font-medium text-slate-700 hover:bg-white rounded-md transition-all"
            >
              Today
            </button>
            <button
              onClick={this.next}
              className="p-1 hover:bg-white rounded-md transition-all text-slate-500"
            >
              <HiChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b border-slate-300 bg-slate-50">
          {["S", "M", "T", "W", "T", "F", "S"].map((shortDay, index) => {
            const fullDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
            return (
              <div
                key={index}
                className="py-2 sm:py-3 text-center text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider"
              >
                <span className="sm:hidden">{shortDay}</span>
                <span className="hidden sm:inline">{fullDays[index]}</span>
              </div>
            );
          })}
        </div>
        <div className="flex-1 bg-slate-100 overflow-y-auto">
          <div
            className="grid grid-cols-7 gap-px"
            style={{
              display: "grid",
              gridAutoRows: viewMode === "week" ? "1fr" : "minmax(80px, auto)",
              minHeight: viewMode === "week" ? "100%" : "auto",
            }}
          >
            {isLoadingPeriod
              ? calendarDays.map((day) => (
                  <CalendarCellSkeleton key={day.toString()} />
                ))
              : calendarDays.map((day) => {
                  const dateKey = format(day, "yyyy-MM-dd");
                  const dayPosts = postsByDate[dateKey] || [];
                  const isCurrentMonth = isSameMonth(day, monthStart);
                  const isToday = isSameDay(day, new Date());
                  // Week view: show all posts, Month view: limit to 3
                  const visiblePosts =
                    viewMode === "week" ? dayPosts : dayPosts.slice(0, 3);
                  const remainingCount =
                    viewMode === "week" ? 0 : dayPosts.length - 3;
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const isFutureDay = day >= today;
                  return (
                    <DroppableDay
                      key={day.toString()}
                      day={day}
                      isCurrentMonth={isCurrentMonth}
                      isFutureDay={isFutureDay}
                      onQuickSchedule={this.props.onQuickSchedule}
                      onPostDrop={this.handlePostDrop}
                    >
                      {({
                        isHovered,
                        isFutureDay: isFuture,
                        showDropdown,
                        onPlusClick,
                        onSelectType,
                        onCloseDropdown,
                      }) => (
                        <>
                          <div className="flex items-center justify-between mb-2 flex-shrink-0">
                            <span
                              className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${
                                isToday
                                  ? "bg-blue-600 text-white"
                                  : isCurrentMonth
                                    ? "text-slate-700"
                                    : "text-slate-400"
                              }`}
                            >
                              {format(day, "d")}
                            </span>
                            {isFuture && isHovered ? (
                              <div className="relative">
                                <button
                                  onClick={onPlusClick}
                                  className="w-6 h-6 rounded bg-slate-100 border border-slate-300 text-slate-600 flex items-center justify-center hover:bg-slate-200 hover:border-slate-400 transition-all"
                                >
                                  <HiPlus size={14} />
                                </button>
                                <QuickScheduleDropdown
                                  isOpen={showDropdown}
                                  onClose={onCloseDropdown}
                                  onSelect={onSelectType}
                                />
                              </div>
                            ) : dayPosts.length > 0 ? (
                              <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-full">
                                {dayPosts.length}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex-1 flex flex-col gap-1">
                            {visiblePosts.map((post) => (
                              <DraggablePostWrapper
                                key={post.id}
                                post={post}
                                onClick={this.handlePostClick}
                                onHover={this.handlePostHover}
                                compact={viewMode === "month"}
                                accountMap={accountMap}
                              />
                            ))}
                            {remainingCount > 0 && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  this.setViewMoreDate(day);
                                }}
                                className="w-full text-left text-xs text-blue-600 hover:text-blue-700 font-semibold py-1.5 px-2 hover:bg-blue-50 rounded transition-colors mt-auto"
                              >
                                +{remainingCount} more
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </DroppableDay>
                  );
                })}
          </div>
        </div>
        <PostDetailModal
          post={selectedPost}
          isOpen={!!selectedPost}
          onClose={() => this.setSelectedPost(null)}
          onEdit={(post) => {
            this.setSelectedPost(null);
            this.props.onEditPost && this.props.onEditPost(post);
          }}
          onDuplicate={async (post) => {
            try {
              await postsService.duplicatePost(post.id);
              toast.success("Post duplicated to drafts");
              this.setSelectedPost(null);
              this.loadPostsForCurrentPeriod();
            } catch {
              toast.error("Failed to duplicate post");
            }
          }}
          onDelete={(post) => this.requestDeletePost(post)}
        />
        <ConfirmModal
          isOpen={this.state.showDeleteConfirmModal}
          onClose={this.cancelDeletePost}
          onConfirm={this.confirmDeletePost}
          title="Delete Post"
          message="Are you sure you want to delete this post? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          type="danger"
        />
        {viewMoreDate && (
          <div
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => this.setViewMoreDate(null)}
          >
            <div
              className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-xl">
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    {format(viewMoreDate, "EEEE, MMMM d, yyyy")}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {
                      (postsByDate[format(viewMoreDate, "yyyy-MM-dd")] || [])
                        .length
                    }{" "}
                    scheduled posts
                  </p>
                </div>
                <button
                  onClick={() => this.setViewMoreDate(null)}
                  className="p-2 hover:bg-slate-200 rounded-md text-slate-500 hover:text-slate-700 transition-colors"
                >
                  <HiXMark size={24} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(postsByDate[format(viewMoreDate, "yyyy-MM-dd")] || []).map(
                    (post) => (
                      <div key={post.id} className="h-full">
                        <CalendarPostCard
                          post={post}
                          onClick={() => {
                            this.setViewMoreDate(null);
                            this.handlePostClick(post);
                          }}
                          onHover={this.handlePostHover}
                          accountMap={accountMap}
                        />
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {hoveredPost && !activeDragPost && (
          <PostHoverPreview
            post={hoveredPost}
            details={postDetailsCache[hoveredPost.id]}
            isLoading={loadingPostDetails}
            position={hoverPosition}
          />
        )}
      </div>
    );
  }
}
