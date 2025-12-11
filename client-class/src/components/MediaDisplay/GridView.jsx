import React from 'react';
import { Layers } from 'lucide-react';

/**
 * Grid View Component
 * Displays media in grid layout (supports 1-4+ items)
 * Implements Facebook/Instagram grid patterns
 */
const GridView = ({ 
  media, 
  onMediaClick,
  className = '' 
}) => {
  if (!media || media.length === 0) return null;

  const count = media.length;

  // Single media - full width
  if (count === 1) {
    const item = media[0];
    const isVideo = item.type === 'video';

    return (
      <div 
        className={`relative w-full cursor-pointer ${className}`}
        onClick={() => onMediaClick?.(0)}
      >
        {isVideo ? (
          <video
            src={item.url}
            poster={item.thumbnailUrl}
            className="w-full h-full object-cover"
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

  // Multiple media - grid layout
  // 2 items: 50-50 split
  // 3 items: First item full width, next 2 split
  // 4+ items: 2x2 grid
  const gridClass = count === 2 
    ? 'grid grid-cols-2 gap-0.5' 
    : 'grid grid-cols-2 gap-0.5';

  return (
    <div className={`${gridClass} ${className}`}>
      {media.slice(0, 4).map((item, idx) => {
        const isVideo = item.type === 'video';
        
        // For 3 items, first item spans 2 columns
        const itemClass = count === 3 && idx === 0 
          ? 'col-span-2 aspect-[2/1]' 
          : 'aspect-square';

        // Show overlay "+N" for 4th item if more than 4 media
        const showOverlay = idx === 3 && count > 4;

        return (
          <div
            key={idx}
            className={`relative ${itemClass} overflow-hidden cursor-pointer hover:opacity-95 transition-opacity`}
            onClick={() => onMediaClick?.(idx)}
          >
            {isVideo ? (
              <video
                src={item.url}
                poster={item.thumbnailUrl}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={item.url || item.thumbnailUrl}
                alt={`Media ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            )}

            {/* Overlay for remaining items */}
            {showOverlay && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-2xl font-bold">
                +{count - 4}
              </div>
            )}

            {/* Carousel indicator badge (optional) */}
            {count > 1 && idx === 0 && (
              <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full backdrop-blur-sm border border-white/10">
                <Layers size={14} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default GridView;
