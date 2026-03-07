import React, { Component } from "react";

import {
  HiExclamationTriangle,
  HiInformationCircle,
  HiXMark,
} from "react-icons/hi2";

import { cn } from "../../../../utils/uiUtils";
import { validateUrlFormat } from "../../../../utils/validation";

const SUPPORTED_FORMATS = {
  image: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"],
  video: [".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"],
};

class UrlInputModal extends Component {
  getValidationError = () => {
    const { urlValue, mediaType, videoOnly = false } = this.props;
    const effectiveMediaType = videoOnly ? "video" : mediaType;
    const result = validateUrlFormat(urlValue, effectiveMediaType);
    return result.valid ? null : result;
  };

  handleAdd = () => {
    const { onAdd, urlValue } = this.props;
    const validationError = this.getValidationError();
    const canAdd =
      urlValue.trim() && (!validationError || validationError.valid);
    if (!canAdd) return;
    onAdd();
  };

  handleUrlChange = (e) => {
    const { setUrlValue } = this.props;
    setUrlValue(e.target.value);
  };

  handleMediaTypeChange = (type) => {
    const { setMediaType } = this.props;
    setMediaType(type);
  };

  handleMediaTypeRadioChange = (e) => {
    const { setMediaType } = this.props;
    setMediaType(e.target.value);
  };

  render() {
    const {
      isOpen,
      urlValue,
      mediaType,
      onClose,
      videoOnly = false,
    } = this.props;

    if (!isOpen) return null;

    const effectiveMediaType = videoOnly ? "video" : mediaType;
    const validationError = this.getValidationError();
    const canAdd =
      urlValue.trim() && (!validationError || validationError.valid);

    return (
      <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-surface rounded-lg shadow-2xl w-full max-w-md p-6 border border-border animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-text-main">
              {videoOnly ? "Add Video from URL" : "Add Media from URL"}
            </h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-secondary/10 rounded-md transition-colors"
            >
              <HiXMark
                size={20}
                className="text-text-muted hover:text-text-main"
              />
            </button>
          </div>
          <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-md text-primary">
            <div className="flex items-start gap-2">
              <HiInformationCircle size={16} className="mt-0.5 flex-shrink-0" />
              <div className="text-xs">
                {effectiveMediaType === "video" ? (
                  <>
                    <p className="font-semibold mb-1">
                      Supported video formats:
                    </p>
                    <p className="opacity-80">
                      {SUPPORTED_FORMATS.video.join(", ")}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold mb-1">
                      Supported image formats:
                    </p>
                    <p className="opacity-80">
                      {SUPPORTED_FORMATS.image.join(", ")}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-1.5">
              {videoOnly ? "Video URL" : "Media URL"}
            </label>
            <input
              type="url"
              className={cn(
                "w-full px-3 py-2.5 border rounded-md focus:outline-none transition-all shadow-sm",
                "bg-background text-text-main placeholder:text-text-muted",
                validationError
                  ? "border-red-300 focus:border-red-500 bg-red-50/10 focus:ring-2 focus:ring-red-500/20"
                  : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20",
              )}
              placeholder={
                videoOnly
                  ? "https://example.com/video.mp4"
                  : "https://example.com/image.jpg"
              }
              value={urlValue}
              onChange={this.handleUrlChange}
            />

            {validationError && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md text-red-600">
                <div className="flex items-start gap-2">
                  <HiExclamationTriangle
                    size={14}
                    className="mt-0.5 flex-shrink-0 text-red-500"
                  />
                  <div className="text-xs">
                    <p className="font-semibold">{validationError.error}</p>
                    {validationError.hint && (
                      <p className="mt-0.5 opacity-90">
                        {validationError.hint}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          {!videoOnly && (
            <div className="mb-6">
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
                Media Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="radio"
                    name="mediaType"
                    value="image"
                    checked={mediaType === "image"}
                    onChange={this.handleMediaTypeRadioChange}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm font-medium text-text-main group-hover:text-primary transition-colors">
                    Image
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="radio"
                    name="mediaType"
                    value="video"
                    checked={mediaType === "video"}
                    onChange={this.handleMediaTypeRadioChange}
                    className="text-primary focus:ring-primary"
                  />
                  <span className="text-sm font-medium text-text-main group-hover:text-primary transition-colors">
                    Video
                  </span>
                </label>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-text-secondary hover:text-text-main hover:bg-secondary/10 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={this.handleAdd}
              className={cn(
                "px-4 py-2 text-sm font-bold text-white rounded-md transition-all shadow-sm",
                canAdd
                  ? "bg-primary hover:bg-primary-hover hover:shadow-md hover:-translate-y-0.5"
                  : "bg-secondary text-text-muted cursor-not-allowed shadow-none",
              )}
              disabled={!canAdd}
            >
              Add Media
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default UrlInputModal;
