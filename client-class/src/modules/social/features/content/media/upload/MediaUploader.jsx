import React, { Component } from "react";

import { HiPencilSquare, HiPlay, HiXMark } from "react-icons/hi2";

import { getCloudinaryThumbnail } from "../../../../utils/mediaUtils";

const THUMBNAIL_SIZE = 96;
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"];

class MediaUploader extends Component {
  handleEditMediaClick = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    this.props.onEditMedia(index);
  };

  handleRemoveMediaClick = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    this.props.onRemoveMedia(index);
  };

  render() {
    const { media, onRemoveMedia, onEditMedia, isUploading, disabled } =
      this.props;
    if (media.length === 0 && !isUploading) {
      return null;
    }
    return (
      <div className="flex flex-col">
        <div className="p-4 border-t border-slate-200 bg-slate-50/50">
          <div className="flex gap-3 overflow-x-auto pb-2 items-center">
            {media.map((file, index) => {
              const isVideo =
                file.type?.startsWith("video") ||
                file.resource_type === "video";
              const rawSrc =
                file.url ||
                (file instanceof File ? URL.createObjectURL(file) : file);
              let displaySrc = file.thumbnailUrl;
              if (!displaySrc && !isVideo) {
                displaySrc = rawSrc;
              } else if (!displaySrc && isVideo) {
                displaySrc = getCloudinaryThumbnail(rawSrc, THUMBNAIL_SIZE, THUMBNAIL_SIZE);
                if (
                  displaySrc &&
                  VIDEO_EXTENSIONS.some((ext) => displaySrc.endsWith(ext))
                ) {
                  displaySrc = null;
                }
              }

              return (
                <div
                  key={index}
                  className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden border border-slate-300 group bg-slate-100"
                >
                  {displaySrc ? (
                    <img
                      src={displaySrc}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : isVideo ? (
                    <video
                      src={rawSrc}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <HiPlay size={24} />
                    </div>
                  )}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <HiPlay size={20} className="text-white fill-white" />
                    </div>
                  )}
                  <div
                    className={`absolute top-1 right-1 flex gap-1 transition-opacity ${disabled ? "opacity-0" : "opacity-0 group-hover:opacity-100"}`}
                  >
                    {onEditMedia && (
                      <button
                        data-index={index}
                        onClick={this.handleEditMediaClick}
                        className="bg-blue-500/80 text-white rounded-full p-1 hover:bg-blue-600/90 transition-colors"
                        title="Edit media"
                        disabled={disabled}
                      >
                        <HiPencilSquare size={12} />
                      </button>
                    )}
                    <button
                      data-index={index}
                      onClick={this.handleRemoveMediaClick}
                      className={`bg-black/50 text-white rounded-full p-1 hover:bg-black/70 ${disabled ? "cursor-not-allowed" : ""}`}
                      disabled={disabled}
                    >
                      <HiXMark size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
            {isUploading && (
              <div className="w-24 h-24 flex-shrink-0 rounded-lg border border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mb-2"></div>
                <span className="text-xs">Uploading...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default MediaUploader;
