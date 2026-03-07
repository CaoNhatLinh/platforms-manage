import React, { Component } from "react";

import { format, isPast } from "date-fns";
import { DATE_FORMATS } from '../../../../constants/dateFormats';
import {
  HiArrowPath,
  HiCalendarDays,
  HiChatBubbleLeft,
  HiCheckCircle,
  HiEye,
  HiPhoto,
  HiUserCircle,
  HiVideoCamera,
  HiXCircle,
} from "react-icons/hi2";

import AccountAvatar from "../../../accounts/account/AccountAvatar";
import Badge from "../../../shared/ui/Badge";
import {
  APPROVAL_STATUS_CONFIG,
  resolveApprovalStatus,
} from "../../../../constants/approvalStatus";
import { truncateText } from "../../../../utils/formatters";
import { isVideoMedia } from "../../../../utils/mediaUtils";

const MAX_UNREAD_DISPLAY = 9;
const MAX_VISIBLE_AVATARS = 3;
const CONTENT_TRUNCATE_LENGTH = 100;

class ApprovalPostCard extends Component {
  handleAction = (e, action) => {
    e.stopPropagation();
    const { post, onReview } = this.props;
    onReview?.(post.id, action);
  };

  handleCardClick = () => {
    const { post, onViewPost } = this.props;
    onViewPost?.(post);
  };

  handleCheckboxWrapperClick = (e) => {
    e.stopPropagation();
  };

  handleSelectChange = () => {
    const { post, onSelect } = this.props;
    onSelect?.(post.id);
  };

  handleActionsWrapperClick = (e) => {
    e.stopPropagation();
  };

  handleApproveAction = (e) => {
    this.handleAction(e, "approve");
  };

  handleRevisionAction = (e) => {
    this.handleAction(e, "request_revision");
  };

  handleRejectAction = (e) => {
    this.handleAction(e, "reject");
  };

  handleReviewClick = (e) => {
    e.stopPropagation();
    const { post, onViewPost } = this.props;
    onViewPost?.(post);
  };

  render() {
    const {
      post,
      commentCount = 0,
      accounts = [],
      creator,
      isSelected,
      onSelect,
      onViewPost,
      unreadCount = 0,
    } = this.props;

    const rawStatus = (post.approvalStatus || "none").toString().toLowerCase();
    const statusKey = resolveApprovalStatus(rawStatus);
    const config = APPROVAL_STATUS_CONFIG[statusKey];
    const StatusIcon = config.icon;

    const content = post.content || "";
    const mediaUrls = post.mediaUrls || [];
    const scheduledTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : null;
    const isExpired =
      scheduledTime && isPast(scheduledTime) && rawStatus.includes("pending");
    const isPending = rawStatus.includes("pending");
    const creatorInfo = creator || post.creator;

    return (
      <div
        className={`group flex items-center gap-3 px-4 py-3 bg-white hover:bg-slate-50/80 transition-colors cursor-pointer relative ${isSelected ? "bg-indigo-50/30 ring-1 ring-inset ring-indigo-200/50" : ""}`}
        onClick={this.handleCardClick}
      >
        <div className="flex-shrink-0" onClick={this.handleCheckboxWrapperClick}>
          <input
            type="checkbox"
            checked={!!isSelected}
            onChange={this.handleSelectChange}
            className="w-4 h-4 rounded border-slate-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer"
          />
        </div>

        <div className="w-12 h-12 flex-shrink-0 rounded-lg overflow-hidden border border-slate-100 relative bg-slate-50">
          {mediaUrls.length > 0 ? (
            <>
              {isVideoMedia(mediaUrls[0]) ? (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <HiVideoCamera className="w-5 h-5" />
                </div>
              ) : (
                <img
                  src={
                    typeof mediaUrls[0] === "string"
                      ? mediaUrls[0]
                      : mediaUrls[0]?.url
                  }
                  alt=""
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              )}
              {mediaUrls.length > 1 && (
                <div className="absolute bottom-0.5 right-0.5 bg-black/60 text-white text-[9px] px-1 py-px rounded font-semibold leading-none">
                  +{mediaUrls.length - 1}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <HiPhoto className="w-5 h-5" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="flex items-center gap-1.5 flex-shrink-0">
              {creatorInfo ? (
                <AccountAvatar
                  name={creatorInfo.displayName || creatorInfo.name || "User"}
                  src={creatorInfo.photoURL || creatorInfo.avatar}
                  size="xs"
                />
              ) : (
                <HiUserCircle className="w-4 h-4 text-slate-400" />
              )}
              <span className="text-xs font-medium text-slate-600 truncate max-w-[100px]">
                {creatorInfo?.displayName || creatorInfo?.name || "Unknown"}
              </span>
            </span>
            {scheduledTime && (
              <>
                <span className="text-slate-300 text-[8px]">•</span>
                <span
                  className={`flex items-center gap-1 text-[11px] ${isExpired ? "text-rose-600 font-medium" : "text-slate-400"}`}
                >
                  <HiCalendarDays className="w-3 h-3" />
                  {format(scheduledTime, DATE_FORMATS.SHORT_DATETIME_24H)}
                  {isExpired && (
                    <span className="text-[9px] font-semibold bg-rose-100 text-rose-600 px-1 rounded">
                      OVERDUE
                    </span>
                  )}
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-slate-800 line-clamp-1 leading-snug">
            {content ? (
              truncateText(content, CONTENT_TRUNCATE_LENGTH)
            ) : (
              <span className="text-slate-400 italic text-xs">No content</span>
            )}
          </p>
        </div>

        <div className="hidden lg:flex items-center w-36 flex-shrink-0">
          {accounts.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1.5">
                {accounts.slice(0, MAX_VISIBLE_AVATARS).map((acc, i) => (
                  <AccountAvatar
                    key={acc.id || i}
                    name={acc.name}
                    src={acc.avatar}
                    size="xs"
                    className="ring-2 ring-white w-5 h-5"
                  />
                ))}
              </div>
              <span className="text-xs text-slate-500 truncate">
                {accounts.length === 1
                  ? accounts[0].name
                  : `${accounts.length} accounts`}
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </div>

        <div className="hidden sm:flex flex-col items-end w-24 flex-shrink-0 gap-1">
          <Badge
            variant={config.variant}
            icon={StatusIcon ? <StatusIcon className="w-3 h-3" /> : null}
            className="text-[10px]"
          >
            {config.label}
          </Badge>
          {commentCount > 0 && (
            <span className="flex items-center gap-1 text-[10px] text-slate-500">
              <HiChatBubbleLeft className="w-3 h-3" />
              {commentCount}
              {unreadCount > 0 && (
                <span className="w-4 h-4 bg-indigo-500 text-[8px] text-white font-bold rounded-full flex items-center justify-center">
                  {unreadCount > MAX_UNREAD_DISPLAY ? "9+" : unreadCount}
                </span>
              )}
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-1 flex-shrink-0"
          onClick={this.handleActionsWrapperClick}
        >
          {isPending && (
            <div className="hidden sm:flex items-center gap-0.5 mr-1">
              <button
                onClick={this.handleApproveAction}
                className="w-7 h-7 flex items-center justify-center rounded-md text-emerald-600 hover:bg-emerald-50 border border-emerald-100 hover:border-emerald-200 transition-all"
                title="Quick Approve"
              >
                <HiCheckCircle className="w-4 h-4" />
              </button>
              <button
                onClick={this.handleRevisionAction}
                className="w-7 h-7 flex items-center justify-center rounded-md text-amber-600 hover:bg-amber-50 border border-amber-100 hover:border-amber-200 transition-all"
                title="Request Revision"
              >
                <HiArrowPath className="w-4 h-4" />
              </button>
              <button
                onClick={this.handleRejectAction}
                className="w-7 h-7 flex items-center justify-center rounded-md text-rose-500 hover:bg-rose-50 border border-rose-100 hover:border-rose-200 transition-all"
                title="Quick Reject"
              >
                <HiXCircle className="w-4 h-4" />
              </button>
            </div>
          )}
          <button
            onClick={this.handleReviewClick}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 hover:border-indigo-200 transition-all"
          >
            <HiEye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Review</span>
          </button>
        </div>
      </div>
    );
  }
}

export default ApprovalPostCard;
