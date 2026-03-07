import React, { Component } from "react";

import { format } from "date-fns";
import { DATE_FORMATS } from '../../../../../constants/dateFormats';
import {
  HiArrowPath,
  HiCalendarDays,
  HiChatBubbleLeft,
  HiCheckCircle,
  HiClock,
  HiDocumentDuplicate,
  HiDocumentText,
  HiEye,
  HiHeart,
  HiPencilSquare,
  HiPlay,
  HiShare,
  HiTrash,
  HiXCircle,
} from "react-icons/hi2";

import PlatformBadge from "../../../../shared/badges/PlatformBadge";
import AccountAvatar from "../../../../accounts/account/AccountAvatar";
import MediaTypeIcon from "../../../../shared/ui/MediaTypeIcon";
import { formatNumber, truncateText } from "../../../../../utils/formatters";
import { inferMediaType } from "../../../../../utils/postUtils";
import { resolvePostAccount } from "../../../../../utils/accountUtils";

import { getPostStatusBadge } from "./SharedPostStatusBadge";

/**
 * PostRow — Renders a single post row in the post management list.
 *
 * Props:
 *   post            - Post data object
 *   activeTab       - Current active tab string (e.g. "queued", "error", "pending_review", "delivered")
 *   selectedPostIds - Set of selected post IDs
 *   shouldIncludeStats    - Boolean to show engagement stats
 *   publishNowLoading - Post ID currently being published (or null)
 *   accounts        - Array of connected accounts
 *
 *   onPostRowClick          - Click handler for the row
 *   onSelectPostClick       - Click handler for the checkbox
 *   onEditPostClick         - Click handler for the edit button
 *   onDeletePostClick       - Click handler for the delete button
 *   onDuplicatePostClick    - Click handler for the duplicate button
 *   onOpenDetailClick       - Click handler for the details button
 *   onSingleRetryClick      - Click handler for the retry button
 *   onApprovePostClick      - Click handler for the approve button
 *   onRejectPostClick       - Click handler for the reject button
 *   onRequestRevisionClick  - Click handler for the request-revision button
 *   onReschedulePostClick   - Click handler for the reschedule button
 *   onPublishNowClick       - Click handler for the publish-now button
 */
class PostRow extends Component {
  handleNoOp = () => {};

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  renderActionButtons() {
    const {
      post,
      activeTab,
      publishNowLoading,
      onEditPostClick,
      onDeletePostClick,
      onDuplicatePostClick,
      onOpenDetailClick,
      onSingleRetryClick,
      onApprovePostClick,
      onRejectPostClick,
      onRequestRevisionClick,
      onReschedulePostClick,
      onPublishNowClick,
    } = this.props;

    const baseClasses =
      "p-2 rounded-lg transition-all duration-200 border border-transparent hover:border-slate-200 hover:shadow-sm";
    const isScheduled = post.status?.toLowerCase() === "scheduled";
    const isPaused = post.status?.toLowerCase() === "paused";
    const isPublishLoading = publishNowLoading === post.id;

    const EditBtn = (
      <button
        data-post-id={post.id}
        onClick={onEditPostClick}
        className={`${baseClasses} text-slate-400 hover:text-slate-900 hover:bg-slate-50`}
        title="Edit"
      >
        <HiPencilSquare className="w-4 h-4" />
      </button>
    );
    const DeleteBtn = (
      <button
        data-post-id={post.id}
        onClick={onDeletePostClick}
        className={`${baseClasses} text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-100`}
        title="Delete"
      >
        <HiTrash className="w-4 h-4" />
      </button>
    );
    const DuplicateBtn = (
      <button
        data-post-id={post.id}
        onClick={onDuplicatePostClick}
        className={`${baseClasses} text-slate-400 hover:text-purple-600 hover:bg-purple-50`}
        title="Duplicate"
      >
        <HiDocumentDuplicate className="w-3.5 h-3.5" />
      </button>
    );
    const DetailsBtn = (
      <button
        data-post-id={post.id}
        onClick={onOpenDetailClick}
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
            data-post-id={post.id}
            onClick={onSingleRetryClick}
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
            data-post-id={post.id}
            onClick={onApprovePostClick}
            className="flex items-center justify-center w-8 h-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            title="Approve"
          >
            <HiCheckCircle className="w-5 h-5" />
          </button>
          <button
            data-post-id={post.id}
            onClick={onRejectPostClick}
            className="flex items-center justify-center w-8 h-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 hover:border-rose-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            title="Reject"
          >
            <HiXCircle className="w-5 h-5" />
          </button>
          <button
            data-post-id={post.id}
            onClick={onRequestRevisionClick}
            className="flex items-center justify-center w-8 h-8 text-slate-400 hover:bg-amber-50 hover:text-amber-600 border border-slate-200 hover:border-amber-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            title="Request Revision"
          >
            <HiArrowPath className="w-[18px] h-[18px]" />
          </button>
          <button
            data-post-id={post.id}
            onClick={onOpenDetailClick}
            className="flex items-center justify-center w-8 h-8 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-md transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.02)] ml-1"
            title="Review Details"
          >
            <HiEye className="w-5 h-5" />
          </button>
        </>
      );
    }

    if (activeTab === "queued" && (isScheduled || isPaused)) {
      return (
        <>
          <button
            data-post-id={post.id}
            onClick={onReschedulePostClick}
            className={`${baseClasses} text-blue-500 hover:text-blue-600 hover:bg-blue-50`}
            title="Reschedule"
          >
            <HiCalendarDays className="w-3.5 h-3.5" />
          </button>
          <button
            data-post-id={post.id}
            onClick={onPublishNowClick}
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

    return (
      <>
        {DetailsBtn}
        {EditBtn}
        {DuplicateBtn}
        <div className="w-px h-3 bg-slate-200 mx-1" />
        {DeleteBtn}
      </>
    );
  }

  render() {
    const {
      post,
      activeTab,
      selectedPostIds,
      shouldIncludeStats,
      accounts,
      onPostRowClick,
      onSelectPostClick,
    } = this.props;

    const account = resolvePostAccount(post, accounts);
    const scheduledTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : null;
    const publishedTime = post.publishedAt ? new Date(post.publishedAt) : null;
    const isSelected = selectedPostIds.has(post.id);
    const engagement = post.engagement || {};
    const mediaType = inferMediaType(post.media || [], post);

    const rowClasses = `group flex items-start p-5 gap-5 bg-white border border-slate-100 rounded-xl mb-4 transition-all hover:border-slate-300 hover:shadow-md ${isSelected ? "ring-2 ring-slate-900 border-transparent shadow-md" : "shadow-sm"}`;

    return (
      <div
        key={post.id}
        className={rowClasses}
        data-post-id={post.id}
        onClick={onPostRowClick}
      >
        <div
          className="flex-shrink-0 self-center"
          data-post-id={post.id}
          onClick={onSelectPostClick}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={this.handleNoOp}
            className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/10 cursor-pointer"
          />
        </div>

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
              <div className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-sm text-white p-1 rounded-md shadow-sm">
                <MediaTypeIcon type={mediaType} size={10} />
              </div>
            </>
          ) : (
            <HiDocumentText className="w-7 h-7 text-slate-200" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center xl:pr-4">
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
                    {format(scheduledTime, DATE_FORMATS.SHORT_DATETIME_24H)}
                  </>
                ) : publishedTime ? (
                  <>
                    <HiClock className="w-3.5 h-3.5" />
                    {format(publishedTime, DATE_FORMATS.SHORT_DATETIME_24H)}
                  </>
                ) : (
                  <>
                    <HiClock className="w-3.5 h-3.5" />
                    {format(new Date(post.updatedAt), DATE_FORMATS.SHORT_DATETIME_24H)}
                  </>
                )}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-800 line-clamp-1 font-medium mb-1 pr-4">
            {post.content || post.message ? (
              truncateText(post.content || post.message, 120)
            ) : (
              <span className="text-slate-400 italic font-normal">
                No text content
              </span>
            )}
          </p>

          <div className="flex items-center flex-wrap gap-2 mt-1 sm:hidden">
            {((activeTab === "queued" && scheduledTime) ||
              publishedTime ||
              post.updatedAt) && (
              <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                <HiCalendarDays className="w-3 h-3" />
                {format(
                  scheduledTime || publishedTime || new Date(post.updatedAt),
                  DATE_FORMATS.SHORT_DATETIME_24H,
                )}
              </span>
            )}
            {activeTab === "delivered" && shouldIncludeStats && (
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

        <div className="hidden sm:flex flex-col items-end w-24 lg:w-32 flex-shrink-0 px-2 justify-center gap-1.5 self-center">
          {getPostStatusBadge(post.status)}
          {activeTab === "delivered" &&
            shouldIncludeStats &&
            engagement.likes > 0 && (
              <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600">
                <HiHeart className="w-3.5 h-3.5 text-slate-400" />
                {formatNumber(engagement.likes)}{" "}
                <span className="hidden lg:inline">Likes</span>
              </div>
            )}
        </div>

        <div className="flex flex-row items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto xl:w-[220px] flex-shrink-0 pt-3 sm:pt-0 border-t border-slate-100 sm:border-t-0 mt-3 sm:mt-0 self-center">
          <div
            className="hidden sm:flex items-center gap-1.5 transition-all duration-200"
            onClick={this.handleStopPropagation}
          >
            {this.renderActionButtons()}
          </div>
          <div
            className="flex sm:hidden items-center justify-between w-full"
            onClick={this.handleStopPropagation}
          >
            <div className="flex-shrink-0 scale-90 origin-left">
              {getPostStatusBadge(post.status)}
            </div>
            <div className="flex items-center gap-1">
              {this.renderActionButtons()}
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default PostRow;
