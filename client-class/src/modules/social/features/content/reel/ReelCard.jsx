import React from "react";

import { HiPlus, HiTrash } from "react-icons/hi2";

const BYTES_PER_MB = 1024 * 1024;

class ReelCard extends React.Component {
  render() {
    const {
      reel,
      reelIndex,
      isSelected,
      isChecked,
      hasSelection,
      onCardClick,
      onVideoMouseOver,
      onVideoMouseOut,
      onCheckboxClick,
      onOpenProEditor,
      onDeleteClick,
      getVideoThumbnail,
    } = this.props;

    const thumbnailSrc = reel.thumbnailUrl || getVideoThumbnail(reel.url);

    return (
      <div
        data-reel-index={reelIndex}
        onClick={onCardClick}
        className={`aspect-[9/16] relative group rounded-2xl overflow-hidden cursor-pointer border-2 transition-all duration-500 bg-zinc-900 ${
          isSelected
            ? "border-blue-500 shadow-xl shadow-blue-100 scale-[1.02] z-10"
            : "border-transparent ring-1 ring-slate-200/50 grayscale-[0.3] hover:grayscale-0 hover:ring-slate-300"
        }`}
      >
        <div className="absolute inset-0">
          {thumbnailSrc ? (
            <img
              src={thumbnailSrc}
              alt={reel.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
          ) : (
            <video
              src={reel.url}
              className="w-full h-full object-cover"
              muted
              loop={true}
              playsInline
              onMouseOver={onVideoMouseOver}
              onMouseOut={onVideoMouseOut}
            />
          )}
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-80 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none" />

        <div className="absolute top-3 right-3 z-20">
          {reel.progress < 100 ? (
            <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <div
              className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${isChecked ? "bg-blue-600 text-white" : "bg-black/20 border border-white/40 hover:bg-black/40"}`}
              data-reel-index={reelIndex}
              onClick={onCheckboxClick}
            >
              {isChecked && (
                <svg
                  className="w-2.5 h-2.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </div>
          )}
        </div>

        <div className="absolute top-3 left-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-2 group-hover:translate-x-0 z-20">
          <button
            data-reel-index={reelIndex}
            onClick={onOpenProEditor}
            className="w-7 h-7 flex items-center justify-center bg-white text-slate-900 rounded-md hover:bg-blue-600 hover:text-white transition-colors"
          >
            <HiPlus size={14} />
          </button>
          <button
            data-reel-index={reelIndex}
            onClick={onDeleteClick}
            className="w-7 h-7 flex items-center justify-center bg-white text-slate-900 rounded-md hover:bg-red-600 hover:text-white transition-colors"
          >
            <HiTrash size={14} />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-3 z-10">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-xs font-semibold bg-blue-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wide">
              Reel
            </span>
            {reel.scheduledTime && (
              <span className="text-xs font-semibold bg-amber-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wide">
                Scheduled
              </span>
            )}
          </div>
          <p className="font-bold text-xs text-white truncate drop-shadow-md mb-1">
            {reel.title}
          </p>
          <div className="flex items-center justify-between text-xs font-bold text-white/50">
            <span>
              {((reel.bytes || 0) / BYTES_PER_MB).toFixed(1)} MB
            </span>
            {reel.duration && (
              <span>{Math.floor(reel.duration)}s</span>
            )}
          </div>
        </div>

        {hasSelection && !isSelected && (
          <div className="absolute inset-0 bg-slate-900/5 pointer-events-none group-hover:bg-transparent transition-colors duration-300 transition-opacity" />
        )}
      </div>
    );
  }
}

export default ReelCard;
