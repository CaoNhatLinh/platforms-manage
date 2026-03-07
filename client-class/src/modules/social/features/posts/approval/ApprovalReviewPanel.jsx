import React, { Component } from "react";

import { differenceInHours, format, isPast } from "date-fns";
import { DATE_FORMATS } from '../../../constants/dateFormats';
import { toast } from "react-hot-toast";
import {
  HiArrowPath,
  HiCalendarDays,
  HiCheckCircle,
  HiClock,
  HiDocumentDuplicate,
  HiExclamationTriangle,
  HiPencilSquare,
  HiTrash,
  HiUserCircle,
  HiXCircle,
  HiXMark,
} from "react-icons/hi2";

import PostPreviewContainer from "../preview/PostPreviewContainer";
import AccountAvatar from "../../accounts/account/AccountAvatar";
import DeadlinePicker, {
  DeadlineDisplay,
} from "./panels/DeadlinePicker";
import RevisionHistoryPanel from "./panels/RevisionHistoryPanel";
import { detectPostType } from "../../../constants/apiLimitations";
import {
  APPROVAL_STATUS_CONFIG,
  buildDisplayPost,
  resolveApprovalStatus,
  resolveCreatorInfo,
  resolveDisplayAccountName,
} from "../../../constants/approvalStatus";
import { approvalService } from "../../../services/approvalService";

import ApprovalChatPanel from "./chat/ApprovalChatPanel";
import ReviewModal from "./modals/ReviewModal";

const REVIEW_LABELS = {
  reject: "rejected",
  request_revision: "sent back for revision",
};

class ApprovalReviewPanel extends Component {
  constructor(props) {
    super(props);
    this.state = {
      actionLoading: null,
      deadline: null,
      loadingVersions: false,
      reviewAction: null,
      showDeadlinePicker: false,
      showReviewModal: false,
      showVersionHistory: false,
      versions: [],
    };
    this.chatRef = React.createRef();
    this.deadlineBtnRef = React.createRef();
  }

  componentDidMount() {
    this.loadDeadline();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.post?.id !== this.props.post?.id) {
      this.loadDeadline();
      this.setState({ showVersionHistory: false, versions: [] });
    }
  }

  loadDeadline = async () => {
    const { post } = this.props;
    if (!post?.id) return;
    try {
      const result = await approvalService.getDeadline(post.id);
      if (result?.success) {
        this.setState({
          deadline: result.data?.deadline || result.deadline || null,
        });
      }
    } catch {
    }
  };

  loadVersions = async () => {
    const { post } = this.props;
    if (!post?.id) return;

    this.setState({ loadingVersions: true });
    try {
      const result = await approvalService.getVersions(post.id);
      if (!result?.success) {
        toast("No version history available", { icon: "📋" });
        this.setState({ loadingVersions: false });
        return;
      }
      const versions = result.data?.versions || result.versions || [];
      if (versions.length === 0) {
        toast("No version history available yet", { icon: "📋" });
      }
      this.setState({
        versions,
        loadingVersions: false,
        showVersionHistory: versions.length > 0,
      });
    } catch {
      toast.error("Failed to load version history");
      this.setState({ loadingVersions: false });
    }
  };

  handleSetDeadline = async (deadlineDate) => {
    const { post } = this.props;
    if (!post?.id) return;
    try {
      const result = await approvalService.setDeadline(post.id, {
        deadline: deadlineDate,
      });
      if (result?.success) {
        this.setState({
          deadline: result.data?.deadline ||
            result.deadline || { deadline: deadlineDate },
          showDeadlinePicker: false,
        });
        toast.success("Deadline set");
      }
    } catch {
      toast.error("Failed to set deadline");
    }
  };

  handleRemoveDeadline = async () => {
    const { post } = this.props;
    if (!post?.id) return;
    try {
      await approvalService.removeDeadline(post.id);
      this.setState({ deadline: null, showDeadlinePicker: false });
      toast.success("Deadline removed");
    } catch {
      toast.error("Failed to remove deadline");
    }
  };

  toggleVersionHistory = () => {
    const { showVersionHistory, versions } = this.state;
    if (showVersionHistory) {
      this.setState({ showVersionHistory: false });
    } else if (versions.length > 0) {
      this.setState({ showVersionHistory: true });
    } else {
      this.loadVersions();
    }
  };

  handleQuickApprove = async () => {
    const { post, onReviewSubmit } = this.props;
    if (!onReviewSubmit || this.state.actionLoading) return;

    const hasSchedule = !!post.scheduledTime;
    if (!hasSchedule) {
      const confirmed = window.confirm(
        "This post has no schedule. Approving will publish it immediately. Continue?",
      );
      if (!confirmed) return;
    }

    this.setState({ actionLoading: "approve" });
    try {
      await onReviewSubmit({
        postIds: [post.id],
        action: "approve",
        applyToGroup: false,
      });
      toast.success(
        hasSchedule
          ? "Post approved and scheduled"
          : "Post approved — publishing now",
      );
    } catch {
      toast.error("Approve failed. Please try again.");
    } finally {
      this.setState({ actionLoading: null });
    }
  };

  openReviewModal = (action) => {
    this.setState({ showReviewModal: true, reviewAction: action });
  };

  openRevisionModal = () => {
    this.openReviewModal("request_revision");
  };

  openRejectModal = () => {
    this.openReviewModal("reject");
  };

  closeReviewModal = () => {
    this.setState({ showReviewModal: false, reviewAction: null });
  };

  openDeadlinePicker = () => {
    this.setState({ showDeadlinePicker: true });
  };

  closeDeadlinePicker = () => {
    this.setState({ showDeadlinePicker: false });
  };

  closeVersionHistory = () => {
    this.setState({ showVersionHistory: false });
  };

  handleRestoreVersion = (version) => {
    toast(`Restore to version ${version.version} — coming soon`, {
      icon: "🔄",
    });
  };

  handleEditClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    this.props.onEdit?.(this.props.post);
  };

  handleDeleteClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    this.props.onDelete?.(this.props.post);
  };

  handleReviewModalSubmit = async (payload) => {
    const { onReviewSubmit } = this.props;
    if (!onReviewSubmit) return;
    try {
      await onReviewSubmit(payload);
      toast.success(`Post ${REVIEW_LABELS[payload.action] || "reviewed"}`);
      this.setState({ showReviewModal: false, reviewAction: null });
    } catch (err) {
      throw err;
    }
  };

  render() {
    const {
      post,
      accounts,
      currentUserId,
      onClose,
      onEdit,
      onDelete,
      creator,
    } = this.props;
    const {
      actionLoading,
      deadline,
      loadingVersions,
      reviewAction,
      showDeadlinePicker,
      showReviewModal,
      showVersionHistory,
      versions,
    } = this.state;

    if (!post) return null;

    const { platform } = detectPostType(post);
    const displayAccount = post.account || accounts?.[0] || null;
    const displayPost = buildDisplayPost(post);
    const statusKey = resolveApprovalStatus(post.approvalStatus, "pending");
    const statusCfg = APPROVAL_STATUS_CONFIG[statusKey];
    const StatusIcon = statusCfg.icon;
    const isPending =
      statusKey === "pending" || statusKey === "pending_approval";
    const creatorData = resolveCreatorInfo(creator, post);
    const accountName = resolveDisplayAccountName(
      displayAccount,
      post,
      accounts,
    );
    const scheduledTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : null;
    const isScheduleExpired = scheduledTime && isPast(scheduledTime);
    const hoursOverdue = isScheduleExpired
      ? differenceInHours(new Date(), scheduledTime)
      : 0;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-[95vw] lg:max-w-7xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden ring-1 ring-slate-900/10">
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-100 bg-white z-20 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${statusCfg.bg} ${statusCfg.text}`}
              >
                <StatusIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-800 truncate">
                    Approval Review
                  </h2>
                  <span
                    className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0 ${statusCfg.bg} ${statusCfg.text}`}
                  >
                    {statusCfg.label}
                  </span>
                </div>
                {accountName && (
                  <p className="text-[11px] text-slate-500 truncate">
                    {accountName}
                    {accounts?.length > 1 && (
                      <span className="text-slate-400">
                        {" "}
                        +{accounts.length - 1}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              {isPending && (
                <>
                  <button
                    onClick={this.openRevisionModal}
                    disabled={!!actionLoading}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all disabled:opacity-50"
                  >
                    <HiArrowPath className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Revision</span>
                  </button>
                  <button
                    onClick={this.openRejectModal}
                    disabled={!!actionLoading}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-all disabled:opacity-50"
                  >
                    <HiXCircle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reject</span>
                  </button>
                  <button
                    onClick={this.handleQuickApprove}
                    disabled={!!actionLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-all disabled:opacity-50"
                  >
                    <HiCheckCircle
                      className={`w-3.5 h-3.5 ${actionLoading === "approve" ? "animate-spin" : ""}`}
                    />
                    Approve
                  </button>
                </>
              )}
              <div className="w-px h-5 bg-slate-200 mx-0.5" />
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>
          </div>

          {isScheduleExpired && isPending && (
            <div className="flex items-center gap-2 px-5 py-2 bg-amber-50 border-b border-amber-100 shrink-0">
              <HiExclamationTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span className="text-[11px] font-medium text-amber-800">
                Scheduled time passed ({hoursOverdue}h ago). Approve and
                reschedule to publish.
              </span>
            </div>
          )}

          {showReviewModal && (
            <ReviewModal
              action={reviewAction}
              postIds={[post.id]}
              onSubmit={this.handleReviewModalSubmit}
              onClose={this.closeReviewModal}
            />
          )}

          <div className="flex flex-1 min-h-0 bg-slate-50">
            <div className="w-full lg:w-[60%] xl:w-[65%] flex flex-col relative z-20 border-r border-slate-200 bg-slate-50/50">
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col items-center">
                {(creatorData?.resolvedName || scheduledTime) && (
                  <div className="w-full max-w-3xl mb-4 flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl">
                    <div className="flex items-center gap-3">
                      {creatorData ? (
                        <AccountAvatar
                          name={creatorData.resolvedName || "User"}
                          src={creatorData.photoURL || creatorData.avatar}
                          size="sm"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                          <HiUserCircle className="w-5 h-5 text-slate-400" />
                        </div>
                      )}
                      {creatorData?.resolvedName && (
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {creatorData.resolvedName}
                          </p>
                          <p className="text-xs text-slate-400">
                            Created this post
                          </p>
                        </div>
                      )}
                    </div>
                    {scheduledTime && (
                      <div
                        className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${isScheduleExpired ? "bg-amber-50 text-amber-700" : "bg-slate-50 text-slate-500"}`}
                      >
                        <HiCalendarDays className="w-3.5 h-3.5" />
                        {format(scheduledTime, DATE_FORMATS.SHORT_DATE_TIME_24H_YEAR)}
                      </div>
                    )}
                  </div>
                )}

                {accounts?.length > 0 && (
                  <div className="w-full max-w-3xl mb-4 p-3 bg-white border border-slate-100 rounded-xl">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Target Accounts
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {accounts.map((acc, i) => (
                        <div
                          key={acc.id || i}
                          className="flex items-center gap-2 px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg"
                        >
                          <AccountAvatar
                            name={acc.name}
                            src={acc.avatar}
                            size="xs"
                          />
                          <span className="text-xs font-medium text-slate-700">
                            {acc.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="w-full max-w-3xl transition-all duration-300">
                  <PostPreviewContainer
                    data={displayPost}
                    platform={platform}
                    user={displayAccount}
                    firstComment={displayPost.firstComment}
                  />
                </div>

                {displayPost.hashtags?.length > 0 && (
                  <div className="mt-4 w-full max-w-3xl p-4 bg-white border border-slate-100 rounded-xl">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Hashtags
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {displayPost.hashtags.map((tag, i) => (
                        <span
                          key={i}
                          className="text-xs font-medium text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="h-20" />
              </div>

              <div className="shrink-0 px-5 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-2 relative z-50">
                <div className="flex items-center gap-1.5 relative">
                  <div className="relative" ref={this.deadlineBtnRef}>
                    {deadline ? (
                      <DeadlineDisplay
                        deadline={deadline.deadline}
                        onClick={this.openDeadlinePicker}
                        compact
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={this.openDeadlinePicker}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all border border-slate-200"
                        title="Set deadline"
                      >
                        <HiClock className="w-3.5 h-3.5" />
                        <span>Deadline</span>
                      </button>
                    )}
                    {showDeadlinePicker && (
                      <DeadlinePicker
                        deadline={
                          deadline?.deadline
                            ? new Date(deadline.deadline)
                            : null
                        }
                        onSelect={this.handleSetDeadline}
                        onCancel={this.closeDeadlinePicker}
                        onRemove={deadline ? this.handleRemoveDeadline : null}
                        direction="up"
                        inline
                      />
                    )}
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={this.toggleVersionHistory}
                      disabled={loadingVersions}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-all border ${showVersionHistory
                          ? "text-indigo-700 bg-indigo-50 border-indigo-200"
                          : "text-slate-500 hover:text-slate-700 hover:bg-slate-100 border-slate-200"
                        }`}
                      title="Version history"
                    >
                      <HiDocumentDuplicate
                        className={`w-3.5 h-3.5 ${loadingVersions ? "animate-pulse" : ""}`}
                      />
                      <span>History</span>
                    </button>
                    {showVersionHistory && versions.length > 0 && (
                      <div className="absolute bottom-full left-0 mb-2 z-[60] w-80 max-h-[60vh] overflow-hidden">
                        <RevisionHistoryPanel
                          versions={versions}
                          currentVersion={versions.length}
                          onClose={this.closeVersionHistory}
                          onRestore={this.handleRestoreVersion}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 relative z-[100]">
                  {isPending && (
                    <button
                      type="button"
                      onClick={this.handleEditClick}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all border border-indigo-200 shadow-sm cursor-pointer active:scale-95"
                      title="Edit Post"
                    >
                      <HiPencilSquare className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={this.handleDeleteClick}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-all border border-rose-200 shadow-sm cursor-pointer active:scale-95"
                    title="Delete Post"
                  >
                    <HiTrash className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>

            <div
              className="hidden lg:flex w-[40%] xl:w-[35%] flex-col bg-white relative z-0"
              style={{ overflow: "visible" }}
            >
              <ApprovalChatPanel
                ref={this.chatRef}
                postId={post.id}
                postContent={post.content}
                currentUserId={currentUserId}
                onClose={onClose}
                embedded
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ApprovalReviewPanel;
