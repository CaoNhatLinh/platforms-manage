import React, { Component } from "react";
import { FaGripVertical } from "react-icons/fa";
import { HiPencil, HiLink, HiTrash, HiFilm } from "react-icons/hi2";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { withDragDrop } from "@/shared/hoc/dndHoc.jsx";
import { ItemTypes } from "@/shared/hoc/dndConstants";
import { cn } from "@/shared/utils/uiUtils";

const formatBytes = (bytes, decimals = 2) => {
  if (!bytes) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
};

const formatDuration = (seconds) => {
  if (!seconds) return "";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
};

class SortableMediaItemBase extends Component {
  render() {
    const { file, index, onRemove, onEdit, dragDropRef, isDragging, isOver } =
      this.props;

    const isVideo =
      file.type?.startsWith("video") || file.resource_type === "video";
    const src =
      file.url || (file instanceof File ? URL.createObjectURL(file) : file);

    let details = "";
    if (file.bytes) {
      details = formatBytes(file.bytes);
    }

    if (isVideo && file.duration) {
      const durationStr = formatDuration(file.duration);
      details = details ? `${details} � ${durationStr}` : durationStr;
    }

    if (!details) {
      const width = file.width || "Unknown";
      const height = file.height || "Unknown";
      details =
        width !== "Unknown" && height !== "Unknown"
          ? `${width} � ${height}`
          : "Unknown size";
    }

    const style = {
      opacity: isDragging ? 0.5 : 1,
      borderColor: isOver ? "#3B82F6" : undefined,
      cursor: "grab",
    };

    return (
      <div
        ref={dragDropRef}
        style={style}
        className={cn(
          "flex items-center gap-4 p-4 bg-surface border border-border rounded-md transition-all",
          isDragging
            ? "shadow-lg z-10"
            : "hover:border-primary/50 hover:shadow-sm",
        )}
      >
        <div className="cursor-grab active:cursor-grabbing text-text-muted hover:text-text-secondary p-1 flex-shrink-0">
          <FaGripVertical size={16} />
        </div>
        <div className="w-20 h-20 flex-shrink-0 rounded-md overflow-hidden bg-background border border-border relative group">
          {isVideo ? (
            <>
              <video
                src={src}
                className="w-full h-full object-cover"
                draggable={false}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <HiFilm size={20} className="text-white" />
              </div>
            </>
          ) : (
            <img
              src={src}
              alt={`Media ${index + 1}`}
              className="w-full h-full object-cover"
              draggable={false}
            />
          )}
          {file.isLoading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-main truncate">
            {file.name || `Media ${index + 1}`}
          </p>
          <p className="text-xs text-text-muted mt-0.5">{details}</p>
          {file.isLoading && (
            <p className="text-xs text-primary mt-1 animate-pulse">
              Uploading...
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => onEdit?.(index)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary bg-background border border-border rounded-md hover:bg-secondary/10 hover:border-primary/30 hover:text-primary transition-all"
          >
            <HiPencil size={14} />
            <span>Edit</span>
          </button>
          <button className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-text-secondary bg-background border border-border rounded-md hover:bg-secondary/10 hover:border-primary/30 hover:text-primary transition-all">
            <HiLink size={14} />
            <span>Add link</span>
          </button>
          <button
            onClick={() => onRemove(index)}
            className="p-2 text-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-md transition-all"
          >
            <HiTrash size={16} />
          </button>
        </div>
      </div>
    );
  }
}

// Wrap v?i HOC react-dnd
const SortableMediaItem = withDragDrop(SortableMediaItemBase, ItemTypes.MEDIA);

// ==========================================
// StoryMediaList - Main Class Component
// ==========================================
class StoryMediaList extends Component {
  // H�m di chuy?n item trong danh s�ch
  moveItem = (dragIndex, hoverIndex) => {
    const { media, setMedia } = this.props;
    const dragItem = media[dragIndex];
    const newMedia = [...media];
    newMedia.splice(dragIndex, 1);
    newMedia.splice(hoverIndex, 0, dragItem);
    setMedia(newMedia);
  };

  render() {
    const { media = [], onRemoveMedia, onEditMedia, isUploading } = this.props;

    if (!media || (media.length === 0 && !isUploading)) {
      return null;
    }

    const validMedia = media.filter((m) => m && m.id);

    return (
      <div className="flex flex-col gap-2">
        <div className="px-1">
          <h4 className="text-sm font-semibold text-text-main">Media</h4>
          <p className="text-xs text-text-muted">
            You can upload up to 10 images and videos.
          </p>
        </div>
        <DndProvider backend={HTML5Backend}>
          <div className="flex flex-col gap-2">
            {validMedia.map((file, index) => (
              <SortableMediaItem
                key={file.id}
                dragId={file.id}
                dragData={{ id: file.id }}
                file={file}
                index={index}
                onRemove={onRemoveMedia}
                onEdit={onEditMedia}
                moveItem={this.moveItem}
              />
            ))}
          </div>
        </DndProvider>
      </div>
    );
  }
}

export default StoryMediaList;
