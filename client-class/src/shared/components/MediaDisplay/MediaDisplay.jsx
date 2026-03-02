import React, { Component } from "react";
import MediaPlaceholder from "./MediaPlaceholder";
import CarouselView from "./CarouselView";
import GridView from "./GridView";
import { getMediaUrl } from "@/shared/utils/mediaUtils";
import CustomVideoPlayer from "./CustomVideoPlayer";

/**
 * Unified Media Display Component
 * Handles all media rendering across the application.
 */
class MediaDisplay extends Component {
  constructor(props) {
    super(props);
    this.state = {
      internalIndex: props.activeIndex || 0,
    };
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    const { activeIndex: externalActiveIndex } = nextProps;
    if (
      typeof externalActiveIndex === "number" &&
      externalActiveIndex >= 0 &&
      externalActiveIndex !== prevState.internalIndex
    ) {
      return {
        internalIndex: externalActiveIndex,
      };
    }
    return null;
  }

  handlePrev = () => {
    const { onPrev } = this.props;
    if (onPrev) {
      onPrev();
    } else {
      this.setState((prev) => ({
        internalIndex: Math.max(0, prev.internalIndex - 1),
      }));
    }
  };

  handleNext = () => {
    const { onNext, media = [] } = this.props;
    if (onNext) {
      onNext();
    } else {
      this.setState((prev) => ({
        internalIndex: Math.min(media.length - 1, prev.internalIndex + 1),
      }));
    }
  };

  render() {
    const {
      media = [],
      mode = "grid",
      activeIndex: externalActiveIndex,
      onPrev,
      onNext,
      onMediaClick,
      showNavigation = true,
      className = "",
    } = this.props;
    const { internalIndex } = this.state;

    const activeIndex =
      externalActiveIndex !== undefined ? externalActiveIndex : internalIndex;

    // No media
    if (!media || media.length === 0) {
      return (
        <MediaPlaceholder
          dark={mode === "reel" || mode === "story"}
          className={className}
        />
      );
    }

    // Single media (not carousel mode)
    if (media.length === 1 && mode !== "carousel") {
      const item = media[0];
      const isVideo = item.type === "video" || item.type?.startsWith("video");
      const isReelOrStory = mode === "reel" || mode === "story";
      const mediaUrl = getMediaUrl(item);

      // Nếu không có URL, hiển thị placeholder với icon
      if (!mediaUrl) {
        return (
          <div
            className={`relative bg-slate-200 flex items-center justify-center ${className}`}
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
        <div
          className={`relative ${className}`}
          onClick={() => onMediaClick?.(0)}
        >
          {isVideo ? (
            <CustomVideoPlayer
              src={mediaUrl}
              poster={item.thumbnailUrl}
              autoPlay={isReelOrStory}
              muted={isReelOrStory}
              loop={isReelOrStory}
              className="w-full h-full"
            />
          ) : (
            <img
              src={mediaUrl}
              alt="Media"
              className="w-full h-full object-cover"
            />
          )}
        </div>
      );
    }

    // Carousel mode (or story/reel)
    if (mode === "carousel" || mode === "story" || mode === "reel") {
      return (
        <CarouselView
          media={media}
          activeIndex={activeIndex}
          onPrev={onPrev || this.handlePrev}
          onNext={onNext || this.handleNext}
          showNavigation={showNavigation && media.length > 1}
          isReelOrStory={mode === "reel" || mode === "story"}
          className={className}
        />
      );
    }

    // Default: Grid mode
    return (
      <GridView
        media={media}
        onMediaClick={onMediaClick}
        className={className}
      />
    );
  }
}

export default MediaDisplay;
