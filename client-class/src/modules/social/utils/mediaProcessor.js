import { toast } from 'react-hot-toast';

const PERCENTAGE_BASE = 100;

const CONTENT_LIMITS = {
    story: { min: 3, max: 60, label: 'Story' },
    reel: { min: 3, max: 90, label: 'Reel' },
    post: { min: 0, max: 600, label: 'Post' }
};

const isVideoType = (media) =>
    media.type?.startsWith('video') || media.file?.type?.startsWith('video');

const getFinalVideoDuration = (media) => {
    const editData = media.editData;
    if (editData?.trimStart !== undefined && editData?.trimEnd !== undefined) {
        const originalDuration = editData.duration || 0;
        return (editData.trimEnd / PERCENTAGE_BASE) * originalDuration -
               (editData.trimStart / PERCENTAGE_BASE) * originalDuration;
    }
    return editData?.duration || media.duration || 0;
};

const validateMediaDurations = (mediaList, contentType) => {
    const limits = CONTENT_LIMITS[contentType] || CONTENT_LIMITS.post;

    for (const media of mediaList) {
        if (!isVideoType(media)) continue;

        const finalDuration = getFinalVideoDuration(media);

        if (finalDuration < limits.min) {
            toast.error(`Video quá ngắn cho ${limits.label}: ${finalDuration.toFixed(1)}s. Tối thiểu: ${limits.min}s`);
            return false;
        }
        if (finalDuration > limits.max) {
            toast.error(`Video quá dài cho ${limits.label}: ${finalDuration.toFixed(1)}s. Tối đa: ${limits.max}s`);
            return false;
        }
    }
    return true;
};

const hasVideoEdits = (editData) => {
    const { trimStart, trimEnd, isMuted, audioVolume, duration } = editData;
    return duration || trimStart > 0 || trimEnd < PERCENTAGE_BASE || isMuted || audioVolume !== PERCENTAGE_BASE;
};

const extractMediaEditMetadata = (media) => {
    if (!media.editData) return undefined;

    const { trimStart, trimEnd, isMuted, audioVolume, duration } = media.editData;

    if (!hasVideoEdits(media.editData)) return undefined;

    const videoDuration = duration || 0;

    if (trimEnd === PERCENTAGE_BASE && videoDuration === 0) return undefined;

    return {
        trimStart: (trimStart / PERCENTAGE_BASE) * videoDuration,
        trimEnd: (trimEnd / PERCENTAGE_BASE) * videoDuration,
        volume: isMuted ? 0 : audioVolume,
        isMuted: !!isMuted,
        originalDuration: videoDuration
    };
};

export { CONTENT_LIMITS, validateMediaDurations, extractMediaEditMetadata };
