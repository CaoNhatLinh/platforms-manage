import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Carousel View Component
 * Displays media in slideshow format with navigation
 */
const CarouselView = ({
  media,
  activeIndex = 0,
  onPrev,
  onNext,
  showNavigation = true,
  isReelOrStory = false,
  className = ''
}) => {
  if (!media || media.length === 0) return null;

  const currentMedia = media[activeIndex] || media[0];
  const isVideo = currentMedia.type === 'video';

  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Media Content */}
      {isVideo ? (
        <video
          src={currentMedia.url}
          poster={currentMedia.thumbnailUrl}
          className="w-full h-full object-cover"
          controls={!isReelOrStory}
          playsInline
          autoPlay={isReelOrStory}
          muted={isReelOrStory}
          loop={isReelOrStory}
        />
      ) : (
        <img
          src={currentMedia.url || currentMedia.thumbnailUrl}
          alt={`Slide ${activeIndex + 1}`}
          className="w-full h-full object-cover"
        />
      )}

      {/* Navigation Buttons */}
      {showNavigation && media.length > 1 && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPrev?.();
            }}
            className={`absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70 transition-opacity ${activeIndex === 0 ? 'invisible' : ''
              }`}
            disabled={activeIndex === 0}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNext?.();
            }}
            className={`absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70 transition-opacity ${activeIndex === media.length - 1 ? 'invisible' : ''
              }`}
            disabled={activeIndex === media.length - 1}
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {media.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {media.map((_, idx) => (
            <div
              key={idx}
              className={`w-1.5 h-1.5 rounded-full shadow-sm transition-colors ${idx === activeIndex ? 'bg-blue-500' : 'bg-white/70'
                }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CarouselView;
