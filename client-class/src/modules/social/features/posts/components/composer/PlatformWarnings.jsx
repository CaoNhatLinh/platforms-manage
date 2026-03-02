import React, { Component } from "react";
import { isGifMedia } from "@/modules/social/features/posts/utils/postValidation";

class PlatformWarnings extends Component {
  render() {
    const { activeTab, media, isReel } = this.props;

    const hasVideo = media.some(
      (m) => m.type?.startsWith("video") || m.resource_type === "video",
    );
    const hasImages = media.some(
      (m) => !m.type?.startsWith("video") && m.resource_type !== "video",
    );
    const hasGif = media.some((m) => isGifMedia(m));
    const hasMixedMedia = hasVideo && hasImages;
    const videoCount = media.filter(
      (m) => m.type?.startsWith("video") || m.resource_type === "video",
    ).length;
    const imageCount = media.filter(
      (m) => !m.type?.startsWith("video") && m.resource_type !== "video",
    ).length;

    if (isReel) return null;

    return (
      <>
        {activeTab === "instagram" && (
          <div className="px-4 py-2 bg-slate-50 text-xs text-slate-400 italic">
            Instagram posts do not support clickable links in captions.
          </div>
        )}
        {activeTab === "instagram" && hasGif && (
          <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2 font-medium">
            <span>Warning:</span> Instagram does not support GIF images. Please
            use static images (JPG, PNG) or videos instead.
          </div>
        )}
        {activeTab === "facebook" && hasMixedMedia && media.length > 1 && (
          <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2">
            <span className="font-bold">Warning:</span> Facebook does not
            support mixing photos and videos in the same post.
          </div>
        )}
        {activeTab === "tiktok" && hasVideo && videoCount > 1 && (
          <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2">
            <span className="font-bold">Warning:</span> TikTok only supports 1
            video per post. Use Bulk Reel upload to post multiple videos as
            separate posts.
          </div>
        )}
        {activeTab === "tiktok" && !hasVideo && imageCount === 1 && (
          <div className="px-4 py-2 bg-amber-50 border-y border-amber-100 text-amber-800 text-xs flex items-center gap-2">
            <span className="font-bold">Note:</span> TikTok photo carousel
            requires at least 2 images. Add more images or use a video.
          </div>
        )}
        {activeTab === "tiktok" && hasMixedMedia && (
          <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2">
            <span className="font-bold">Warning:</span> TikTok does not support
            mixing photos and videos. Choose video OR photos only.
          </div>
        )}
      </>
    );
  }
}

export default PlatformWarnings;
