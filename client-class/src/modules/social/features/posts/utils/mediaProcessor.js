
import { toast } from "react-hot-toast";

export const CONTENT_LIMITS = {
    story: { min: 3, max: 60, label: 'Story' },
    reel: { min: 3, max: 90, label: 'Reel' },
    post: { min: 0, max: 600, label: 'Post' }
};

/**
 * Validates the duration of video media items against platform limits.
 * @param {Array} mediaList - List of media items.
 * @param {string} contentType - 'story', 'reel', or 'post'.
 * @returns {boolean} - Returns true if valid, false otherwise.
 */
export const validateMediaDurations = (mediaList, contentType) => {
    const limits = CONTENT_LIMITS[contentType] || CONTENT_LIMITS.post;

    for (const media of mediaList) {
        if (media.type?.startsWith('video') || media.file?.type?.startsWith('video')) {
            const editData = media.editData;
            let finalDuration = editData?.duration || media.duration || 0;

            // Calculate trimmed duration if edits applied
            if (editData?.trimStart !== undefined && editData?.trimEnd !== undefined) {
                const trimStartSec = (editData.trimStart / 100) * (editData.duration || 0);
                const trimEndSec = (editData.trimEnd / 100) * (editData.duration || 0);
                finalDuration = trimEndSec - trimStartSec;
            }

            if (finalDuration < limits.min) {
                toast.error(`Video quá ngắn cho ${limits.label}: ${finalDuration.toFixed(1)}s. Tối thiểu: ${limits.min}s`);
                return false;
            }
            if (finalDuration > limits.max) {
                toast.error(`Video quá dài cho ${limits.label}: ${finalDuration.toFixed(1)}s. Tối đa: ${limits.max}s`);
                return false;
            }
        }
    }
    return true;
};

/**
 * Extracts metadata for media editing (trimming, volume, etc.)
 * @param {Object} media - The media item.
 * @returns {Object|undefined} - The metadata object or undefined if no edits.
 */
export const extractMediaEditMetadata = (media) => {
    if (!media.editData) return undefined;

    const { trimStart, trimEnd, isMuted, audioVolume, duration } = media.editData;

    // Always return metadata if video has duration (for video processing)
    // or if there are actual edits (trim, volume, mute)
    if (duration || trimStart > 0 || trimEnd < 100 || isMuted || audioVolume !== 100) {
        const videoDuration = duration || 0;
        
        // IMPORTANT: If trimEnd = 100 (no trim) but duration = 0 (not loaded yet),
        // we should NOT convert. Return undefined to avoid sending trimEnd=0.
        // This prevents race condition where video metadata hasn't loaded yet.
        if (trimEnd === 100 && videoDuration === 0) {
            return undefined;
        }
        
        return {
            trimStart: (trimStart / 100) * videoDuration,
            trimEnd: (trimEnd / 100) * videoDuration,
            volume: isMuted ? 0 : audioVolume,
            isMuted: !!isMuted,
            originalDuration: videoDuration
        };
    }
    return undefined;
};
