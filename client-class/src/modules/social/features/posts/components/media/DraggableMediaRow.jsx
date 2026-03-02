/**
 * DraggableMediaRow Component
 *
 * A reusable row component for media items (video/image) with drag-and-drop support.
 * Used in ReelComposer and StoryComposer for bulk media management.
 *
 * Features:
 * - Drag handle for reordering
 * - Compact row layout (thumbnail + metadata)
 * - Checkbox for multi-select
 * - Edit/Remove actions
 */
import React, { Component } from "react";
import { HiBars3, HiPencil, HiXMark, HiPlay, HiPhoto } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";
import { formatDurationShort, formatFileSize } from "@/shared/utils/formatters";
import { withSortableItem, ItemTypes } from "@/shared/hoc/dndHoc";

/**
 * @param {Object} props
 * @param {Object} props.item - Media item (reel/story media)
 * @param {number} props.index - Current index in list
 * @param {boolean} props.isSelected - Is this item currently selected
 * @param {boolean} props.isChecked - Is this item checked (multi-select)
 * @param {(index: number) => void} props.onSelect - Select handler
 * @param {(index: number) => void} props.onToggleCheck - Toggle check handler
 * @param {(index: number) => void} props.onEdit - Edit handler
 * @param {(index: number) => void} props.onRemove - Remove handler
 * @param {(dragIndex: number, hoverIndex: number) => void} props.onMove - Move handler for reordering (handled by HOC)
 * @param {'reel'|'story'} props.variant - Styling variant
 * @param {React.Ref} props.dragDropRef - Ref provided by withSortableItem HOC
 * @param {boolean} props.isDragging - Is this item currently being dragged (provided by HOC)
 */
class DraggableMediaRow extends Component {
  render() {
    const {
      item,
      index,
      isSelected,
      isChecked,
      onSelect,
      onToggleCheck,
      onEdit,
      onRemove,
      variant = "reel",
      dragDropRef,
      isDragging,
    } = this.props;

    const isVideo =
      item.type === "video" ||
      item.file?.type?.startsWith("video/") ||
      item.url?.match(/\.(mp4|mov|avi|webm)$/i);
    const accentColor = variant === "reel" ? "blue" : "pink";

    return (
      <div
        ref={dragDropRef}
        onClick={() => onSelect(index)}
        className={cn(
          "flex items-center gap-3 p-2 rounded-lg border-2 transition-all cursor-pointer",
          isDragging
            ? "opacity-40 border-dashed"
            : isSelected
              ? `border-${accentColor}-500 bg-${accentColor}-50/50`
              : "border-transparent hover:border-slate-200 bg-white hover:bg-slate-50",
          isSelected && variant === "reel" && "border-blue-500 bg-blue-50/50",
          isSelected && variant === "story" && "border-pink-500 bg-pink-50/50",
        )}
        style={{ opacity: isDragging ? 0.4 : 1 }}
      >
        {/* Drag Handle */}
        <div
          className="cursor-grab active:cursor-grabbing p-1 text-slate-400 hover:text-slate-600 shrink-0"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <HiBars3 size={18} />
        </div>

        {/* Checkbox */}
        <div
          className="shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCheck(index);
          }}
        >
          <div
            className={cn(
              "w-5 h-5 rounded border-2 transition-colors flex items-center justify-center cursor-pointer",
              isChecked
                ? variant === "reel"
                  ? "bg-blue-600 border-blue-600"
                  : "bg-pink-600 border-pink-600"
                : "border-slate-300 hover:border-slate-400",
            )}
          >
            {isChecked && (
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Thumbnail */}
        <div className="relative w-14 h-10 rounded overflow-hidden bg-slate-100 shrink-0">
          {isVideo ? (
            <>
              <video
                src={item.url}
                className="w-full h-full object-cover"
                muted
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <HiPlay size={16} className="text-white" />
              </div>
            </>
          ) : (
            <img src={item.url} alt="" className="w-full h-full object-cover" />
          )}
        </div>

        {/* Media Info */}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-slate-800 truncate">
            {item.title || item.name || `Media ${index + 1}`}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {isVideo ? (
              <span className="flex items-center gap-1">
                <HiPlay size={10} />
                {formatDurationShort(item.duration || 0)}
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <HiPhoto size={10} />
                Image
              </span>
            )}
            {(item.file?.size || item.size) && (
              <span>• {formatFileSize(item.file?.size || item.size)}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(index);
            }}
            className={cn(
              "p-1.5 rounded-full transition-colors",
              variant === "reel"
                ? "text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                : "text-slate-400 hover:text-pink-600 hover:bg-pink-50",
            )}
            title="Edit"
          >
            <HiPencil size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(index);
            }}
            className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Remove"
          >
            <HiXMark size={14} />
          </button>
        </div>

        {/* Index Badge */}
        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-500 shrink-0">
          {index + 1}
        </div>
      </div>
    );
  }
}

const DraggableMediaRowWithSortable = withSortableItem(
  DraggableMediaRow,
  ItemTypes.MEDIA_ROW || "MEDIA_ROW",
);
export default DraggableMediaRowWithSortable;
