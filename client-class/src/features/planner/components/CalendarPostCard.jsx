import React, { Component } from "react";
import {
  Facebook,
  Instagram,
  Image as ImageIcon,
  Video,
  Type,
  Calendar as CalendarIcon,
  Link as LinkIcon,
  LayoutGrid,
  Clock,
  CheckCircle,
  XCircle,
  Edit2,
  AlertCircle,
  Circle,
} from "lucide-react";
import { PlatformIcon } from "@/common/utils/platformUtils";
import { formatPostTime } from "@/common/utils/dateUtils";
import { getDisplayMediaUrl, postHasVideo } from "@/common/utils/mediaUtils";


const isStoryActive = (post) => {
  if (!post.isStory && post.media_product_type !== 'STORY') return false;

  const publishedAt = post.publishedAt || post.createdAt;
  if (!publishedAt) return false;

  const publishTime = new Date(publishedAt).getTime();
  const now = Date.now();
  const twentyFourHours = 24 * 60 * 60 * 1000;

  return (now - publishTime) < twentyFourHours;
};

const StatusIcon = ({ status, isStory, isActive }) => {

  if (isStory && isActive) {
    return (
      <span className="flex items-center gap-1 px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-[10px] font-bold">
        <Circle size={6} className="fill-green-500 text-green-500" />
        Active
      </span>
    );
  }

  const s = status?.toUpperCase();
  if (s === "PUBLISHED")
    return <CheckCircle size={14} className="text-green-500" />;
  if (s === "FAILED") return <XCircle size={14} className="text-red-500" />;
  return <Clock size={14} className="text-amber-500" />;
};
const MediaTypeIcon = ({ type }) => {
  const t = type?.toLowerCase();
  if (t === "video")
    return <Video size={14} className="text-white drop-shadow-md" />;
  if (t === "carousel")
    return <LayoutGrid size={14} className="text-white drop-shadow-md" />;
  if (t === "link")
    return <LinkIcon size={14} className="text-white drop-shadow-md" />;
  if (t === "text")
    return <span className="text-slate-400 font-bold text-xs">Aa</span>;
  return <ImageIcon size={14} className="text-white drop-shadow-md" />;
};
class CalendarPostCard extends Component {
  render() {
    const { post, onClick, onTimeClick } = this.props;
    const displayMediaUrl = getDisplayMediaUrl(post);
    const hasImage = !!displayMediaUrl;
    const isVideo = postHasVideo(post);
    const timeStr = formatPostTime(post.scheduledTime || post.createdAt);
    const isScheduled = !post.status || post.status === "SCHEDULED";


    const isStory = post.isStory || post.media_product_type === 'STORY';
    const storyIsActive = isStoryActive(post);

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          onClick(post);
        }}
        onMouseEnter={(e) => this.props.onHover && this.props.onHover(post, e)}
        onMouseLeave={() => this.props.onHover && this.props.onHover(null)}
        className="group flex flex-col gap-1.5 p-2 bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md rounded-lg transition-all cursor-pointer mb-2 min-h-[100px] relative"
      >
        <div className="flex items-center justify-between">
          <div
            className={`flex items-center gap-1.5 font-bold text-xs px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors ${isScheduled ? "cursor-pointer" : ""
              }`}
            onClick={(e) => {
              if (isScheduled && onTimeClick) {
                e.stopPropagation();
                onTimeClick(post, e);
              }
            }}
          >
            <StatusIcon status={post.status} isStory={isStory} isActive={storyIsActive} />
            <span className={isScheduled ? "text-slate-700" : "text-slate-500"}>
              {timeStr}
            </span>
          </div>
        </div>
        {hasImage ? (
          <div className="relative h-[80px] w-full rounded-md overflow-hidden bg-slate-100 shadow-sm border border-slate-100">
            <img
              src={displayMediaUrl}
              alt="Post media"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-1.5 left-1.5">
              <MediaTypeIcon
                type={post.mediaType || (isVideo ? "video" : hasImage ? "image" : "text")}
              />
            </div>
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5 max-w-[70%] justify-end">
              <span className="text-[10px] font-medium text-white truncate drop-shadow-md hidden group-hover:block">
                {post.account?.name}
              </span>
              <PlatformIcon platform={post.platform} />
            </div>
          </div>
        ) : (
          <div className={`relative rounded-md p-2 h-[80px] flex flex-col justify-between border ${post.mediaType === 'link' ? 'bg-sky-50 border-sky-100' : 'bg-slate-50 border-slate-100'}`}>
            <p className="text-xs text-slate-700 font-medium line-clamp-3 leading-snug">
              {post.content || post.message || "No content"}
            </p>
            <div className="flex items-center justify-between mt-auto pt-1 border-t border-slate-200/50">
              <MediaTypeIcon type={post.mediaType || "text"} />
              <div className="flex items-center gap-1.5 max-w-[80%] justify-end">
                <span className="text-[10px] font-medium text-slate-500 truncate hidden group-hover:block">
                  {post.account?.name}
                </span>
                <PlatformIcon platform={post.platform} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
}
export default CalendarPostCard;