import React from 'react';
import { isGifMedia } from '@/features/posts/utils/postValidation';
const PlatformWarnings = ({ activeTab, media, isReel, isStory }) => {
    const hasVideo = media.some(m => m.type?.startsWith('video') || m.resource_type === 'video');
    const hasImages = media.some(m => !m.type?.startsWith('video') && m.resource_type !== 'video');
    const hasGif = media.some(m => isGifMedia(m));
    const hasMixedMedia = hasVideo && hasImages;
    if (isReel) return null;
    return (
        <>
            {activeTab === 'instagram' && (
                <div className="px-4 py-2 bg-slate-50 text-xs text-slate-400 italic">
                    Instagram posts do not support clickable links in captions.
                </div>
            )}
            {activeTab === 'instagram' && hasGif && (
                <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2 font-medium">
                    <span>Warning:</span> Instagram does not support GIF images. Please use static images (JPG, PNG) or videos instead.
                </div>
            )}
            {activeTab === 'facebook' && hasMixedMedia && media.length > 1 && (
                <div className="px-4 py-2 bg-red-50 border-y border-red-100 text-red-800 text-xs flex items-center gap-2">
                    <span className="font-bold">Warning:</span> Facebook does not support mixing photos and videos in the same post.
                </div>
            )}
            {hasVideo && !isStory && (
                <div className="px-4 py-2 bg-purple-50 border-y border-purple-100 flex items-center gap-2">
                    <span className="text-sm text-purple-700">
                        Tip: You can post this video as a Reel for better engagement.
                    </span>
                </div>
            )}
        </>
    );
};
export default PlatformWarnings;
