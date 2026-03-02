import React, { Component } from "react";
import {
  HiEye,
  HiHeart,
  HiChatBubbleLeft,
  HiShare,
  HiBookmark,
  HiPlay,
  HiPhoto,
  HiFilm,
  HiSignal,
  HiDocumentText,
} from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";
import { formatNumber } from "@/shared/utils/formatters";
import { formatDate } from "@/shared/utils/dateUtils";
import { hasFeature } from "../../utils/platformConfig";
import { shallowEqual } from "@/shared/utils/memoization";

class ContentCard extends Component {
  shouldComponentUpdate(nextProps, nextState) {
    return (
      !shallowEqual(this.props, nextProps) ||
      !shallowEqual(this.state, nextState)
    );
  }
  static defaultProps = {
    item: {},
    platform: "facebook",
    className: "",
  };

  getMediaTypeInfo() {
    const { item } = this.props;
    const type = item.mediaType?.toLowerCase();

    if (type === "reel" || type === "reels") {
      return { MediaIcon: HiFilm, typeLabel: "Reel" };
    }
    if (type === "video") {
      return { MediaIcon: HiPlay, typeLabel: "Video" };
    }
    if (type === "story") {
      return { MediaIcon: HiSignal, typeLabel: "Story" };
    }
    if (type === "carousel" || type === "carousel_album") {
      return { MediaIcon: MdAutoAwesomeMotion, typeLabel: "Carousel" };
    }
    if (type === "text") {
      return { MediaIcon: HiDocumentText, typeLabel: "Text" };
    }
    if (type === "link") {
      return { MediaIcon: HiDocumentText, typeLabel: "Link" };
    }
    if (type === "photo" || type === "image") {
      return { MediaIcon: HiPhoto, typeLabel: "Photo" };
    }
    return { MediaIcon: HiPhoto, typeLabel: "Post" };
  }

  render() {
    const { item, platform, className } = this.props;
    const { MediaIcon, typeLabel } = this.getMediaTypeInfo();
    const isVideoType = ["video", "reel", "reels"].includes(
      item.mediaType?.toLowerCase(),
    );
    const caption = item.caption || item.description || "";

    return (
      <div
        onClick={this.props.onClick}
        className={`flex-shrink-0 w-56 flex flex-col h-full bg-white border border-slate-100 rounded-xl overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group ${className}`}
      >
        {/* Media Thumbnail */}
        <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden shrink-0">
          {item.thumbnail ? (
            <img
              src={item.thumbnail}
              alt={caption}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-50">
              <MediaIcon className="w-12 h-12" />
            </div>
          )}

          {/* Type Badge - Clean Pill */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-[10px] font-bold text-slate-800 shadow-sm">
            <MediaIcon className="w-3 h-3" />
            <span className="uppercase tracking-wider">{typeLabel}</span>
          </div>

          {/* Play Icon (if video) */}
          {isVideoType && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/40 text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
                <HiPlay className="w-6 h-6 ml-0.5" fill="currentColor" />
              </div>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-4 flex flex-col flex-1">
          {/* Caption */}
          <div className="mb-4">
            <p
              className={`text-sm font-medium leading-relaxed line-clamp-2 min-h-[40px] ${caption ? "text-slate-800" : "text-slate-400 italic"}`}
            >
              {caption || "No caption provided"}
            </p>
            <p className="text-[11px] text-slate-400 mt-2 font-medium">
              {formatDate(item.createdTime || item.date, "MMMM d, yyyy")}
            </p>
          </div>

          {/* Stats Grid - High Density but Clean (Monochrome) */}
          <div className="grid grid-cols-2 gap-y-2 gap-x-4 pt-3 border-t border-slate-50 mt-auto">
            {/* Views */}
            <div className="flex items-center gap-2" title="Views">
              <div className="p-1 rounded bg-slate-50 text-slate-500">
                <HiEye className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {formatNumber(item.metrics?.views || 0)}
              </span>
            </div>

            {/* Likes */}
            <div className="flex items-center gap-2" title="Likes">
              <div className="p-1 rounded bg-slate-50 text-slate-500">
                <HiHeart className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {formatNumber(item.metrics?.likes || 0)}
              </span>
            </div>

            {/* Comments */}
            <div className="flex items-center gap-2" title="Comments">
              <div className="p-1 rounded bg-slate-50 text-slate-500">
                <HiChatBubbleLeft className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {formatNumber(item.metrics?.comments || 0)}
              </span>
            </div>

            {/* Shares/Saves */}
            {(hasFeature(platform, "shares") ||
              hasFeature(platform, "saves")) && (
              <div
                className="flex items-center gap-2"
                title={hasFeature(platform, "shares") ? "Shares" : "Saves"}
              >
                <div className="p-1 rounded bg-slate-50 text-slate-500">
                  {hasFeature(platform, "shares") ? (
                    <HiShare className="w-3.5 h-3.5" />
                  ) : (
                    <HiBookmark className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="text-xs font-bold text-slate-700">
                  {formatNumber(
                    item.metrics?.shares || item.metrics?.saves || 0,
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ContentCard;
