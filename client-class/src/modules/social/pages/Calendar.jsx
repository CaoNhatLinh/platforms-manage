import React, { Component } from "react";
import CalendarGrid from "@/modules/social/features/planner/components/CalendarGrid";
import { HiXMark, HiArrowPath } from "react-icons/hi2";
import Composer from "@/modules/social/features/posts/components/Composer";
import { getConnectedAccounts } from "@/modules/social/features/accounts/services/accountService";
import { withUser, withRouter } from "@/shared/hoc";
import { PostsFilter, SearchInput } from "@/shared/components/Filter";
import CreatePostButton from "@/shared/components/post/CreatePostButton";

import { toast } from "react-hot-toast";
import { scheduleGroupsService } from "@/shared/services/scheduleGroupsService";
import { postsService } from "@/shared/services/postsService";
import { logError } from "@/shared/utils/logger";

class Calendar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isCreatePostModalOpen: false,
      isStoryComposerOpen: false,
      socialAccounts: [],
      initialIsReel: false,
      initialIsStory: false,
      initialPost: null,
      initialScheduleDate: null,
      // Filter state - lifted from CalendarGrid
      filterAccountIds: [],
      filterPlatform: "",
      searchQuery: "",
      isSyncing: false,
    };
    this.calendarRef = React.createRef();
  }

  componentDidMount() {
    this.fetchPages();
    this.checkReEditNavigation();
  }

  componentDidUpdate(prevProps) {
    // ✅ GUARD: Prevent fetch during loading
    const isLoading = this.state.isLoading || this.state.isSyncing;

    // User changed → refetch (with loading guard)
    if (prevProps.user !== this.props.user && !isLoading) {
      this.fetchPages();
    }

    // Check router location change for Re-edit trigger
    // Priority: props.location (from withRouter) -> props.router.location (legacy/other HOC)
    const prevLoc = prevProps.location || prevProps.router?.location;
    const currLoc = this.props.location || this.props.router?.location;

    if (currLoc !== prevLoc) {
      this.checkReEditNavigation();
    }
  }

  checkReEditNavigation = () => {
    const location = this.props.router?.location || this.props.location;

    // Kiểm tra kỹ state trước khi truy cập
    if (!location?.state || typeof location.state !== "object") return;

    const draft = location.state.editDraft;
    if (!draft) return;

    // Clear state immediately to avoid re-triggering on refresh/updates
    if (window.history.replaceState) {
      const newState = { ...window.history.state };
      delete newState.editDraft;
      // Cũng cần xóa trong location.state
      delete location.state.editDraft;
      window.history.replaceState(newState, document.title);
    }

    // Normalization
    if (!draft.socialAccountIds && draft.accounts) {
      draft.socialAccountIds = draft.accounts.map((a) => a.id);
    }

    // Flag as Re-Edit (Clone) so Composer treats it as new post (not Edit Mode)
    draft.isReEdit = true;

    this.handleEditPost(draft);
  };

  componentWillUnmount() {
    // Cleanup nếu cần
  }

  fetchPages = async () => {
    const { user } = this.props;
    if (user) {
      try {
        const result = await getConnectedAccounts();
        let socialAccounts = result.data || [];

        this.setState({ socialAccounts });
      } catch (error) {
        logError("Failed to fetch social accounts for composer", error);
      }
    }
  };

  toggleCreatePostModal = (isOpen, isReel = false, scheduleDate = null) => {
    this.setState({
      isCreatePostModalOpen: isOpen,
      initialIsReel: isReel,
      isDropdownOpen: false,
      initialPost: isOpen ? this.state.initialPost : null,
      initialScheduleDate: scheduleDate,
    });
    if (!isOpen) {
      this.setState({ initialPost: null, initialScheduleDate: null });
    }
  };

  toggleStoryComposer = (isOpen) => {
    this.setState({
      isStoryComposerOpen: isOpen,
      isDropdownOpen: false,
    });
  };

  handleEditPost = async (post) => {
    if (post.mode === "group") {
      try {
        // Show loading toast or indicator if needed
        const group = await scheduleGroupsService.getGroup(post.groupId);

        // Map Group data to Composer initialPost structure
        const initialPost = {
          text: group.content,
          media: (group.mediaUrls || []).map((url) => ({
            url,
            // Simple heuristic or default to image.
            // Improvements: Use file extension check or metadata if available in group
            type: url.match(/\.(mp4|mov|webm)$/i) ? "video" : "image",
          })),
          scheduleTimes: group.scheduleTimes,
          socialAccountIds: group.accountIds,

          // Group Edit Context
          isGroupEdit: true,
          groupId: group.id,
          groupVersion: group.version,

          status: "SCHEDULED", // Treat as scheduled for editing purposes
        };

        this.setState({
          initialPost,
          isCreatePostModalOpen: true,
          isStoryComposerOpen: false,
          initialIsReel: false, // Assuming groups are standard posts for now
          initialIsStory: false,
        });
      } catch (error) {
        logError("Failed to load group for editing", error);
        toast.error("Failed to load group details");
      }
      return;
    }

    const isStory = post.isStory || post.type === "story";
    const initialPost = {
      ...post,
      socialAccountIds:
        post.socialAccountIds || (post.account ? [post.account.id] : []),
    };

    if (isStory) {
      this.setState({
        initialPost,
        isStoryComposerOpen: true,
        isCreatePostModalOpen: false,
        initialIsStory: true,
        initialIsReel: false,
      });
    } else {
      this.setState({
        initialPost,
        isCreatePostModalOpen: true,
        isStoryComposerOpen: false,
        initialIsReel: post.isReel || post.type === "reel" || false,
        initialIsStory: false,
      });
    }
  };

  handlePostCreated = () => {
    this.toggleCreatePostModal(false);
    if (this.calendarRef.current) {
      this.calendarRef.current.fetchPosts();
    }
  };

  handleQuickSchedule = (date, type = "post") => {
    const scheduleDate = new Date(date);
    scheduleDate.setHours(9, 0, 0, 0);
    const now = new Date();
    if (scheduleDate <= now) {
      scheduleDate.setTime(now.getTime() + 15 * 60 * 1000);
    }
    if (type === "story") {
      this.setState({
        isStoryComposerOpen: true,
        initialScheduleDate: scheduleDate,
      });
    } else if (type === "reel") {
      this.toggleCreatePostModal(true, true, scheduleDate);
    } else {
      this.toggleCreatePostModal(true, false, scheduleDate);
    }
  };

  // Filter handlers
  handleFilterApply = ({ accountIds, platform }) => {
    this.setState(
      {
        filterAccountIds: accountIds || [],
        filterPlatform: platform || "",
      },
      () => {
        // Trigger CalendarGrid to reload with new filters
        if (this.calendarRef.current) {
          this.calendarRef.current.applyFilters({
            accountIds: this.state.filterAccountIds,
            platform: this.state.filterPlatform,
            search: this.state.searchQuery,
          });
        }
      },
    );
  };

  handleSearchSubmit = () => {
    if (this.calendarRef.current) {
      this.calendarRef.current.applyFilters({
        accountIds: this.state.filterAccountIds,
        platform: this.state.filterPlatform,
        search: this.state.searchQuery,
      });
    }
  };

  clearFilters = () => {
    this.setState(
      {
        filterAccountIds: [],
        filterPlatform: "",
        searchQuery: "",
      },
      () => {
        if (this.calendarRef.current) {
          this.calendarRef.current.applyFilters({
            accountIds: [],
            platform: "",
            search: "",
          });
        }
      },
    );
  };

  handleSyncStories = async () => {
    this.setState({ isSyncing: true });

    try {
      const result = await postsService.syncStories();

      if (!result?.success) {
        throw new Error(result?.message || "Failed to sync stories");
      }

      const { totalStories, activeStories, expiredStories, deletedStories } =
        result.data;

      if (expiredStories > 0 || deletedStories > 0) {
        toast.success(
          `Synced ${totalStories} stories: ${activeStories} active, ${expiredStories} deleted`,
          { duration: 5000 },
        );

        // Refresh calendar
        if (this.calendarRef.current) {
          this.calendarRef.current.fetchPosts();
        }
      } else {
        toast.success(
          `All ${totalStories} stories are in sync [Icon:CheckCircle]`,
        );
      }
    } catch (error) {
      logError("Sync stories error", error);
      toast.error(error.message || "Failed to sync stories");
    } finally {
      this.setState({ isSyncing: false });
    }
  };

  render() {
    const {
      isCreatePostModalOpen,
      isStoryComposerOpen,
      socialAccounts,
      initialIsReel,
      initialPost,
      initialScheduleDate,
      filterAccountIds,
      filterPlatform,
      searchQuery,
    } = this.state;
    const hasActiveFilters =
      filterAccountIds.length > 0 || filterPlatform || searchQuery;

    return (
      <div className="w-full flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Calendar
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Schedule and manage your content calendar.
            </p>
          </div>
          <CreatePostButton
            onCreatePost={() => this.toggleCreatePostModal(true)}
            onCreateStory={() => this.toggleStoryComposer(true)}
            onCreateReel={() => this.toggleCreatePostModal(true, true)}
          />
        </div>

        {/* Filter Bar - Above Calendar */}
        <div className="bg-[var(--color-surface)] p-4 rounded-[var(--radius-xl)] shadow-sm border border-[var(--color-border)] flex flex-wrap items-center gap-4">
          <SearchInput
            value={searchQuery}
            onChange={(value) => this.setState({ searchQuery: value })}
            onSubmit={this.handleSearchSubmit}
            placeholder="Search posts..."
            className="w-64"
          />

          <div className="h-8 w-px bg-[var(--color-border)] hidden sm:block"></div>

          <PostsFilter
            accounts={socialAccounts}
            selectedAccountIds={filterAccountIds}
            selectedPlatform={filterPlatform}
            onApply={this.handleFilterApply}
            buttonLabel="Filter"
          />

          {hasActiveFilters && (
            <button
              onClick={this.clearFilters}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] bg-[var(--color-secondary)] hover:bg-[var(--color-border)] rounded-[var(--radius-md)] transition-colors border border-[var(--color-border)]"
            >
              <HiXMark size={16} />
              Clear
            </button>
          )}

          {/* Sync Stories Button */}
          <button
            onClick={this.handleSyncStories}
            disabled={this.state.isSyncing}
            className="ml-auto flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] bg-[var(--color-secondary)] hover:bg-[var(--color-border)] rounded-[var(--radius-md)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-[var(--color-border)]"
            title="Sync stories from Facebook/Instagram"
          >
            <HiArrowPath
              size={16}
              className={this.state.isSyncing ? "animate-spin" : ""}
            />
            {this.state.isSyncing ? "Syncing..." : "Sync Stories"}
          </button>
        </div>

        <div className="flex-1 bg-[var(--color-surface)] rounded-[var(--radius-xl)] shadow-sm border border-[var(--color-border)] overflow-hidden">
          <CalendarGrid
            ref={this.calendarRef}
            accounts={socialAccounts}
            onEditPost={this.handleEditPost}
            onQuickSchedule={this.handleQuickSchedule}
            filterAccountIds={filterAccountIds}
            filterPlatform={filterPlatform}
            searchQuery={searchQuery}
          />
        </div>
        {isCreatePostModalOpen && (
          <Composer
            socialAccounts={socialAccounts || []}
            onClose={() => this.toggleCreatePostModal(false)}
            onPostCreated={this.handlePostCreated}
            initialIsReel={initialIsReel}
            initialPost={initialPost}
            initialScheduleDate={initialScheduleDate}
          />
        )}
        {isStoryComposerOpen && (
          <Composer
            socialAccounts={socialAccounts || []}
            onClose={() => this.toggleStoryComposer(false)}
            onPostCreated={this.handlePostCreated}
            initialIsStory={true}
            initialPost={initialPost}
            initialScheduleDate={initialScheduleDate}
          />
        )}
      </div>
    );
  }
}

const EnhancedCalendar = withRouter(withUser(Calendar));
export default EnhancedCalendar;
