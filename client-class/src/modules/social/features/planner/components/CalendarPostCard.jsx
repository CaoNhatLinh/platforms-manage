import React, { Component, PureComponent } from "react";
import { FaRegCircle } from "react-icons/fa";
import {
  HiPhoto as MdPhotoLibrary,
  HiVideoCamera,
  HiLink as LinkIcon,
  HiClock,
  HiCheckCircle,
  HiXCircle,
} from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";
import { formatPostTime } from "@/shared/utils/dateUtils";
import { getDisplayMediaUrl, postHasVideo } from "@/shared/utils/mediaUtils";

import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import { cn } from "@/shared/utils/uiUtils";
import { ensureHttps } from "@/shared/utils/formatters";

const isStoryActive = (post) => {
  if (!post.isStory && post.media_product_type !== "STORY") return false;

  const publishedAt = post.publishedAt || post.createdAt;
  if (!publishedAt) return false;

  const publishTime = new Date(publishedAt).getTime();
  const now = Date.now();
  const twentyFourHours = 24 * 60 * 60 * 1000;

  return now - publishTime < twentyFourHours;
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

const MediaTypeIcon = ({ type }) => {
  const t = type?.toLowerCase();
  if (t === "video")
    return <HiVideoCamera size={14} className="text-white drop-shadow-md" />;
  if (t === "carousel")
    return (
      <MdAutoAwesomeMotion size={14} className="text-white drop-shadow-md" />
    );
  if (t === "link")
    return <LinkIcon size={14} className="text-white drop-shadow-md" />;
  if (t === "text")
    return <span className="text-slate-400 font-bold text-xs">Aa</span>;
  return <MdPhotoLibrary size={14} className="text-white drop-shadow-md" />;
};

class CalendarPostCard extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      isHovered: false,
    };
  }
  /**
   * Performance optimization for calendar view
   * Calendar may render 100+ cards - prevent unnecessary re-renders
   */
  shouldComponentUpdate(nextProps) {
    // Check all relevant props
    if (
      this.props.post !== nextProps.post ||
      this.props.compact !== nextProps.compact ||
      this.props.onClick !== nextProps.onClick ||
      this.props.onTimeClick !== nextProps.onTimeClick ||
      this.props.onHover !== nextProps.onHover
    ) {
      // For object props, do shallow key comparison
      if (this.props.post !== nextProps.post) {
        const current = this.props.post || {};
        const next = nextProps.post || {};

        // Check key fields that affect rendering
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
        // Post object reference changed but key fields are same - skip re-render
        return false;
      }

      return true;
    }

    return false;
  }

  render() {
    const {
      post,
      onClick,
      onTimeClick,
      compact = false,
      accountMap = {},
    } = this.props;

    // Performance: Avoid expensive calculations if possible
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

    // ----- COMPACT VIEW (Month/Day small slots) -----
    if (compact) {
      const cardClasses = storyIsActive
        ? "bg-slate-50 border-amber-200/60 ring-1 ring-amber-100"
        : "bg-white border-blue-200/60 hover:border-blue-300";

      return (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onClick(post);
          }}
          onMouseEnter={(e) =>
            this.props.onHover && this.props.onHover(post, e)
          }
          onMouseLeave={() => this.props.onHover && this.props.onHover(null)}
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

    // ----- FULL VIEW (Week/List) -----
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          onClick(post);
        }}
        onMouseEnter={(e) => this.props.onHover && this.props.onHover(post, e)}
        onMouseLeave={() => this.props.onHover && this.props.onHover(null)}
        className={cn(
          "group flex flex-col bg-white border border-slate-200 rounded-lg transition-all cursor-pointer mb-3 overflow-hidden",
          "hover:border-blue-400/50 hover:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 duration-200",
          storyIsActive ? "ring-2 ring-emerald-400/30 border-emerald-200" : "",
        )}
      >
        {/* HEADER: Time & Platform */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-white">
          <div
            className={cn(
              "flex items-center gap-1.5",
              isScheduled &&
                "cursor-pointer hover:bg-slate-50 px-1.5 -ml-1 py-0.5 rounded transition-colors",
            )}
            onClick={(e) => {
              if (isScheduled && onTimeClick) {
                e.stopPropagation();
                onTimeClick(post, e);
              }
            }}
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

        {/* BODY: Content Preview */}
        <div className="relative w-full bg-white">
          {hasImage ? (
            <div className="relative w-full aspect-[16/9] overflow-hidden bg-slate-100">
              <img
                src={displayMediaUrl}
                alt="Post media"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              {/* Media Type Badge */}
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
