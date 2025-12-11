import React, { useState } from 'react';
import MediaPlaceholder from './MediaPlaceholder';
import CarouselView from './CarouselView';
import GridView from './GridView';

/**
 * Unified Media Display Component
 * 
 * Handles all media rendering across the application.
 * Supports multiple display modes and media types.
 * 
 * @param {Array} media - Array of media items [{ type, url, thumbnailUrl }]
 * @param {string} mediaType - Type of media ('video'|'carousel'|'image'|'link'|'text')
 * @param {string} mode - Display mode ('grid'|'single'|'carousel'|'story'|'reel')
 * @param {number} activeIndex - Current active media index (for carousel)
 * @param {Function} onMediaClick - Click handler for media items
 * @param {Function} onPrev - Handler for previous navigation
 * @param {Function} onNext - Handler for next navigation
 * @param {boolean} showNavigation - Show carousel navigation controls
 * @param {string} className - Additional CSS classes
 */
const MediaDisplay = ({
  media = [],
  mediaType = 'text', // eslint-disable-line no-unused-vars
  mode = 'grid',
  activeIndex: externalActiveIndex,
  onMediaClick,
  onPrev,
  onNext,
  showNavigation = true,
  className = ''
}) => {
  // Internal state for carousel when not controlled externally
  const [internalIndex, setInternalIndex] = useState(0);

  // Use external index if provided, otherwise use internal
  const activeIndex = externalActiveIndex !== undefined ? externalActiveIndex : internalIndex;

  // No media - show placeholder
  if (!media || media.length === 0) {
    return (
      <MediaPlaceholder
        dark={mode === 'reel' || mode === 'story'}
        className={className}
      />
    );
  }

  // Navigation handlers
  const handlePrev = () => {
    if (onPrev) {
      onPrev();
    } else {
      setInternalIndex(prev => Math.max(0, prev - 1));
    }
  };

  const handleNext = () => {
    if (onNext) {
      onNext();
    } else {
      setInternalIndex(prev => Math.min(media.length - 1, prev + 1));
    }
  };

  // Single media (not carousel mode)
  if (media.length === 1 && mode !== 'carousel') {
    const item = media[0];
    const isVideo = item.type === 'video';
    const isReelOrStory = mode === 'reel' || mode === 'story';

    return (
      <div
        className={`relative ${className}`}
        onClick={() => onMediaClick?.(0)}
      >
        {isVideo ? (
          <video
            src={item.url}
            poster={item.thumbnailUrl}
            className="w-full h-full object-cover"
            controls={!isReelOrStory}
            playsInline
            autoPlay={isReelOrStory}
            muted={isReelOrStory}
            loop={isReelOrStory}
          />
        ) : (
          <img
            src={item.url || item.thumbnailUrl}
            alt="Media"
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  // Carousel mode - slideshow with navigation
  if (mode === 'carousel' || mode === 'story' || mode === 'reel') {
    return (
      <CarouselView
        media={media}
        activeIndex={activeIndex}
        onPrev={handlePrev}
        onNext={handleNext}
        showNavigation={showNavigation && media.length > 1}
        isReelOrStory={mode === 'reel' || mode === 'story'}
        className={className}
      />
    );
  }

  // Grid mode - Instagram/Facebook style grid
  return (
    <GridView
      media={media}
      onMediaClick={onMediaClick}
      className={className}
    />
  );
};

export default MediaDisplay;
