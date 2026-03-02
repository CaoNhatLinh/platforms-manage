import React, { Component } from "react";
import {
  HiEllipsisHorizontal,
  HiGlobeAlt,
  HiChatBubbleLeft,
} from "react-icons/hi2";
import {
  FaRegHeart,
  FaRegComment,
  FaRegPaperPlane,
  FaRegBookmark,
} from "react-icons/fa";
import MediaDisplay from "@/shared/components/MediaDisplay";
import BasePreview from "@/shared/components/post/BasePreview";
import { getPlatformConfig } from "@/shared/constants/platformConfig";

/**
 * Preview - Preview component thống nhất theo content type
 * Phân biệt: Feed vs Reel vs Story (không phân biệt platform)
 * Class Component
 */
class Preview extends BasePreview {
  getPlatformConfig = () => {
    const { platform } = this.props;
    return getPlatformConfig(platform);
  };

  /**
   * Override handlePrev to notify parent component
   */
  handlePrev = () => {
    const { onSelectedIndexChange, activeIndex } = this.props;
    const currentIndex = typeof activeIndex === "number" ? activeIndex : 0;

    const newIndex = Math.max(0, currentIndex - 1);
    if (onSelectedIndexChange) {
      onSelectedIndexChange(newIndex);
    }
  };

  /**
   * Override handleNext to notify parent component
   */
  handleNext = () => {
    const { onSelectedIndexChange, activeIndex, data } = this.props;
    const media = (data.media || []).filter((item) => item != null);
    const maxIndex = media.length - 1;
    const currentIndex = typeof activeIndex === "number" ? activeIndex : 0;

    const newIndex = Math.min(maxIndex, currentIndex + 1);
    if (onSelectedIndexChange) {
      onSelectedIndexChange(newIndex);
    }
  };

  renderGenericPreview = () => {
    const {
      data,
      formattedText,
      firstComment,
      firstCommentMedia,
      platform,
      metrics,
      activeIndex,
      onMediaClick,
      user,
    } = this.props;

    const platformConfig = this.getPlatformConfig();
    const IconComponent = platformConfig?.icon || HiGlobeAlt;

    // Determine content type
    const isStory = data.isStory || data.type === "story";
    const isReel = data.isReel || data.type === "reel";
    const contentType = isStory ? "story" : isReel ? "reel" : "feed";

    // Media handling
    const media = (data.media || []).filter((item) => item != null);
    const hasMultipleMedia = media.length > 1;
    const currentIndex = typeof activeIndex === "number" ? activeIndex : 0;

    return (
      <div className="w-full max-w-2xl mx-auto">
        {/* Card Preview */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm mb-4">
          {/* Header */}
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
              {user && user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name || "User"}
                  className="w-10 h-10 rounded-full object-cover border border-gray-100"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <IconComponent className="w-6 h-6 text-gray-600" />
                </div>
              )}

              <div className="flex flex-col">
                <p className="text-sm font-semibold text-gray-900">
                  {user && user.name
                    ? user.name
                    : platformConfig?.name || platform}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <IconComponent className="w-3.5 h-3.5" />
                  <span className="capitalize">
                    {platformConfig?.name || platform} • {contentType}
                  </span>
                </div>
              </div>
            </div>
            <HiEllipsisHorizontal className="w-5 h-5 text-gray-400" />
          </div>

          {/* Media */}
          {media.length > 0 && (
            <div className="relative flex-1 aspect-square">
              <MediaDisplay
                media={media}
                mode={hasMultipleMedia ? "carousel" : "grid"}
                activeIndex={currentIndex}
                onPrev={hasMultipleMedia ? this.handlePrev : undefined}
                onNext={hasMultipleMedia ? this.handleNext : undefined}
                onMediaClick={onMediaClick}
                showNavigation={hasMultipleMedia}
                className="w-full h-full"
              />
            </div>
          )}

          {/* Content */}
          <div className="p-3">
            {formattedText && (
              <p className="text-sm text-gray-900 mb-2">{formattedText}</p>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button className="flex items-center gap-1 text-gray-600 hover:text-red-500 transition-colors">
                  <FaRegHeart className="w-4 h-4" />
                  <span className="text-xs">{metrics?.likes || 0}</span>
                </button>
                <button className="flex items-center gap-1 text-gray-600 hover:text-blue-500 transition-colors">
                  <FaRegComment className="w-4 h-4" />
                  <span className="text-xs">{metrics?.comments || 0}</span>
                </button>
                <button className="flex items-center gap-1 text-gray-600 hover:text-green-500 transition-colors">
                  <FaRegPaperPlane className="w-4 h-4" />
                </button>
              </div>
              <button className="text-gray-600 hover:text-gray-800 transition-colors">
                <FaRegBookmark className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* First Comment Preview - Below Card */}
        {((firstComment && firstComment.trim()) ||
          (firstCommentMedia && firstCommentMedia.length > 0)) && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <HiChatBubbleLeft className="w-4 h-4 text-blue-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                    <span>First Comment</span>
                  </h4>
                </div>
                <div className="bg-white rounded-lg p-3 border border-blue-100 shadow-sm">
                  {firstComment && firstComment.trim() && (
                    <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap break-words">
                      {firstComment}
                    </p>
                  )}
                  {firstCommentMedia && firstCommentMedia.length > 0 && (
                    <div className="mt-2 rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                      {firstCommentMedia.map((media, idx) => (
                        <div key={idx} className="relative">
                          {media.type === "video" ||
                          media.resource_type === "video" ? (
                            <video
                              src={media.url}
                              className="w-full h-auto max-h-[300px] object-cover rounded-md"
                              controls
                            />
                          ) : (
                            <img
                              src={media.url}
                              className="w-full h-auto max-h-[300px] object-cover rounded-md"
                              alt="First comment media"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  render() {
    const { data, loading } = this.props;

    if (loading) {
      return this.renderLoadingSkeleton();
    }

    if (!data) {
      return null;
    }

    // Generic preview for all content types and platforms
    return this.renderGenericPreview();
  }
}

export default Preview;
