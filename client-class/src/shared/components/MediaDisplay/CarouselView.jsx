import React, { Component } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import CustomVideoPlayer from "./CustomVideoPlayer";

/**
 * L?y URL hi?n th? t? media item
 */
const getMediaUrl = (item) => {
  if (!item) return null;
  if (item.url) return item.url;
  if (item.thumbnailUrl) return item.thumbnailUrl;
  if (item.file && item.file instanceof File) {
    return URL.createObjectURL(item.file);
  }
  return null;
};

/**
 * Carousel View Component
 * Displays media in slideshow format with navigation
 */
class CarouselView extends Component {
  handlePrev = (e) => {
    e.stopPropagation();
    const { onPrev } = this.props;
    onPrev?.();
  };

  handleNext = (e) => {
    e.stopPropagation();
    const { onNext } = this.props;
    onNext?.();
  };

  render() {
    const {
      media,
      activeIndex = 0,
      showNavigation = true,
      isReelOrStory = false,
      className = "",
    } = this.props;

    if (!media || media.length === 0) return null;

    const currentMedia = media[activeIndex] || media[0];
    const isVideo =
      currentMedia.type === "video" || currentMedia.type?.startsWith("video");
    const mediaUrl = getMediaUrl(currentMedia);

    // N?u kh�ng c� URL, hi?n th? placeholder
    if (!mediaUrl) {
      return (
        <div
          className={`relative w-full h-full bg-slate-200 flex items-center justify-center ${className}`}
        >
          {isVideo ? (
            <div className="w-16 h-16 rounded-full bg-slate-300 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-slate-500"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          ) : (
            <svg
              className="w-12 h-12 text-slate-400"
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
      <div className={`relative w-full h-full ${className}`}>
        {isVideo ? (
          <CustomVideoPlayer
            src={mediaUrl}
            poster={currentMedia.thumbnailUrl}
            autoPlay={isReelOrStory}
            muted={isReelOrStory}
            loop={isReelOrStory}
            className="w-full h-full"
          />
        ) : (
          <img
            src={mediaUrl}
            alt={`Slide ${activeIndex + 1}`}
            className="w-full h-full object-cover"
          />
        )}
        {showNavigation && media.length > 1 && (
          <>
            <button
              onClick={this.handlePrev}
              className={`absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70 transition-opacity ${
                activeIndex === 0 ? "invisible" : ""
              }`}
              disabled={activeIndex === 0}
            >
              <HiChevronLeft size={20} />
            </button>
            <button
              onClick={this.handleNext}
              className={`absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70 transition-opacity ${
                activeIndex === media.length - 1 ? "invisible" : ""
              }`}
              disabled={activeIndex === media.length - 1}
            >
              <HiChevronRight size={20} />
            </button>
          </>
        )}
        {media.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {media.map((_, idx) => (
              <div
                key={idx}
                className={`w-1.5 h-1.5 rounded-full shadow-sm transition-colors ${
                  idx === activeIndex ? "bg-blue-500" : "bg-white/70"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
}

export default CarouselView;
