import React, { Component } from "react";
import {
  HiCheckCircle,
  HiExclamationCircle,
  HiExclamationTriangle,
  HiBell,
  HiXMark,
  HiVideoCamera,
  HiLink as LinkIcon,
  HiArrowPath,
  HiTrash,
  HiChevronDown,
  HiChevronRight,
  HiPencil,
  HiDocumentText,
} from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { postsQueueManager } from "@/shared/services/postsQueueManager";
import { postsService } from "@/shared/services/postsService";
import { getPlatformConfig } from "@/shared/constants/platformConfig";
import notificationsService from "@/shared/services/notificationsService";
import { MdPhotoLibrary, MdAutoAwesomeMotion } from "react-icons/md";
import Button from "@/shared/components/ui/Button";
import { logInfo } from "@/shared/utils/logger";

// Component con: Badge hi?n th? lo?i b�i dang (Post, Reel, Story, Delete, Edit)
class PostTypeBadge extends Component {
  render() {
    const { isReel, isStory, isDelete, isEdit, taskType, itemType } =
      this.props;

    // Uu ti�n c�c field taskType/itemType m?i t? server n?u c�
    const effectiveTaskType =
      taskType || (isDelete ? "delete" : isEdit ? "edit" : "create");
    const effectiveItemType =
      itemType || (isReel ? "reel" : isStory ? "stories" : "feed");

    if (effectiveTaskType === "delete")
      return (
        <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-black bg-white text-black flex items-center gap-1">
          <HiTrash size={9} /> DELETE
        </span>
      );
    if (effectiveTaskType === "edit")
      return (
        <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-slate-200 bg-white text-slate-500 flex items-center gap-1">
          <HiPencil size={9} /> UPDATE
        </span>
      );

    // Create task check itemType
    if (effectiveItemType === "reel")
      return (
        <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-transparent bg-black/5 text-black flex items-center gap-1">
          <HiVideoCamera size={9} /> REEL
        </span>
      );
    if (effectiveItemType === "stories" || effectiveItemType === "story")
      return (
        <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-transparent bg-black/5 text-black flex items-center gap-1">
          <MdAutoAwesomeMotion size={9} /> STORY
        </span>
      );
    if (effectiveItemType === "schedule")
      return (
        <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-slate-200 bg-white text-slate-400 flex items-center gap-1">
          <HiArrowPath size={9} /> SCHED
        </span>
      );

    return (
      <span className="px-1.5 py-px rounded-full text-[10px] font-medium border border-slate-200 bg-white text-slate-500 flex items-center gap-1">
        <HiDocumentText size={9} /> POST
      </span>
    );
  }
}

// Component con: Icon hi?n th? lo?i media
class MediaTypeIcon extends Component {
  render() {
    const { type, size = 16 } = this.props;
    const iconProps = { size, className: "text-slate-400" };
    switch (type) {
      case "video":
        return <HiVideoCamera {...iconProps} />;
      case "carousel":
        return <MdAutoAwesomeMotion {...iconProps} />;
      case "link":
        return <LinkIcon {...iconProps} />;
      case "text":
        return <HiDocumentText {...iconProps} />;
      case "image":
      default:
        return <MdPhotoLibrary {...iconProps} />;
    }
  }
}

// Component con: Chi ti?t k?t qu? theo t?ng platform (V2 API)
class PlatformResultsDetails extends Component {
  constructor(props) {
    super(props);
    this.state = { isExpanded: false, viewingError: null };
  }

  toggleExpand = () => {
    this.setState((prev) => ({ isExpanded: !prev.isExpanded }));
  };

  render() {
    const { platformResults } = this.props;
    const { isExpanded, viewingError } = this.state;

    if (!platformResults || platformResults.length === 0) return null;

    const successItems = platformResults.filter((r) => r.success);
    const failedItems = platformResults.filter((r) => !r.success);

    const renderPlatformIcons = (items) => (
      <div className="flex -space-x-1.5 ml-2 items-center">
        {items.map((r, i) => {
          const config = getPlatformConfig(r.platform);
          const Icon = config.icon;
          return (
            <div
              key={i}
              className="relative z-0 hover:z-10 bg-white rounded-full p-[1.5px] border border-slate-100 shadow-sm transition-all hover:scale-125 flex items-center justify-center w-5 h-5"
              title={r.accountName || config.name}
            >
              <Icon size={11} style={{ color: config.color }} />
            </div>
          );
        })}
      </div>
    );

    return (
      <div className="mt-2 text-left relative">
        {/* Modal hiển thị lỗi chi tiết - Fixed positioning */}
        {viewingError && (
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm"
            style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={() => this.setState({ viewingError: null })}
          >
            <div
              className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-lg w-full mx-4 max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              style={{ margin: "auto" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b flex justify-between items-center bg-red-50/50">
                <h3 className="font-semibold text-red-700 flex items-center gap-2 text-sm">
                  <HiExclamationCircle size={20} /> Error Analysis
                </h3>
                <button
                  onClick={() => this.setState({ viewingError: null })}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-white rounded-full transition-all"
                >
                  <HiXMark size={20} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar text-[12px] text-slate-600 whitespace-pre-wrap break-all bg-slate-50/50 leading-relaxed">
                {typeof viewingError === "object"
                  ? JSON.stringify(viewingError, null, 2)
                  : viewingError}
              </div>
            </div>
          </div>
        )}

        {/* Badge t�m t?t k?t qu? */}
        <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
          {successItems.length > 0 && (
            <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-md font-semibold flex items-center gap-1 border border-green-200 shadow-sm">
              <HiCheckCircle size={14} className="flex-shrink-0" />
              <span>{successItems.length} Success</span>
              {!isExpanded && renderPlatformIcons(successItems)}
            </span>
          )}
          {failedItems.length > 0 && (
            <span className="px-2.5 py-1 bg-red-50 text-red-700 rounded-md font-semibold flex items-center gap-1 border border-red-200 shadow-sm">
              <HiExclamationCircle size={14} className="flex-shrink-0" />
              <span>{failedItems.length} Failed</span>
              {!isExpanded && renderPlatformIcons(failedItems)}
            </span>
          )}
          <button
            onClick={this.toggleExpand}
            className="ml-auto text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 text-xs"
          >
            {isExpanded ? (
              <HiChevronDown size={14} />
            ) : (
              <HiChevronRight size={14} />
            )}
            {isExpanded ? "Hide Details" : "Show Details"}
          </button>
        </div>

        {/* Danh s�ch chi ti?t khi du?c m? r?ng */}
        {isExpanded && (
          <div className="space-y-2 border-l-2 border-slate-100 pl-3 mt-3 animate-in fade-in slide-in-from-left-2 duration-300">
            {platformResults.map((result, idx) => {
              const config = getPlatformConfig(result.platform);
              const Icon = config.icon;
              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg text-xs transition-all border-b last:border-0 ${
                    result.success
                      ? "bg-green-50/20 border-green-100"
                      : "bg-red-50/20 border-red-100"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-white rounded-md p-1.5 shadow-sm border border-slate-50">
                      <Icon size={14} style={{ color: config.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-black text-xs truncate flex items-center justify-between">
                        <span title={result.accountName || result.platform}>
                          {result.accountName || result.platform}
                        </span>
                        {result.success ? (
                          <HiCheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <HiExclamationCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                      <div className="text-xs items-center mt-1">
                        {result.success ? (
                          <span className="text-green-600 font-medium">
                            {result.status === "scheduled"
                              ? "Scheduled"
                              : "Published"}
                            {result.platformId
                              ? ` (ID: ${String(result.platformId).slice(-6)})`
                              : ""}
                          </span>
                        ) : (
                          <button
                            onClick={() =>
                              this.setState({
                                viewingError: result.error || "Unknown Error",
                              })
                            }
                            className="flex items-center gap-1.5 text-red-600 hover:text-red-700 font-medium transition-all group pt-1"
                          >
                            <HiDocumentText size={13} />
                            VIEW ERROR LOG
                            <HiChevronRight
                              size={12}
                              className="group-hover:translate-x-0.5 transition-transform"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
}

// Component con: Chi ti?t theo platform (D�nh cho phi�n b?n cu)
class PostingDetails extends Component {
  render() {
    const { result, error } = this.props;
    const results = result?.data?.results || [];
    const errors = result?.data?.errors || [];
    if (results.length === 0 && errors.length === 0) {
      if (error) {
        return (
          <div className="p-3 bg-red-50 border border-red-100 rounded-lg mt-2 animate-pulse">
            <p className="text-xs text-red-600 font-semibold flex items-center gap-2">
              <HiExclamationTriangle size={14} />
              {error}
            </p>
          </div>
        );
      }
      return null;
    }

    return (
      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
        {results.map((res, idx) => (
          <div
            key={`res-${idx}`}
            className="flex items-center gap-2 text-xs bg-slate-50/50 p-2 rounded-md border border-slate-100"
          >
            {res.success === false ? (
              <HiExclamationCircle size={14} className="text-red-500" />
            ) : (
              <HiCheckCircle size={14} className="text-green-500" />
            )}
            <div className="flex-1">
              <span
                className={`font-semibold capitalize ${res.success === false ? "text-red-600" : "text-slate-700"}`}
              >
                {res.platform}
              </span>
              <p
                className={`${res.success === false ? "text-red-400" : "text-slate-400"} text-xs font-medium leading-none mt-0.5`}
              >
                {res.error ||
                  res.message ||
                  (res.success !== false ? "Success" : "Failed")}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  }
}

// MAIN COMPONENT: PostsQueueNotification
class PostsQueueNotification extends Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this.state = {
      queueState: postsQueueManager.getQueue(),
      isOpen: false,
      notifications: [],
      activeTab: "tasks", // 'tasks' | 'notifications'
      unreadCount: 0,
      isRefreshing: false,
    };
    this.unsubscribe = null;
    this.pollInterval = null;
    this.unsubscribeScheduledPosts = null;
  }

  componentDidMount() {
    this._isMounted = true;
    this.unsubscribe = postsQueueManager.subscribe((updatedQueue) => {
      this.handleQueueUpdate(updatedQueue);
    });

    // Initial load
    this.loadQueue();
    this.refreshData();

    // L?ng nghe real-time scheduled post updates t? Cron Job
    this.setupScheduledPostListener();
  }

  setupScheduledPostListener = () => {
    // Import socketService dynamically to avoid circular deps
    import("@/shared/services/socketService").then(({ socketService }) => {
      const userId = localStorage.getItem("fb_user_id");
      if (userId) {
        socketService.connect(userId);
        this.unsubscribeScheduledPosts = socketService.onScheduledPostUpdate(
          (data) => {
            // Received scheduled post update

            // Add to notifications list immediately
            if (this._isMounted) {
              this.setState((prev) => ({
                notifications: [
                  {
                    id: Date.now(),
                    type: data.type,
                    message: data.message,
                    platform: data.platform,
                    accountName: data.accountName,
                    postId: data.postId,
                    createdAt: data.createdAt,
                    readAt: null,
                  },
                  ...prev.notifications,
                ],
                unreadCount: prev.unreadCount + 1,
              }));
            }

            // Optionally refresh full data from server
            this.fetchNotifications();
          },
        );
      }
    });
  };

  componentWillUnmount() {
    this._isMounted = false;
    if (this.unsubscribe) this.unsubscribe();
    if (this.unsubscribeScheduledPosts) this.unsubscribeScheduledPosts();
  }

  // Removed polling logic (componentDidUpdate, startPolling, resetPolling, getNextPollInterval, pollData)

  refreshData = async () => {
    if (this._isMounted) {
      this.setState({ isRefreshing: true });
    }
    await Promise.all([this.syncServerHistory(), this.fetchNotifications()]);
    if (this._isMounted) {
      this.setState({ isRefreshing: false });
    }
  };

  hasActiveTasks = (items) => {
    if (!Array.isArray(items)) return false;
    return items.some((item) =>
      ["pending", "uploading", "processing"].includes(item.status),
    );
  };

  handleQueueUpdate = (updatedQueue) => {
    const queue =
      updatedQueue && Array.isArray(updatedQueue.items)
        ? updatedQueue
        : postsQueueManager.getQueue();

    if (this._isMounted) {
      this.setState({ queueState: queue });
    }
  };

  syncServerHistory = async () => {
    // Delegate to Manager to ensure Single Source of Truth and avoid state conflicts
    await postsQueueManager.syncHistory();
  };

  loadQueue = () => {
    this.setState({ queueState: postsQueueManager.getQueue() });
  };

  checkQueueStatus = () => {
    const queue = postsQueueManager.getQueue();
    // Use queueState from state to compare or just update.
    // Optimization: only setState if needed, but let's keep it simple for now to fix crash.
    this.setState({ queueState: queue });
  };

  fetchNotifications = async () => {
    try {
      const response = await notificationsService.getUnread();
      // Handle the object structure returned by service
      const data = response.data || [];

      if (Array.isArray(data) && this._isMounted) {
        this.setState({
          notifications: data,
          unreadCount: data.filter((n) => !n.readAt).length,
        });
      }
    } catch (error) {
      logInfo("Failed to fetch notifications", error);
    }
  };

  handleDeleteNotification = async (id, e) => {
    if (e) e.stopPropagation();
    await notificationsService.delete(id);
    this.fetchNotifications();
  };

  handleMarkRead = async (id, e) => {
    if (e) e.stopPropagation();
    await notificationsService.markAsRead(id);
    this.fetchNotifications();
  };

  handleMarkAllRead = async () => {
    await notificationsService.markAllAsRead();
    this.fetchNotifications();
  };

  handleRemoveTask = async (id, e) => {
    if (e) e.stopPropagation();
    await postsQueueManager.removeFromQueue(id);
    // Sync again to make sure everything is consistent
    await postsQueueManager.syncHistory();
  };

  handleToggle = () => {
    this.setState((prevState) => ({ isOpen: !prevState.isOpen }));
    if (!this.state.isOpen) this.fetchNotifications();
  };

  handleClearAll = () => {
    postsQueueManager.clearCompleted();
  };

  getMediaType = (item) => {
    const urls = item.payload?.mediaUrls || [];
    if (urls.length > 1) return "carousel";
    if (urls.length === 1) {
      const url = typeof urls[0] === "string" ? urls[0] : urls[0]?.url;
      if (url && (url.match(/\.(mp4|mov|webm)/i) || url.includes("/video/")))
        return "video";
      return "image";
    }
    if (item.payload?.link) return "link";
    // No media - return text icon
    return "text";
  };

  getTitle = (item) => {
    if (item.type === "delete" || item.taskType === "delete")
      return "Removing post from schedule...";
    if (item.type === "edit" || item.taskType === "edit")
      return "Updating scheduled post content...";

    let content = item.payload?.message || item.payload?.content || "";

    // X? l� n?u content l� object { text: "..." } t? Facebook formatter
    if (typeof content === "object" && content !== null) {
      content = content.text || content.caption || content.message || "";
    }

    if (content.length > 30) return content.substring(0, 30) + "...";
    if (content) return content;
    if (item.payload?.isStory) return "New Story Project";
    if (item.payload?.isReel) return "New Reel Project";
    return "New Post Project";
  };

  getThumbnailUrl = (item) => {
    if (item.payload?.thumbnailUrl) return item.payload.thumbnailUrl;

    const firstMedia = item.payload?.mediaUrls?.[0];
    if (!firstMedia) return null;

    if (
      typeof firstMedia === "string" &&
      firstMedia.includes("cloudinary.com")
    ) {
      const isVideo =
        firstMedia.includes("/video/") ||
        firstMedia.match(/\.(mp4|mov|webm|avi|mkv)$/i);
      if (isVideo) {
        return firstMedia
          .replace("/video/upload/", "/video/upload/so_auto,w_80,h_80,c_fill/")
          .replace(/\.(mp4|mov|webm|avi|mkv)$/i, ".jpg");
      }
      return firstMedia.replace("/upload/", "/upload/w_80,h_80,c_fill/");
    }

    return typeof firstMedia === "string"
      ? firstMedia
      : firstMedia?.url || null;
  };

  handleReEdit = async (item) => {
    const { router } = this.props;

    // 1. Try to resolve Server ID
    let postId = null;

    // Check in result data first (highest priority)
    if (
      item.result?.data?.id &&
      String(item.result.data.id).startsWith("post_")
    ) {
      postId = item.result.data.id;
    } else if (
      item.result?.data?.data?.id &&
      String(item.result.data.data.id).startsWith("post_")
    ) {
      postId = item.result.data.data.id;
    }

    // Check in platformResults
    if (!postId && Array.isArray(item.platformResults)) {
      const withId = item.platformResults.find(
        (r) => r.dbPostId && String(r.dbPostId).startsWith("post_"),
      );
      if (withId) postId = withId.dbPostId;
    }

    // Fallback to payload identifiers (if they are real server IDs)
    if (!postId) {
      const pId = item.payload?.postId || item.payload?.id || item.postId;
      if (pId && String(pId).startsWith("post_")) postId = pId;
    }

    // 2. Determine base payload (Local vs Server)
    // NOTE: Task.originalPayload is now LEAN - only contains:
    // - accountIds, platformOverrides, platformOptions, scheduleTimes
    // Content and media must be fetched from serverPost below
    let payload = item._memoryPayload || item.payload || item.originalPayload;

    // 2.1 Fetch task payload if missing (for lean payload structure)
    if (!payload && item.id) {
      try {
        const fullTask = await postsService.getTaskStatus(item.id);
        if (fullTask && fullTask.originalPayload) {
          payload = fullTask.originalPayload;
        }
      } catch (error) {
        logInfo("Re-edit: Failed to fetch task payload", error);
      }
    }

    // 2.2 CRITICAL: Fetch Post entity for content/media (not in lean payload)
    if (postId) {
      try {
        const serverPost = await postsService.getPostById(postId);
        if (serverPost) {
          // Merge: serverPost has content/media, payload has account intent
          payload = { ...payload, ...serverPost.data };
        }
      } catch (error) {
        logInfo("Re-edit: Failed to fetch post from server", error);
      }
    }

    if (!payload) return;

    const accountIds = new Set();
    const failedAccountIds = new Set();

    // 1. Resolve accounts from results (Source of truth for what happened)
    if (Array.isArray(item.platformResults)) {
      item.platformResults.forEach((r) => {
        if (r.accountId) {
          accountIds.add(r.accountId);
          if (r.status === "failed" || r.error)
            failedAccountIds.add(r.accountId);
        }
      });
    }

    // 2. Fallback to payload identifiers (Initial intent)
    if (accountIds.size === 0) {
      if (Array.isArray(payload.socialAccountIds))
        payload.socialAccountIds.forEach((id) => accountIds.add(id));
      if (Array.isArray(payload.targetAccountIds))
        payload.targetAccountIds.forEach((id) => accountIds.add(id));
    }

    // RE-EDIT STRATEGY: Resolve content and media from multiple sources
    // This supports the LEAN structure where payload doesn't duplicate root data
    const postText = payload.content || payload.message || payload.text || "";
    const postTitle = payload.title || payload.reelTitle || "";

    // Support reconstructing media from the root 'media' field if payload.mediaUrls is gone
    const allMedia =
      Array.isArray(payload.mediaUrls) && payload.mediaUrls.length > 0
        ? payload.mediaUrls.map((m) =>
            typeof m === "string"
              ? {
                  url: m,
                  type: m.match(/\.(mp4|mov|avi|webm)$/i) ? "video" : "image",
                }
              : m,
          )
        : (payload.media || []).map((m) => ({
            url: m.url,
            type:
              m.type ||
              (m.url?.match(/\.(mp4|mov|avi|webm)$/i) ? "video" : "image"),
            thumbnail: m.thumbnailUrl || m.url,
          }));

    // Decide which accounts to activate (failed only or all)
    const finalAccountIds =
      failedAccountIds.size > 0
        ? Array.from(failedAccountIds)
        : Array.from(accountIds);

    const draft = {
      id: postId || payload.postId || item.id,
      text: postText,
      content: postText,
      title: postTitle,
      reelTitle: postTitle,
      type: payload.type || "post",
      isReel: !!(payload.type === "reel" || payload.isReel),
      isStory: !!(payload.type === "story" || payload.isStory),
      media: allMedia,
      socialAccountIds: finalAccountIds,
      tiktokOptions: payload.tiktokOptions || {},
      platformOverrides: payload.platformOverrides || [],
    };

    if (router && router.navigate) {
      router.navigate("/calendar", { state: { editDraft: draft } });
      this.setState({ isOpen: false });
    }
  };

  render() {
    const { queueState, isOpen } = this.state;
    const items = queueState.items || [];

    const activeItems = items.filter((item) =>
      ["pending", "uploading", "processing"].includes(item.status),
    );
    const otherItems = items.filter(
      (item) => !["pending", "uploading", "processing"].includes(item.status),
    );

    const failedCount = items.filter(
      (item) =>
        item.status === "error" ||
        item.status === "failed" ||
        item.status === "partial",
    ).length;
    const completedCount = items.filter(
      (item) => item.status === "success",
    ).length;

    return (
      <div className="relative">
        <button
          onClick={this.handleToggle}
          className={`relative p-2 transition-all duration-200 ${isOpen ? "text-black" : "text-slate-400 hover:text-black"}`}
        >
          <HiBell size={20} />
          {activeItems.length > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 rounded-full border border-white"></span>
          )}
          {failedCount > 0 && activeItems.length === 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 rounded-full border border-white"></span>
          )}
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-[340px] bg-white border border-slate-200 shadow-2xl z-[100] animate-in fade-in slide-in-from-top-2 duration-200 rounded-lg">
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-black">
                  Publish Queue
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    this.refreshData();
                  }}
                  disabled={this.state.isRefreshing}
                  className={`text-slate-400 hover:text-black transition-colors ${this.state.isRefreshing ? "animate-spin" : ""}`}
                  title="Reload"
                >
                  <HiArrowPath size={12} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Tabs */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg">
                  <button
                    onClick={() => this.setState({ activeTab: "tasks" })}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-all ${this.state.activeTab === "tasks" ? "bg-white text-black shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    Tasks {activeItems.length > 0 && `(${activeItems.length})`}
                  </button>
                  <button
                    onClick={() =>
                      this.setState({ activeTab: "notifications" })
                    }
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-all ${this.state.activeTab === "notifications" ? "bg-white text-black shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                  >
                    Alerts{" "}
                    {this.state.unreadCount > 0 &&
                      `(${this.state.unreadCount})`}
                  </button>
                </div>
              </div>
            </div>

            {/* Content List */}
            <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-white">
              <div className="divide-y divide-slate-50">
                {/* TAB: TASKS */}
                {this.state.activeTab === "tasks" && (
                  <>
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
                      <span className="text-xs font-medium text-slate-400">
                        Active Queue
                      </span>
                      {(failedCount > 0 || completedCount > 0) && (
                        <button
                          onClick={this.handleClearAll}
                          className="text-xs font-medium text-slate-400 hover:text-black hover:underline transition-all"
                        >
                          Clear Done
                        </button>
                      )}
                    </div>

                    {/* Active Items */}
                    {activeItems.map((item) => {
                      const progress = item.progress || 0;
                      return (
                        <div
                          key={item.id}
                          className="p-4 bg-white border-b border-slate-50 relative overflow-hidden group/item"
                        >
                          {/* Progress Bar Background */}
                          <div
                            className="absolute bottom-0 left-0 h-0.5 bg-blue-500 transition-all duration-300 z-10"
                            style={{ width: `${progress}%` }}
                          ></div>

                          <div className="flex justify-between items-start mb-1.5 relative z-20 pr-6">
                            <span className="text-xs font-semibold text-black truncate flex-1">
                              {this.getTitle(item)}
                            </span>
                            <span className="text-xs font-semibold text-blue-600 shrink-0 ml-2">
                              {progress}%
                            </span>
                          </div>

                          <div className="mt-1 flex justify-between text-xs font-medium text-slate-400 relative z-20">
                            <span className="animate-pulse">
                              {item.statusText || "Processing..."}
                            </span>
                          </div>

                          {/* Dismiss/Cancel Button for Active items */}
                          <button
                            onClick={(e) => this.handleRemoveTask(item.id, e)}
                            className="absolute top-4 right-4 opacity-0 group-hover/item:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all rounded-full hover:bg-red-50 z-30"
                            title="Cancel / Remove"
                          >
                            <HiXMark size={14} />
                          </button>
                        </div>
                      );
                    })}

                    {/* Finished Items */}
                    {otherItems.map((item) => {
                      let isFailed =
                        item.status === "error" || item.status === "failed";
                      let isPartial = item.status === "partial";

                      // Resolve platform results for details
                      let platformResults = item.platformResults;
                      if (
                        (!platformResults || platformResults.length === 0) &&
                        item.result?.data?.results
                      ) {
                        platformResults = item.result.data.results;
                      }
                      const hasV2Results =
                        Array.isArray(platformResults) &&
                        platformResults.length > 0;

                      // Calculate partial status based on results if general status isn't precise
                      if (
                        hasV2Results &&
                        !isFailed &&
                        !isPartial &&
                        item.status === "success"
                      ) {
                        const fails = platformResults.filter(
                          (r) => !r.success,
                        ).length;
                        if (fails > 0) isPartial = true;
                      }

                      return (
                        <div
                          key={item.id}
                          className="p-4 hover:bg-slate-50 transition-colors group/item border-b border-slate-50 relative"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-1 flex-shrink-0">
                              {isFailed ? (
                                <div className="bg-red-50 text-red-600 p-1 rounded-md">
                                  <HiExclamationCircle size={14} />
                                </div>
                              ) : isPartial ? (
                                <div className="bg-amber-50 text-amber-600 p-1 rounded-md">
                                  <HiExclamationTriangle size={14} />
                                </div>
                              ) : (
                                <div className="bg-green-50 text-green-600 p-1 rounded-md">
                                  <HiCheckCircle size={14} />
                                </div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-black truncate leading-tight">
                                {this.getTitle(item)}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 mb-1.5">
                                <span className="text-xs font-medium text-slate-300">
                                  {new Date(item.createdAt).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" },
                                  )}
                                </span>
                              </div>

                              {/* Detailed Breakdown */}
                              {hasV2Results ? (
                                <PlatformResultsDetails
                                  platformResults={platformResults}
                                />
                              ) : (
                                <span
                                  className={`text-xs font-medium ${isFailed ? "text-red-600" : "text-green-600"}`}
                                >
                                  {isFailed
                                    ? "Failed"
                                    : "Completed Successfully"}
                                </span>
                              )}

                              {/* Action Buttons */}
                              {(isFailed || isPartial) && (
                                <div className="mt-3 flex gap-2 animate-in fade-in slide-in-from-top-1">
                                  <button
                                    onClick={() =>
                                      postsQueueManager.retryItem(item.id)
                                    }
                                    className="flex items-center gap-1 text-xs font-medium bg-slate-900 text-white px-2.5 py-1.5 rounded-md shadow-sm hover:bg-slate-800 transition-colors"
                                  >
                                    <HiArrowPath size={10} /> RETRY
                                  </button>
                                  <button
                                    onClick={() => this.handleReEdit(item)}
                                    className="flex items-center gap-1 text-xs font-medium border border-slate-200 bg-white text-black px-2.5 py-1.5 rounded-md hover:bg-slate-50 transition-colors"
                                  >
                                    <HiPencil size={10} /> EDIT
                                  </button>
                                  <button
                                    onClick={() =>
                                      postsQueueManager.removeFromQueue(item.id)
                                    }
                                    className="text-xs font-medium text-slate-400 hover:text-red-600 px-2 py-1.5 ml-auto"
                                  >
                                    DISMISS
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Dismiss Button for Finished items */}
                          <button
                            onClick={(e) => this.handleRemoveTask(item.id, e)}
                            className="absolute top-4 right-4 opacity-0 group-hover/item:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all rounded-full hover:bg-red-50"
                            title="Dismiss"
                          >
                            <HiXMark size={14} />
                          </button>
                        </div>
                      );
                    })}

                    {items.length === 0 && (
                      <div className="py-16 text-center opacity-40">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <HiBell className="text-slate-300" size={20} />
                        </div>
                        <span className="text-xs font-medium text-slate-400">
                          Queue is Empty
                        </span>
                      </div>
                    )}
                  </>
                )}

                {/* TAB: NOTIFICATIONS */}
                {this.state.activeTab === "notifications" && (
                  <>
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-100">
                      <span className="text-xs font-medium text-slate-400">
                        Recent Alerts
                      </span>
                      {this.state.notifications.length > 0 && (
                        <button
                          onClick={this.handleMarkAllRead}
                          className="text-xs font-medium text-slate-400 hover:text-black hover:underline"
                        >
                          Read All
                        </button>
                      )}
                    </div>
                    {this.state.notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-4 hover:bg-slate-50 border-b border-slate-50 transition-colors group/item relative ${!notif.readAt ? "bg-slate-50" : ""}`}
                        onClick={() => this.handleMarkRead(notif.id)}
                      >
                        <div className="flex items-start gap-3 pr-6">
                          <div
                            className={`mt-0.5 ${notif.type === "error" ? "text-red-600" : "text-black"}`}
                          >
                            <div className="w-1.5 h-1.5 rounded-full bg-current" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-black leading-tight mb-1 truncate">
                              {notif.title || "Notification"}
                            </p>
                            <p className="text-xs text-slate-500 leading-relaxed font-medium line-clamp-2">
                              {notif.message}
                            </p>
                            <span className="text-[10px] font-medium text-slate-300 mt-1 block">
                              {notif.createdAt &&
                                new Date(
                                  notif.createdAt instanceof Date
                                    ? notif.createdAt
                                    : notif.createdAt._seconds
                                      ? notif.createdAt._seconds * 1000
                                      : notif.createdAt,
                                ).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Single Dismiss Button */}
                        <button
                          onClick={(e) =>
                            this.handleDeleteNotification(notif.id, e)
                          }
                          className="absolute top-4 right-4 opacity-0 group-hover/item:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all rounded-full hover:bg-red-50"
                          title="Dismiss"
                        >
                          <HiXMark size={14} />
                        </button>
                      </div>
                    ))}
                    {this.state.notifications.length === 0 && (
                      <div className="py-12 text-center opacity-40">
                        <span className="text-xs font-medium text-slate-400">
                          No Alerts
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
}

const PostsQueueNotificationWithRouter = (props) => {
  const navigate = useNavigate();
  return <PostsQueueNotification {...props} router={{ navigate }} />;
};

export default PostsQueueNotificationWithRouter;
