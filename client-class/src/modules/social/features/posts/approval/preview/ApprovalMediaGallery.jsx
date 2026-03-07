import React, { Component } from "react";

import { HiVideoCamera } from "react-icons/hi2";

import MediaLightbox from "../../../shared/modals/MediaLightbox";

import { isVideoMedia } from "../../../../utils/mediaUtils";

const SECTION_TITLE = "Media";
const VIDEO_BADGE_LABEL = "Video";
const VIDEO_MEDIA_TYPE = "video";
const IMAGE_MEDIA_TYPE = "image";

class ApprovalMediaGallery extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLightboxOpen: false,
      selectedMediaIndex: 0,
    };
  }

  handleOpenLightbox = (index) => {
    this.setState({ isLightboxOpen: true, selectedMediaIndex: index });
  };

  handleMediaItemClick = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    this.handleOpenLightbox(index);
  };

  handleCloseLightbox = () => {
    this.setState({ isLightboxOpen: false });
  };

  resolveMediaUrl(url) {
    return typeof url === "string" ? url : url?.url;
  }

  normalizeMediaForLightbox() {
    const { mediaUrls = [] } = this.props;

    return mediaUrls.map((url) => {
      const src = this.resolveMediaUrl(url);
      const type = isVideoMedia(src) ? VIDEO_MEDIA_TYPE : IMAGE_MEDIA_TYPE;

      return { url: src, thumbnailUrl: src, type };
    });
  }

  renderVideoPlaceholder() {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900/5">
        <HiVideoCamera className="w-8 h-8 text-slate-400" />
        <span className="absolute bottom-2 left-2 text-[10px] bg-black/60 backdrop-blur-sm text-white px-1.5 py-0.5 rounded">
          {VIDEO_BADGE_LABEL}
        </span>
      </div>
    );
  }

  renderImageThumbnail(src, index) {
    return (
      <img
        src={src}
        alt={`${SECTION_TITLE} ${index + 1}`}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
      />
    );
  }

  renderMediaItem(url, index) {
    const src = this.resolveMediaUrl(url);
    const isVideo = isVideoMedia(src);

    return (
      <div
        key={index}
        data-index={index}
        className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer hover:opacity-90 transition-opacity group"
        onClick={this.handleMediaItemClick}
      >
        {isVideo
          ? this.renderVideoPlaceholder()
          : this.renderImageThumbnail(src, index)}
      </div>
    );
  }

  render() {
    const { mediaUrls = [] } = this.props;
    const { isLightboxOpen, selectedMediaIndex } = this.state;

    if (!mediaUrls || mediaUrls.length === 0) {
      return null;
    }

    return (
      <>
        <div className="mt-4">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            {SECTION_TITLE} ({mediaUrls.length})
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {mediaUrls.map((url, index) => this.renderMediaItem(url, index))}
          </div>
        </div>

        <MediaLightbox
          isOpen={isLightboxOpen}
          onClose={this.handleCloseLightbox}
          media={this.normalizeMediaForLightbox()}
          initialIndex={selectedMediaIndex}
        />
      </>
    );
  }
}

export default ApprovalMediaGallery;
