import React, { Component, createRef } from "react";

import {
  HiArrowPath,
  HiArrowTopRightOnSquare,
  HiEllipsisHorizontal,
  HiPencil,
  HiRectangleStack,
  HiTrash,
  HiXMark,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";

import ConfirmModal from "../../../../shared/modals/ConfirmModal";
import MediaLightbox from "../../../../shared/modals/MediaLightbox";
import PostHeader from "../../../post/card/PostHeader";
import { detectPostType } from "../../../../../constants/apiLimitations";
import PostPreviewContainer from "../../../preview/PostPreviewContainer";
import { postsService } from "../../../../../services/postsService";
import { logError } from "../../../../../utils/logger";

import GroupQuickScheduleModal from "../quick-schedule/GroupQuickScheduleModal";
import { PostActionsMenu } from "./PlannerPostActionsMenu";
import { PostOverview } from "../preview/PostOverview";
import { RescheduleModal } from "./PlannerRescheduleModal";

const MENU_WIDTH = 220;
const MENU_GAP = 8;

class PostDetailModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: false,
      fullPost: null,
      error: null,
      showEditDateModal: false,
      showActionsMenu: false,
      showDeleteConfirm: false,
      activeMediaIndex: 0,
      lightboxOpen: false,
      rescheduleLoading: false,
      publishNowLoading: false,
      moveToDraftLoading: false,
      pauseResumeLoading: false,
      showEditOptionsModal: false,
      showQuickScheduleModal: false,
      menuPosition: { top: 0, left: 0 },
    };
    this.actionsButtonRef = createRef();
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.isOpen &&
      this.props.post &&
      (!prevProps.isOpen || prevProps.post?.id !== this.props.post.id)
    ) {
      this.fetchPostDetails(this.props.post.id);
    }
  }

  fetchPostDetails = async (postId) => {
    if (!postId) return;

    const isDifferentPost = this.state.fullPost?.id !== postId;
    this.setState({
      loading: true,
      error: null,
      fullPost: isDifferentPost ? null : this.state.fullPost,
    });

    try {
      const data = await postsService.getPostById(postId);
      this.setState({ fullPost: data.data, loading: false });
    } catch (err) {
      logError("Error", err);
      this.setState({ error: "Failed to load post details", loading: false });
    }
  };

  handleEditChoice = (mode) => {
    const displayPost = this.state.fullPost || this.props.post;
    const isPublished =
      displayPost.status !== "scheduled" && displayPost.status !== "SCHEDULED";
    this.setState({ showEditOptionsModal: false });
    this.props.onEdit &&
      this.props.onEdit({ ...displayPost, isPublished, mode });
  };

  handleReschedule = async (newDate) => {
    const displayPost = this.state.fullPost || this.props.post;
    this.setState({ rescheduleLoading: true });
    try {
      await postsService.updatePostSchedule(
        displayPost.id,
        newDate.toISOString(),
      );
      toast.success("Post rescheduled successfully");
      this.setState({ showEditDateModal: false });
      this.props.onRefresh && this.props.onRefresh();
      this.props.onClose && this.props.onClose();
    } catch (error) {
      toast.error(error.message || "Failed to reschedule");
    } finally {
      this.setState({ rescheduleLoading: false });
    }
  };

  handlePublishNow = async () => {
    const displayPost = this.state.fullPost || this.props.post;
    this.setState({ publishNowLoading: true });
    try {
      await postsService.publishNow(displayPost.id);
      toast.success("Post is being published");
      this.setState({ showActionsMenu: false });
      this.props.onRefresh && this.props.onRefresh();
      this.props.onClose && this.props.onClose();
    } catch (error) {
      toast.error(error.message || "Failed to publish");
    } finally {
      this.setState({ publishNowLoading: false });
    }
  };

  handlePauseResume = async () => {
    const displayPost = this.state.fullPost || this.props.post;
    const isPaused = displayPost.status?.toLowerCase() === "paused";
    this.setState({ pauseResumeLoading: true });
    try {
      if (isPaused) {
        await postsService.resumePost(displayPost.id);
        toast.success("Post resumed");
      } else {
        await postsService.pausePost(displayPost.id);
        toast.success("Post paused");
      }
      this.setState({ showActionsMenu: false });
      this.props.onRefresh && this.props.onRefresh();
      this.props.onClose && this.props.onClose();
    } catch (error) {
      toast.error(error.message || "Failed to update post status");
    } finally {
      this.setState({ pauseResumeLoading: false });
    }
  };

  handleMoveToDraft = async () => {
    const displayPost = this.state.fullPost || this.props.post;
    this.setState({ moveToDraftLoading: true });
    try {
      await postsService.moveToDraft(displayPost.id);
      toast.success("Post moved to drafts");
      this.setState({ showActionsMenu: false });
      this.props.onRefresh && this.props.onRefresh();
      this.props.onClose && this.props.onClose();
    } catch (error) {
      toast.error(error.message || "Failed to move to draft");
    } finally {
      this.setState({ moveToDraftLoading: false });
    }
  };

  openLightbox = (index = 0) =>
    this.setState({ lightboxOpen: true, activeMediaIndex: index });
  closeLightbox = () => this.setState({ lightboxOpen: false });

  handleCloseQuickScheduleModal = () => {
    this.setState({ showQuickScheduleModal: false });
  };

  handleOpenQuickScheduleModal = () => {
    this.setState({ showQuickScheduleModal: true });
  };

  handleQuickScheduleSuccess = () => {
    const displayPost = this.state.fullPost || this.props.post;
    this.fetchPostDetails(displayPost.id);
    this.props.onRefresh && this.props.onRefresh();
  };

  handleCloseEditDateModal = () => {
    this.setState({ showEditDateModal: false });
  };

  handleOpenEditDateModal = () => {
    this.setState({ showEditDateModal: true });
  };

  handleCloseActionsMenu = () => {
    this.setState({ showActionsMenu: false });
  };

  handleEditChoiceGroup = () => {
    this.handleEditChoice("group");
  };

  handleEditChoiceIndividual = () => {
    this.handleEditChoice("individual");
  };

  handleCloseEditOptionsModal = () => {
    this.setState({ showEditOptionsModal: false });
  };

  handleOpenEditOptionsModal = () => {
    this.setState({ showEditOptionsModal: true });
  };

  handleCloseDeleteConfirm = () => {
    this.setState({ showDeleteConfirm: false });
  };

  handleOpenDeleteConfirm = () => {
    this.setState({ showDeleteConfirm: true });
  };

  handleConfirmDelete = () => {
    const displayPost = this.state.fullPost || this.props.post;
    this.setState({ showDeleteConfirm: false });
    this.props.onDelete && this.props.onDelete(displayPost);
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleToggleActionsMenu = (e) => {
    e.stopPropagation();
    const rect = this.actionsButtonRef.current.getBoundingClientRect();
    this.setState((prev) => ({
      showActionsMenu: !prev.showActionsMenu,
      menuPosition: {
        top: rect.bottom + MENU_GAP,
        left: rect.right - MENU_WIDTH,
      },
    }));
  };

  renderFeedPreview = (displayPost, loading, fullPost, platform) => {
    const isPublished =
      displayPost.status !== "scheduled" &&
      displayPost.status !== "SCHEDULED" &&
      displayPost.status !== "draft";
    const metrics = {
      likes: displayPost.engagement?.likes ?? displayPost.like_count ?? 0,
      comments:
        displayPost.engagement?.comments ?? displayPost.comments_count ?? 0,
      shares: displayPost.engagement?.shares ?? displayPost.shares_count ?? 0,
      views: displayPost.engagement?.views ?? displayPost.view_count ?? 0,
    };

    const permalink =
      displayPost.permalink ||
      displayPost.permalink_url ||
      displayPost.permaLink ||
      null;

    return (
      <div className="w-full lg:w-[35%] border-l border-slate-200 bg-slate-50 relative flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center">
          <div className="w-full max-w-[380px] origin-top scale-[0.9] sm:scale-100">
            <PostPreviewContainer
              data={displayPost}
              platform={platform}
              loading={loading}
              isPublished={isPublished}
              metrics={metrics}
              firstComment={displayPost.firstComment}
              firstCommentMedia={displayPost.firstCommentMedia}
            />
          </div>
        </div>
        {permalink && (
          <div className="flex-shrink-0 border-t border-slate-200 px-4 py-3 bg-white">
            <a
              href={permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 hover:text-slate-900 transition-all"
            >
              <HiArrowTopRightOnSquare size={16} />
              View on{" "}
              {platform
                ? platform.charAt(0).toUpperCase() + platform.slice(1)
                : "Platform"}
            </a>
          </div>
        )}
      </div>
    );
  };

  render() {
    const { post, isOpen, onClose, onDuplicate } = this.props;
    const { loading, fullPost } = this.state;
    if (!isOpen || !post) return null;

    const displayPost = fullPost || post;
    const { platform } = detectPostType(displayPost);
    const { media = [], mediaUrl, mediaType, thumbnailUrl } = displayPost;

    return (
      <>
        <GroupQuickScheduleModal
          isOpen={this.state.showQuickScheduleModal}
          onClose={this.handleCloseQuickScheduleModal}
          groupId={displayPost.groupId}
          post={displayPost}
          onSuccess={this.handleQuickScheduleSuccess}
        />

        <RescheduleModal
          isOpen={this.state.showEditDateModal}
          onClose={this.handleCloseEditDateModal}
          displayPost={displayPost}
          onReschedule={this.handleReschedule}
          loading={this.state.rescheduleLoading}
        />

        <PostActionsMenu
          isOpen={this.state.showActionsMenu}
          onClose={this.handleCloseActionsMenu}
          position={this.state.menuPosition}
          displayPost={displayPost}
          onPublishNow={this.handlePublishNow}
          publishNowLoading={this.state.publishNowLoading}
          onPauseResume={this.handlePauseResume}
          pauseResumeLoading={this.state.pauseResumeLoading}
          onDuplicate={onDuplicate}
          onMoveToDraft={this.handleMoveToDraft}
          moveToDraftLoading={this.state.moveToDraftLoading}
          onReshare={this.props.onReshare}
        />

        {this.state.showEditOptionsModal && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
            <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 ring-1 ring-black/5">
              <div className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  Edit Post
                </h3>
                <p className="text-sm text-slate-500 mb-6">
                  This post belongs to a schedule group. How would you like to
                  edit it?
                </p>
                <div className="space-y-3">
                  <button
                    onClick={this.handleEditChoiceGroup}
                    className="w-full p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-left flex items-center gap-3 group"
                  >
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-full group-hover:bg-blue-200">
                      <HiRectangleStack size={20} />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">
                        Edit Group Schedule
                      </div>
                      <div className="text-xs text-slate-500">
                        Update content and time for all posts in this group
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={this.handleEditChoiceIndividual}
                    className="w-full p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-left flex items-center gap-3 group"
                  >
                    <div className="p-2 bg-slate-100 text-slate-600 rounded-full group-hover:bg-slate-200">
                      <HiPencil size={20} />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">
                        Edit This Post Only
                      </div>
                      <div className="text-xs text-slate-500">
                        Detach from group and edit individually
                      </div>
                    </div>
                  </button>
                </div>
              </div>
              <div className="bg-slate-50 px-6 py-3 flex justify-end">
                <button
                  onClick={this.handleCloseEditOptionsModal}
                  className="text-sm font-medium text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <MediaLightbox
          isOpen={this.state.lightboxOpen}
          media={
            media.length > 0
              ? media
              : mediaUrl
                ? [{ type: mediaType, url: mediaUrl, thumbnailUrl }]
                : []
          }
          initialIndex={this.state.activeMediaIndex}
          onClose={this.closeLightbox}
        />

        <ConfirmModal
          isOpen={this.state.showDeleteConfirm}
          onClose={this.handleCloseDeleteConfirm}
          onConfirm={this.handleConfirmDelete}
          title="Delete Post"
          message="Are you sure you want to delete this post? This action cannot be undone."
          cancelText="Cancel"
          confirmText="Delete"
          type="danger"
        />

        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-7xl flex flex-col h-full sm:h-[85vh] animate-in fade-in zoom-in-95 duration-200 overflow-hidden ring-1 ring-slate-900/5"
            onClick={this.handleStopPropagation}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0 bg-white relative z-30">
              <PostHeader
                post={displayPost}
                onReschedule={this.handleOpenEditDateModal}
              />

              <div className="flex items-center gap-2">
                {["scheduled", "SCHEDULED", "paused", "PAUSED"].includes(
                  displayPost.status,
                ) && (
                    <button
                      onClick={this.handleOpenQuickScheduleModal}
                      disabled={loading || !fullPost}
                      className="h-9 px-4 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-medium flex items-center gap-2 transition-all border border-indigo-100 hover:border-indigo-200 shadow-sm disabled:opacity-50"
                    >
                      {loading ? (
                        <HiArrowPath size={18} className="animate-spin" />
                      ) : (
                        <HiRectangleStack size={18} />
                      )}
                      <span className="hidden sm:inline">Multi-Schedule</span>
                    </button>
                  )}

                <button
                  onClick={this.handleOpenEditOptionsModal}
                  className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-slate-50 text-slate-500 hover:text-blue-600 transition-colors"
                >
                  <HiPencil size={20} />
                </button>

                <button
                  onClick={this.handleOpenDeleteConfirm}
                  className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 transition-colors"
                >
                  <HiTrash size={20} />
                </button>
                <div className="h-6 w-[1px] bg-slate-200 mx-1"></div>

                <div className="relative">
                  <button
                    ref={this.actionsButtonRef}
                    onClick={this.handleToggleActionsMenu}
                    className={`h-9 w-9 flex items-center justify-center rounded-lg hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors border ${this.state.showActionsMenu ? "bg-slate-50 border-slate-200" : "border-transparent"}`}
                  >
                    <HiEllipsisHorizontal size={22} />
                  </button>
                </div>

                <button
                  onClick={onClose}
                  className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
                >
                  <HiXMark size={22} />
                </button>
              </div>
            </div>

            <div
              className="flex-1 overflow-hidden flex flex-col lg:flex-row relative z-10"
              onClick={this.handleCloseActionsMenu}
            >
              <PostOverview
                fullPost={fullPost}
                loading={loading}
                platform={platform}
              />

              {displayPost.type === "story" || displayPost.isStory
                ? this.renderStoryPreview(displayPost)
                : this.renderFeedPreview(
                  displayPost,
                  loading,
                  fullPost,
                  platform,
                )}
            </div>
          </div>
        </div>
      </>
    );
  }

  renderStoryPreview = (post) => (
    <div className="w-full lg:w-[35%] h-[400px] lg:h-full bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="relative aspect-[9/16] h-full max-h-[600px] rounded-lg overflow-hidden border border-white/10 shadow-2xl">
        {post.media && post.media[0] ? (
          post.media[0].type === "video" ? (
            <video
              src={post.media[0].url}
              className="w-full h-full object-cover"
              controls
            />
          ) : (
            <img
              src={post.media[0].url}
              className="w-full h-full object-cover"
              alt="Story"
            />
          )
        ) : (
          <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white/50">
            No Media
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60 pointer-events-none"></div>
      </div>
    </div>
  );
}

export default PostDetailModal;
