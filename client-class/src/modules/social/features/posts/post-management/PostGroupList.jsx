import React, { Component } from "react";

import { format } from "date-fns";
import { DATE_FORMATS } from '../../../constants/dateFormats';
import { toast } from "react-hot-toast";
import {
  HiChevronDown,
  HiChevronRight,
  HiPause,
  HiPencilSquare,
  HiPlay,
  HiTrash,
  HiUserGroup,
} from "react-icons/hi2";

import PlatformBadge from "../../shared/badges/PlatformBadge";
import PostRow from "../post/components/items/PostRow";
import { scheduleGroupsService } from "../../../services/scheduleGroupsService";
import { truncateText } from "../../../utils/formatters";

/**
 * PostGroupList
 * Responsibility: Rendering grouped + ungrouped posts,
 * schedule group expand/collapse, pause/resume/edit/delete groups.
 *
 * Props:
 *  - posts, accounts, activeTab, selectedPostIds, shouldIncludeStats, publishNowLoading
 *  - postRowHandlers: { onPostRowClick, onSelectPostClick, onEditPostClick, onDeletePostClick,
 *      onDuplicatePostClick, onOpenDetailClick, onSingleRetryClick, onApprovePostClick,
 *      onRejectPostClick, onRequestRevisionClick, onReschedulePostClick, onPublishNowClick }
 *  - onRefresh, onOpenGroupEdit
 *  - setLoaderRef, isLoadingMore
 */
class PostGroupList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      expandedGroups: new Set(),
      isGroupActionLoading: null,
    };
  }

  // ── Group data helpers ──

  groupPostsByGroupId = () => {
    const { posts } = this.props;
    const groups = {};
    const ungrouped = [];

    for (const post of posts) {
      if (post.groupId) {
        if (!groups[post.groupId]) {
          groups[post.groupId] = {
            posts: [],
            platform: post.platform,
            content: post.content,
            firstScheduledTime: post.scheduledTime,
            status: "active",
          };
        }
        groups[post.groupId].posts.push(post);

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

  // ── Group UI handlers ──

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

  handleToggleGroupExpandClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    this.toggleGroupExpand(groupId);
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  // ── Group action handlers ──

  handlePauseResumeGroup = async (groupId, currentStatus) => {
    this.setState({ isGroupActionLoading: groupId });
    try {
      if (currentStatus === "paused") {
        const result = await scheduleGroupsService.resumeGroup(groupId);
        toast.success(`Group resumed (${result.postsResumed || 0} posts)`);
      } else {
        const result = await scheduleGroupsService.pauseGroup(groupId);
        toast.success(`Group paused (${result.postsPaused || 0} posts)`);
      }
      if (this.props.onRefresh) this.props.onRefresh();
    } catch (err) {
      toast.error(err.message || "Failed to pause/resume group");
    } finally {
      this.setState({ isGroupActionLoading: null });
    }
  };

  handlePauseResumeGroupClick = (e) => {
    const { groupId, groupStatus } = e.currentTarget.dataset;
    this.handlePauseResumeGroup(groupId, groupStatus);
  };

  handleOpenGroupEditClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    if (this.props.onOpenGroupEdit) this.props.onOpenGroupEdit(groupId);
  };

  handleDeleteGroup = async (groupId) => {
    if (
      !window.confirm(
        "Delete this group? All scheduled posts in this group will be deleted.",
      )
    ) {
      return;
    }
    this.setState({ isGroupActionLoading: groupId });
    try {
      await scheduleGroupsService.deleteGroup(groupId);
      toast.success("Group deleted");
      if (this.props.onRefresh) this.props.onRefresh();
    } catch (err) {
      toast.error(err.message || "Failed to delete group");
    } finally {
      this.setState({ isGroupActionLoading: null });
    }
  };

  handleDeleteGroupClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    this.handleDeleteGroup(groupId);
  };

  // ── Platform icon helper ──

  getPlatformIcon = (platform) => {
    return (
      <PlatformBadge
        platform={platform}
        className="w-4 h-4"
        showBackground={false}
      />
    );
  };

  // ── PostRow renderer ──

  renderPostRow = (post) => {
    const { activeTab, selectedPostIds, shouldIncludeStats, publishNowLoading, accounts, postRowHandlers } = this.props;
    return (
      <PostRow
        key={post.id}
        post={post}
        activeTab={activeTab}
        selectedPostIds={selectedPostIds}
        shouldIncludeStats={shouldIncludeStats}
        publishNowLoading={publishNowLoading}
        accounts={accounts}
        onPostRowClick={postRowHandlers.onPostRowClick}
        onSelectPostClick={postRowHandlers.onSelectPostClick}
        onEditPostClick={postRowHandlers.onEditPostClick}
        onDeletePostClick={postRowHandlers.onDeletePostClick}
        onDuplicatePostClick={postRowHandlers.onDuplicatePostClick}
        onOpenDetailClick={postRowHandlers.onOpenDetailClick}
        onSingleRetryClick={postRowHandlers.onSingleRetryClick}
        onApprovePostClick={postRowHandlers.onApprovePostClick}
        onRejectPostClick={postRowHandlers.onRejectPostClick}
        onRequestRevisionClick={postRowHandlers.onRequestRevisionClick}
        onReschedulePostClick={postRowHandlers.onReschedulePostClick}
        onPublishNowClick={postRowHandlers.onPublishNowClick}
      />
    );
  };

  // ── Main render ──

  render() {
    const { activeTab } = this.props;
    const { expandedGroups, isGroupActionLoading } = this.state;
    const { ungrouped, groups } = this.groupPostsByGroupId();
    const elements = [];

    const groupStatusColors = {
      active: "bg-green-100 text-green-700 border-green-200",
      paused: "bg-yellow-100 text-yellow-700 border-yellow-200",
      partial: "bg-orange-100 text-orange-700 border-orange-200",
      completed: "bg-slate-100 text-slate-500 border-slate-200",
    };

    if (activeTab === "queued") {
      for (const [groupId, groupInfo] of Object.entries(groups)) {
        const isExpanded = expandedGroups.has(groupId);
        const isLoading = isGroupActionLoading === groupId;
        const postCount = groupInfo.posts.length;

        elements.push(
          <div
            key={`group_${groupId}`}
            className="bg-slate-50 border-b border-slate-100"
          >
            <div
              className="flex items-center gap-4 px-6 py-4 hover:bg-slate-100/50 cursor-pointer transition-colors"
              data-group-id={groupId}
              onClick={this.handleToggleGroupExpandClick}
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

              <div className="text-right mr-4">
                <div className="text-xs font-medium text-slate-700">
                  {groupInfo.firstScheduledTime &&
                    format(
                      new Date(groupInfo.firstScheduledTime),
                      DATE_FORMATS.SHORT_DATETIME,
                    )}
                </div>
                <div className="text-xs text-slate-400">
                  First of {postCount} schedules
                </div>
              </div>

              <div
                className="flex items-center gap-1"
                onClick={this.handleStopPropagation}
              >
                {groupInfo.status !== "completed" && (
                  <button
                    data-group-id={groupId}
                    data-group-status={groupInfo.status}
                    onClick={this.handlePauseResumeGroupClick}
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
                  data-group-id={groupId}
                  onClick={this.handleOpenGroupEditClick}
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                  title="Edit Group"
                >
                  <HiPencilSquare className="w-4 h-4" />
                </button>
                <button
                  data-group-id={groupId}
                  onClick={this.handleDeleteGroupClick}
                  disabled={isLoading}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  title="Delete Group"
                >
                  <HiTrash className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isExpanded && (
              <div className="bg-slate-50/50 border-l-4 border-l-blue-300">
                {groupInfo.posts.map((post) => this.renderPostRow(post, true))}
              </div>
            )}
          </div>,
        );
      }
    } else {
      for (const groupInfo of Object.values(groups)) {
        for (const post of groupInfo.posts) {
          elements.push(this.renderPostRow(post));
        }
      }
    }

    for (const post of ungrouped) {
      elements.push(this.renderPostRow(post));
    }

    return <>{elements}</>;
  }
}

export default PostGroupList;
