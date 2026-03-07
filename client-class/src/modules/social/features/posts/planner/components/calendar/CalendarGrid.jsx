import { PureComponent } from "react";

import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { toast } from "react-hot-toast";
import { HiChevronLeft, HiChevronRight, HiPlus } from "react-icons/hi2";

import { CalendarCellSkeleton } from "../../../../shared/ui/Skeleton";
import CalendarViewMoreModal from "../modals/CalendarViewMoreModal";
import ConfirmModal from "../../../../shared/modals/ConfirmModal";
import { DATE_FORMATS } from "../../../../../constants/dateFormats";
import { detectPostType, getDeleteCapability } from "../../../../../constants/apiLimitations";
import { calendarService } from "../../../../../services/calendarService";
import { postsQueueManager } from "../../../../../services/postsQueueManager";
import { postsService } from "../../../../../services/postsService";
import { truncateText } from "../../../../../utils/formatters";
import { logError } from "../../../../../utils/logger";

import CalendarPostCard from "./CalendarPostCard";
import PostDetailModal from "../modals/PlannerPostDetailModal";
import PostHoverPreview from "../preview/PostHoverPreview";
import { DraggablePostWrapper } from "../drag-drop/DraggablePost";
import DroppableDay from "../drag-drop/DroppableDay";
import QuickScheduleDropdown from "../quick-schedule/QuickScheduleDropdown";
import {
  HOVER_DELAY_MS,
  MIN_POST_SCHEDULE_OFFSET_MS,
  MIN_STORY_SCHEDULE_OFFSET_MS,
  MAX_SCHEDULE_OFFSET_MS,
  MAX_VISIBLE_POSTS_MONTH,
  TOAST_DURATION_LONG,
  mapEventToPost,
  mergeUniquePosts,
  buildAccountMap,
  groupPostsByDate,
} from "./calendarGridUtils";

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
        loadedPeriods: new Set(),
      },
      () => {
        this.loadPostsForCurrentPeriod();
      },
    );
  };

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
      return `week-${format(weekStart, DATE_FORMATS.ISO_DATE)}`;
    }
    return `month-${format(date, DATE_FORMATS.YEAR_MONTH)}`;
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
    return format(date, DATE_FORMATS.YEAR_MONTH);
  };
  getWeekKey = (date) => {
    const weekStart = startOfWeek(date);
    return format(weekStart, DATE_FORMATS.ISO_DATE);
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

      const postsFromEvents = weekEvents.map(mapEventToPost);

      this.setState((prevState) => {
        const uniquePosts = mergeUniquePosts(prevState.posts, postsFromEvents);

        return {
          posts: uniquePosts,
          isLoadingPeriod: false,
          loadedPeriods: new Set([...prevState.loadedPeriods, weekKey]),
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

      const postsFromEvents = events.map(mapEventToPost);

      this.setState((prevState) => {
        const uniquePosts = mergeUniquePosts(prevState.posts, postsFromEvents);

        return {
          posts: uniquePosts,
          isLoadingPeriod: false,
          loadedPeriods: new Set([...prevState.loadedPeriods, monthKey]),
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
          { duration: TOAST_DURATION_LONG },
        );
        return;
      }
    }

    this.setState({
      postToDelete: post,
      showDeleteConfirmModal: true,
      selectedPost: null,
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

        this.setState((prevState) => ({
          postDetailsCache: {
            ...prevState.postDetailsCache,
            [post.id]: {
              ...post,
              ...engagement,
              engagement,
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
    }, HOVER_DELAY_MS);
  };
  handlePostClick = (post) => {
    this.setState({ hoveredPost: null });
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
    }
    this.setSelectedPost(post);
  };

  handleSetViewModeWeek = () => {
    this.setViewMode("week");
  };

  handleSetViewModeMonth = () => {
    this.setViewMode("month");
  };

  handleClosePostDetail = () => {
    this.setSelectedPost(null);
  };

  handleEditPost = (post) => {
    this.setSelectedPost(null);
    this.props.onEditPost && this.props.onEditPost(post);
  };

  handleDuplicatePost = async (post) => {
    try {
      await postsService.duplicatePost(post.id);
      toast.success("Post duplicated to drafts");
      this.setSelectedPost(null);
      this.loadPostsForCurrentPeriod();
    } catch {
      toast.error("Failed to duplicate post");
    }
  };

  handleCloseViewMore = () => {
    this.setViewMoreDate(null);
  };

  handleViewMoreDateClick = (e) => {
    e.stopPropagation();
    const dayStr = e.currentTarget.dataset.day;
    if (dayStr) this.setViewMoreDate(new Date(dayStr));
  };

  handleViewMorePostClick = (post) => {
    this.setViewMoreDate(null);
    this.handlePostClick(post);
  };

  handlePostDrop = async (item, targetDay) => {
    const post = item;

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
    const minTimePost = new Date(now.getTime() + MIN_POST_SCHEDULE_OFFSET_MS);
    const minTimeStory = new Date(now.getTime() + MIN_STORY_SCHEDULE_OFFSET_MS);
    const maxTime = new Date(now.getTime() + MAX_SCHEDULE_OFFSET_MS);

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

    this.setState((prevState) => ({
      posts: prevState.posts.map((p) =>
        p.id === post.id
          ? { ...p, scheduledTime: newScheduledTime.toISOString() }
          : p,
      ),
    }));

    try {
      postsQueueManager.addEditToQueue(post.id, {
        ...post,
        scheduledAt: newScheduledTime.toISOString(),
      });

      toast.success(
        `Rescheduled to ${format(newScheduledTime, DATE_FORMATS.SHORT_DATETIME)}`,
      );
    } catch (error) {
      logError("Reschedule failed", error);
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
        ? `${format(startOfWeek(currentDate), DATE_FORMATS.SHORT_DATE_NO_YEAR)} - ${format(endOfWeek(currentDate), DATE_FORMATS.SHORT_DATE)}`
        : format(currentDate, DATE_FORMATS.MONTH_YEAR);

    const accountMap = buildAccountMap(this.props.accounts);

    const postsByDate = groupPostsByDate(this.state.posts);

    return (
      <div className="bg-white rounded-lg shadow-sm border border-slate-300 overflow-hidden flex flex-col h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)]">
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 sm:p-3 border-b border-slate-300 bg-white">
          <div className="flex items-center bg-slate-100 rounded-md p-1">
            <button
              onClick={this.handleSetViewModeWeek}
              className={`px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${viewMode === "week"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
                }`}
            >
              Week
            </button>
            <button
              onClick={this.handleSetViewModeMonth}
              className={`px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all ${viewMode === "month"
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
                const dateKey = format(day, DATE_FORMATS.ISO_DATE);
                const dayPosts = postsByDate[dateKey] || [];
                const isCurrentMonth = isSameMonth(day, monthStart);
                const isToday = isSameDay(day, new Date());
                const visiblePosts =
                  viewMode === "week" ? dayPosts : dayPosts.slice(0, MAX_VISIBLE_POSTS_MONTH);
                const remainingCount =
                  viewMode === "week" ? 0 : dayPosts.length - MAX_VISIBLE_POSTS_MONTH;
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
                            className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${isToday
                              ? "bg-blue-600 text-white"
                              : isCurrentMonth
                                ? "text-slate-700"
                                : "text-slate-400"
                              }`}
                          >
                            {format(day, DATE_FORMATS.DAY_OF_MONTH)}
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
                              data-day={day.toISOString()}
                              onClick={this.handleViewMoreDateClick}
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
          onClose={this.handleClosePostDetail}
          onEdit={this.handleEditPost}
          onDuplicate={this.handleDuplicatePost}
          onDelete={this.requestDeletePost}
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
          <CalendarViewMoreModal
            date={viewMoreDate}
            posts={postsByDate[format(viewMoreDate, DATE_FORMATS.ISO_DATE)] || []}
            accountMap={accountMap}
            onClose={this.handleCloseViewMore}
            onPostClick={this.handleViewMorePostClick}
            onPostHover={this.handlePostHover}
          />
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
