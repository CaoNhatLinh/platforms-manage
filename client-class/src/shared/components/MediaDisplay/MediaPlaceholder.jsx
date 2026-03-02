import React, { Component } from "react";
import { HiPhoto } from "react-icons/hi2";

/**
 * Media Placeholder Component
 * Displays when no media is available
 */
class MediaPlaceholder extends Component {
  render() {
    const { dark = false, className = "" } = this.props;

    return (
      <div
        className={`w-full h-full flex items-center justify-center flex-col gap-2 ${
          dark
            ? "bg-slate-900 text-slate-700"
            : "bg-slate-50 border border-slate-200 text-slate-200"
        } ${className}`}
      >
        <div className={dark ? "text-slate-700" : "text-slate-200"}>
          <HiPhoto size={dark ? 60 : 80} strokeWidth={1} />
        </div>
        {dark && (
          <span className="text-slate-600 text-sm font-medium">
            No media selected
          </span>
        )}
      </div>
    );
  }
}

export default MediaPlaceholder;
