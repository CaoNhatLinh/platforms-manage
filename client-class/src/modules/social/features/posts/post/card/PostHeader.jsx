import { format } from "date-fns";
import { DATE_FORMATS } from '../../../../constants/dateFormats';
import { HiPencil, HiPhoto, HiVideoCamera } from "react-icons/hi2";

import PlatformBadge from "../../../shared/badges/PlatformBadge";
import AccountAvatar from "../../../accounts/account/AccountAvatar";
import { detectPostType } from "../../../../constants/apiLimitations";
import {
  resolveAccountAvatar,
  resolveAccountName,
} from "../../../../utils/accountUtils";

const PostHeader = ({
  post,
  onReschedule,
  className = "",
  fallbackAccountName,
  fallbackAvatarUrl,
}) => {
  if (!post) return null;

  const { platform } = detectPostType(post);
  const account =
    post.account ||
    (post.accounts && post.accounts.length > 0 ? post.accounts[0] : null);
  const accountName = resolveAccountName(
    account,
    fallbackAccountName || "Scheduled Post",
  );
  const avatarUrl = resolveAccountAvatar(account) || fallbackAvatarUrl;

  const isReel = post.isReel || post.type === "reel";
  const isStory = post.type === "story" || post.isStory;
  const isVideo = post.type === "video" || post.mediaType === "video";
  const contentType = isReel ? "Reel" : isStory ? "Story" : "Post";

  const timeSource =
    post.publishedAt || post.createdAt || post.timestamp || post.scheduledTime;
  const isScheduled =
    post.status === "scheduled" ||
    post.status === "SCHEDULED" ||
    post.status === "paused" ||
    post.status === "PAUSED";

  const formattedTime = timeSource
    ? format(new Date(timeSource), DATE_FORMATS.SHORT_DATE_TIME_DOT)
    : "Recently published";

  const handleRescheduleClick = (e) => {
    e.stopPropagation();
    onReschedule();
  };

  return (
    <div className={`flex items-center gap-4 ${className}`}>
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

      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-slate-900 text-base leading-tight truncate">
          {accountName}
        </h3>
        <div className="text-sm text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 rounded-full text-xs font-semibold text-slate-600 border border-slate-100">
            {isVideo || isReel ? (
              <HiVideoCamera size={12} className="text-slate-400" />
            ) : (
              <HiPhoto size={12} className="text-slate-400" />
            )}
            <span>{contentType}</span>
          </div>

          <span className="text-slate-300">•</span>

          {isScheduled && onReschedule ? (
            <button
              onClick={handleRescheduleClick}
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
