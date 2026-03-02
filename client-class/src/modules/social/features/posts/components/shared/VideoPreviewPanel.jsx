/**
 * VideoPreviewPanel Component
 *
 * Panel hiển thị video preview với controls edit, change
 * Reusable cho cả ReelEditor và ReelComposer
 */
import React from "react";
import { HiPlay, HiPencil, HiPhoto, HiArrowPath } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

const VideoPreviewPanel = ({
  videoUrl,
  thumbnailUrl,
  duration,
  aspectRatio = "9:16",
  onEdit,
  onChange,
  onChangeThumbnail,
  disabled = false,
  className,
}) => {
  // Format duration from seconds
  const formatDuration = (seconds) => {
    if (!seconds) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Aspect ratio to padding
  const aspectRatioMap = {
    "9:16": "aspect-[9/16]",
    "16:9": "aspect-video",
    "1:1": "aspect-square",
    "4:5": "aspect-[4/5]",
  };

  return (
    <div className={cn("relative", className)}>
      {/* Video Container */}
      <div
        className={cn(
          "relative rounded-lg overflow-hidden bg-black",
          aspectRatioMap[aspectRatio] || "aspect-[9/16]",
        )}
      >
        {videoUrl ? (
          <>
            <video
              src={videoUrl}
              poster={thumbnailUrl}
              className="w-full h-full object-contain"
              muted
              playsInline
            />

            {/* Play Overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 hover:opacity-100 transition-opacity">
              <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                <HiPlay size={24} className="text-slate-900 ml-1" />
              </div>
            </div>

            {/* Duration Badge */}
            {duration && (
              <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/70 rounded text-[10px] font-bold text-white">
                {formatDuration(duration)}
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60">
            <HiPhoto size={32} className="mb-2" />
            <span className="text-xs">No video selected</span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {!disabled && videoUrl && (
        <div className="flex gap-2 mt-3">
          {onChange && (
            <button
              type="button"
              onClick={onChange}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-md text-xs font-semibold text-slate-700 transition-colors"
            >
              <HiArrowPath size={14} />
              Change
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-md text-xs font-semibold text-slate-700 transition-colors"
            >
              <HiPencil size={14} />
              Edit
            </button>
          )}
          {onChangeThumbnail && (
            <button
              type="button"
              onClick={onChangeThumbnail}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-md text-xs font-semibold text-slate-700 transition-colors"
            >
              <HiPhoto size={14} />
              Cover
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default VideoPreviewPanel;
