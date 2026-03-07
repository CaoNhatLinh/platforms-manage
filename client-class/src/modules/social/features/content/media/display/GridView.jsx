import React, { Component } from "react";

import { HiPlay } from "react-icons/hi2";

import { getMediaUrl } from "../../../../utils/mediaUtils";

class GridView extends Component {
  handleMediaClick = (index) => {
    const { onMediaClick } = this.props;
    onMediaClick?.(index);
  };

  handleMediaClickFromData = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    this.handleMediaClick(index);
  };

  handleVideoMouseOver = (e) => {
    e.target.play().catch(() => {});
  };

  handleVideoMouseOut = (e) => {
    e.target.pause();
    e.target.currentTime = 0;
  };

  renderMediaItem = (item, idx, itemClass = "aspect-square") => {
    const isVideo = item.type === "video" || item.type?.startsWith("video");
    const thumbnailSrc = getMediaUrl(item);

    if (!thumbnailSrc) {
      return (
        <div
          key={idx}
          className={`relative ${itemClass} overflow-hidden cursor-pointer bg-slate-200 flex items-center justify-center`}
          data-index={idx}
          onClick={this.handleMediaClickFromData}
        >
          {isVideo ? (
            <div className="w-12 h-12 rounded-full bg-slate-300 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-slate-500"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          ) : (
            <svg
              className="w-10 h-10 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          )}
        </div>
      );
    }

    return (
      <div
        key={idx}
        className={`relative ${itemClass} overflow-hidden cursor-pointer hover:opacity-95 transition-opacity`}
        data-index={idx}
        onClick={this.handleMediaClickFromData}
      >
        {isVideo ? (
          <video
            src={thumbnailSrc}
            className="w-full h-full object-cover"
            muted
            playsInline
            loop={false}
            onMouseOver={this.handleVideoMouseOver}
            onMouseOut={this.handleVideoMouseOut}
          />
        ) : (
          <img
            src={thumbnailSrc}
            alt={`Media ${idx + 1}`}
            className="w-full h-full object-cover"
          />
        )}

        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-black/60 flex items-center justify-center backdrop-blur-sm">
              <HiPlay size={24} className="text-white ml-1" />
            </div>
          </div>
        )}
      </div>
    );
  };

  render() {
    const { media, className = "" } = this.props;

    if (!media || media.length === 0) return null;

    const count = media.length;

    if (count === 1) {
      return (
        <div className={`relative w-full ${className}`}>
          {this.renderMediaItem(media[0], 0, "aspect-square")}
        </div>
      );
    }

    if (count === 2) {
      return (
        <div className={`grid grid-rows-2 gap-0.5 ${className}`}>
          {media.map((item, idx) =>
            this.renderMediaItem(item, idx, "aspect-[2/1]"),
          )}
        </div>
      );
    }

    return (
      <div className={`grid grid-cols-2 gap-0.5 ${className}`}>
        {media.slice(0, 4).map((item, idx) => {
          const itemClass =
            count === 3 && idx === 0
              ? "col-span-2 aspect-[2/1]"
              : "aspect-square";
          const showOverlay = idx === 3 && count > 4;

          return (
            <div key={idx} className={`relative ${itemClass}`}>
              {this.renderMediaItem(item, idx, "w-full h-full")}
              {showOverlay && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-2xl font-bold pointer-events-none">
                  +{count - 4}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
}

export default GridView;
