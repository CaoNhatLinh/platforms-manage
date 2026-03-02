import React from "react";
import { HiPhoto, HiVideoCamera, HiPencil } from "react-icons/hi2";
import { format } from "date-fns";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import { detectPostType } from "@/shared/constants/apiLimitations";
import {
  resolveAccountAvatar,
  resolveAccountName,
} from "@/shared/utils/accountUtils";

/**
 * PostHeader - Reusable header for post details
 *
 * @param {Object} props
 * @param {Object} props.post - Post data
 * @param {Function} props.onReschedule - Handler khi click vào timestamp
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.fallbackAccountName - Fallback name nếu post.account không có
 * @param {string} props.fallbackAvatarUrl - Fallback avatar URL
 */
const PostHeader = ({
  post,
  onReschedule,
  className = "",
  fallbackAccountName,
  fallbackAvatarUrl,
}) => {
  if (!post) return null;

  const { platform } = detectPostType(post);
  // Priority: post.account > post.accounts[0] > fallback props > default
  const account =
    post.account ||
    (post.accounts && post.accounts.length > 0 ? post.accounts[0] : null);
  const accountName = resolveAccountName(
    account,
    fallbackAccountName || "Scheduled Post",
  );
  const avatarUrl = resolveAccountAvatar(account) || fallbackAvatarUrl;

  // Xác định loại content
  const isReel = post.isReel || post.type === "reel";
  const isStory = post.type === "story" || post.isStory;
  const isVideo = post.type === "video" || post.mediaType === "video";
  const contentType = isReel ? "Reel" : isStory ? "Story" : "Post";

  // Xác định thời gian hiển thị
  const timeSource =
    post.publishedAt || post.createdAt || post.timestamp || post.scheduledTime;
  const isScheduled =
    post.status === "scheduled" ||
    post.status === "SCHEDULED" ||
    post.status === "paused" ||
    post.status === "PAUSED";

  const formattedTime = timeSource
    ? format(new Date(timeSource), "MMM d, yyyy · h:mm a")
    : "Recently published";

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {/* Avatar với Platform Badge */}
      <div className="relative flex-shrink-0">
        <AccountAvatar
          src={avatarUrl}
          name={accountName}
          size="xl"
          className="border-slate-100"
        />
        <PlatformBadge
          platform={platform}
          className="absolute -bottom-1 -right-1 w-5 h-5 shadow-sm ring-2 ring-white"
          showBackground={true}
        />
      </div>

      {/* Account Info */}
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-slate-900 text-base leading-tight truncate">
          {accountName}
        </h3>
        <div className="text-sm text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
          {/* Content Type Badge */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 rounded-full text-xs font-semibold text-slate-600 border border-slate-100">
            {isVideo || isReel ? (
              <HiVideoCamera size={12} className="text-slate-400" />
            ) : (
              <HiPhoto size={12} className="text-slate-400" />
            )}
            <span>{contentType}</span>
          </div>

          <span className="text-slate-300">•</span>

          {/* Timestamp - clickable nếu là scheduled */}
          {isScheduled && onReschedule ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReschedule();
              }}
              className="flex items-center gap-1.5 px-2 py-0.5 -ml-1 rounded-md hover:bg-blue-50 hover:text-blue-600 transition-colors group cursor-pointer"
              title="Click to reschedule"
            >
              <span className="font-medium text-slate-500 group-hover:text-blue-600 transition-colors">
                {formattedTime}
              </span>
              <HiPencil
                size={12}
                className="opacity-0 group-hover:opacity-100 text-blue-500 transition-opacity"
              />
            </button>
          ) : (
            <span className="font-medium text-slate-500">{formattedTime}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostHeader;
