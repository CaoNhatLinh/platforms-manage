import React, { Component } from "react";
import { HiVideoCamera, HiXMark } from "react-icons/hi2";

import { isVideoMedia } from "@/shared/utils/mediaUtils";

class ApprovalMediaGallery extends Component {
  constructor(props) {
    super(props);
    this.state = {
      imagePreview: null,
    };
  }

  handleOpenPreview = (src) => {
    this.setState({ imagePreview: src });
  };

  handleClosePreview = () => {
    this.setState({ imagePreview: null });
  };

  render() {
    const { mediaUrls = [] } = this.props;
    const { imagePreview } = this.state;

    if (!mediaUrls || mediaUrls.length === 0) return null;

    return (
      <>
        <div className="mt-4">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Media ({mediaUrls.length})
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {mediaUrls.map((url, i) => {
              const src = typeof url === "string" ? url : url?.url;
              const videoFlag = isVideoMedia(src);

              return (
                <div
                  key={i}
                  className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer hover:opacity-90 transition-opacity group"
                  onClick={() => !videoFlag && this.handleOpenPreview(src)}
                >
                  {videoFlag ? (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900/5">
                      <HiVideoCamera className="w-8 h-8 text-slate-400" />
                      <span className="absolute bottom-2 left-2 text-[10px] bg-black/60 backdrop-blur-sm text-white px-1.5 py-0.5 rounded">
                        Video
                      </span>
                    </div>
                  ) : (
                    <img
                      src={src}
                      alt={`Media ${i + 1}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Lightbox */}
        {imagePreview && (
          <div
            className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center cursor-pointer animate-in fade-in duration-200"
            onClick={this.handleClosePreview}
          >
            <div className="relative max-w-[90vw] max-h-[90vh]">
              <img
                src={imagePreview}
                alt="Preview"
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              />
              <button
                className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors"
                onClick={this.handleClosePreview}
              >
                <HiXMark className="w-8 h-8" />
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
}

export default ApprovalMediaGallery;
