import { Component } from "react";

import {
  HiCheckCircle,
  HiClock,
  HiXCircle,
} from "react-icons/hi2";

import PlatformBadge from "../../../../shared/badges/PlatformBadge";
import AccountAvatar from "../../../../accounts/account/AccountAvatar";
import MediaTypeIcon from "../../../../shared/ui/MediaTypeIcon";
import { formatPostTime } from "../../../../../utils/dateUtils";
import { ensureHttps } from "../../../../../utils/formatters";
import { getDisplayMediaUrl, postHasVideo } from "../../../../../utils/mediaUtils";
import { cn } from "../../../../../utils/uiUtils";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

const isStoryActive = (post) => {
  if (!post.isStory && post.media_product_type !== "STORY") return false;

  const publishedAt = post.publishedAt || post.createdAt;
  if (!publishedAt) return false;

  const publishTime = new Date(publishedAt).getTime();
  const now = Date.now();

  return now - publishTime < TWENTY_FOUR_HOURS_MS;
};

const StatusIcon = ({ status, isStory, isActive }) => {
  if (isStory && isActive) {
    return (
      <div className="flex items-center gap-1.5 px-1.5 py-0.5 bg-green-100 rounded">
        <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
        <span className="font-bold text-xs text-green-700 font-sans">
          Active
        </span>
      </div>
    );
  }

  const s = status?.toUpperCase();
  if (s === "PUBLISHED")
    return <HiCheckCircle size={14} className="text-green-500" />;
  if (s === "FAILED") return <HiXCircle size={14} className="text-red-500" />;
  return <HiClock size={14} className="text-amber-500" />;
};

class CalendarPostCard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isHovered: false,
    };
  }

  shouldComponentUpdate(nextProps) {
    if (
      this.props.post !== nextProps.post ||
      this.props.compact !== nextProps.compact ||
      this.props.onClick !== nextProps.onClick ||
      this.props.onTimeClick !== nextProps.onTimeClick ||
      this.props.onHover !== nextProps.onHover
    ) {
      if (this.props.post !== nextProps.post) {
        const current = this.props.post || {};
        const next = nextProps.post || {};

        if (
          current.id !== next.id ||
          current.scheduledTime !== next.scheduledTime ||
          current.status !== next.status ||
          current.platform !== next.platform ||
          current.isStory !== next.isStory ||
          current.media_product_type !== next.media_product_type ||
          JSON.stringify(current.media) !== JSON.stringify(next.media)
        ) {
          return true;
        }
        return false;
      }

      return true;
    }

    return false;
  }

  handleClick = (e) => {
    e.stopPropagation();
    this.props.onClick(this.props.post);
  };

  handleMouseEnter = (e) => {
    this.props.onHover && this.props.onHover(this.props.post, e);
  };

  handleMouseLeave = () => {
    this.props.onHover && this.props.onHover(null);
  };

  handleTimeClick = (e) => {
    const { post, onTimeClick } = this.props;
    const isScheduled =
      !post.status ||
      post.status === "SCHEDULED" ||
      post.status === "scheduled";
    if (isScheduled && onTimeClick) {
      e.stopPropagation();
      onTimeClick(post, e);
    }
  };

  render() {
    const {
      post,
      onClick,
      onTimeClick,
      compact = false,
      accountMap = {},
    } = this.props;

    const displaysUrl = getDisplayMediaUrl(post);
    const displayMediaUrl = displaysUrl ? ensureHttps(displaysUrl) : null;
    const hasImage = !!displayMediaUrl;
    const isVideo = postHasVideo(post);
    const timeStr = formatPostTime(post.scheduledTime || post.createdAt);
    const isScheduled =
      !post.status ||
      post.status === "SCHEDULED" ||
      post.status === "scheduled";

    const isStory = post.isStory || post.media_product_type === "STORY";
    const storyIsActive = isStory && isStoryActive(post);

    if (compact) {
      const cardClasses = storyIsActive
        ? "bg-slate-50 border-amber-200/60 ring-1 ring-amber-100"
        : "bg-white border-blue-200/60 hover:border-blue-300";

      return (
        <div
          onClick={this.handleClick}
          onMouseEnter={this.handleMouseEnter}
          onMouseLeave={this.handleMouseLeave}
          className={cn(
            "group flex items-center justify-between px-2 py-1 border rounded-md transition-all cursor-pointer h-7 box-border gap-2 shadow-sm hover:shadow-md",
            cardClasses,
          )}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <StatusIcon
              status={post.status}
              isStory={isStory}
              isActive={storyIsActive}
            />
            <span className="font-semibold text-[10px] text-slate-600 font-sans leading-tight truncate">
              {timeStr}
            </span>
          </div>
          <PlatformBadge
            platform={post.platform}
            className="w-3.5 h-3.5 flex-shrink-0"
            showBackground={false}
          />
        </div>
      );
    }

    return (
      <div
        onClick={this.handleClick}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        className={cn(
          "group flex flex-col bg-white border border-slate-200 rounded-lg transition-all cursor-pointer mb-3 overflow-hidden",
          "hover:border-blue-400/50 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 duration-200",
          storyIsActive ? "ring-2 ring-emerald-400/30 border-emerald-200" : "",
        )}
      >
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-white">
          <div
            className={cn(
              "flex items-center gap-1.5",
              isScheduled &&
                "cursor-pointer hover:bg-slate-50 px-1.5 -ml-1 py-0.5 rounded transition-colors",
            )}
            onClick={this.handleTimeClick}
          >
            <StatusIcon
              status={post.status}
              isStory={isStory}
              isActive={storyIsActive}
            />
            {post.contentSource === "custom" && (
              <span
                className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-purple-100 text-purple-700"
                title="This post has customized content (not synced with group template)"
              >
                Customized
              </span>
            )}
            <span
              className={cn(
                "text-[11px] font-bold tracking-tight",
                isScheduled ? "text-slate-700" : "text-slate-500",
              )}
            >
              {timeStr}
            </span>
          </div>
          <PlatformBadge
            platform={post.platform}
            className="w-4 h-4"
            showBackground={false}
          />
        </div>

        <div className="relative w-full bg-white">
          {hasImage ? (
            <div className="relative w-full aspect-[16/9] overflow-hidden bg-slate-100">
              <img
                src={displayMediaUrl}
                alt="Post media"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute top-2 left-2 bg-black/40 backdrop-blur-md px-1.5 py-1 rounded-md text-white shadow-sm ring-1 ring-white/10">
                <MediaTypeIcon
                  type={
                    post.mediaType ||
                    (isVideo ? "video" : hasImage ? "image" : "text")
                  }
                />
              </div>
            </div>
          ) : (
            <div className="aspect-[16/9] p-3 flex flex-col relative group-hover:bg-slate-50/50 transition-colors overflow-hidden">
              <div className="absolute top-0 left-0 w-[3px] h-full bg-slate-100"></div>
              <p className="text-xs text-slate-600 font-medium line-clamp-4 leading-relaxed whitespace-pre-line pl-1">
                {post.content || post.message || (
                  <span className="italic text-slate-400 font-normal">
                    No content...
                  </span>
                )}
              </p>
              <div className="mt-auto self-end opacity-20 group-hover:opacity-50 transition-opacity">
                <MediaTypeIcon type="text" />
              </div>
            </div>
          )}
        </div>

        <div className="px-3 py-2 bg-white border-t border-slate-50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative flex-shrink-0">
              {(() => {
                const accountId =
                  post.account?.id ||
                  post.account?.providerId ||
                  post.accountId;
                const freshAccount = accountMap[accountId];
                return (
                  <AccountAvatar
                    account={freshAccount || post.account}
                    size="xs"
                    className="border-slate-100 shadow-sm"
                  />
                );
              })()}
            </div>

            <span className="text-[11px] font-medium text-slate-600 truncate group-hover:text-slate-900 transition-colors">
              {(() => {
                const accountId =
                  post.account?.id ||
                  post.account?.providerId ||
                  post.accountId;
                const freshAccount = accountMap[accountId];
                return (
                  freshAccount?.name || post.account?.name || "Unknown Account"
                );
              })()}
            </span>
          </div>
        </div>
      </div>
    );
  }
}
export default CalendarPostCard;
