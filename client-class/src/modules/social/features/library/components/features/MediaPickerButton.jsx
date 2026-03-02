import React from "react";
import { HiOutlinePhoto } from "react-icons/hi2";

/**
 * MediaPickerButton
 *
 * Trigger button to open MediaLibraryPickerModal
 * Used in Composer, ReelComposer, StoryComposer
 */
const MediaPickerButton = ({
  onClick,
  label = "From Library",
  className = "",
  variant = "default", // 'default' | 'icon-only' | 'compact'
}) => {
  if (variant === "icon-only") {
    return (
      <button
        onClick={onClick}
        className={`p-2 rounded-lg hover:bg-background transition-colors ${className}`}
        title={label}
      >
        <HiOutlinePhoto className="w-5 h-5" />
      </button>
    );
  }

  if (variant === "compact") {
    return (
      <button
        onClick={onClick}
        className={`flex items-center gap-1.5 px-2 py-1.5 text-xs rounded-lg hover:bg-background transition-colors ${className}`}
      >
        <HiOutlinePhoto className="w-4 h-4" />
        {label}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-border hover:bg-background transition-colors ${className}`}
    >
      <HiOutlinePhoto className="w-4 h-4" />
      {label}
    </button>
  );
};

export default MediaPickerButton;
