import { extractMediaEditMetadata } from './mediaProcessor';

// ── Constants ──────────────────────────────────────────────────
export const VIDEO_PATTERN = /\.(mp4|mov|avi|webm)$/i;
export const KNOWN_PLATFORM_KEYS = ['facebookData', 'instagramData', 'googleData', 'tiktokData'];

// ── Sanitizers / Cleaners ──────────────────────────────────────
export const sanitizeContent = (c) => {
    if (!c) return '';
    const trimmed = c.trim();
    if (trimmed.toLowerCase() === '<br>' || trimmed.toLowerCase() === '<p><br></p>') return '';
    return trimmed;
};

export const cleanMedia = (media) => {
    if (!Array.isArray(media)) return [];
    return media.map(m => {
        const cleaned = {
            url: typeof m === 'string' ? m : m.url,
            type: m.type || (m.url?.match(VIDEO_PATTERN) ? 'video' : 'image')
        };

        if (m.editData) cleaned.editData = m.editData;

        const isRemoteUrl = m.url?.startsWith('http://') || m.url?.startsWith('https://');
        if (!isRemoteUrl && m.originalUrl) {
            const originalIsRemote = m.originalUrl?.startsWith('http://') || m.originalUrl?.startsWith('https://');
            if (originalIsRemote) {
                cleaned.url = m.originalUrl;
            }
        }

        return cleaned;
    }).filter(m => m.url);
};

export const cleanObject = (obj) => {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
        if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
            cleaned[key] = obj[key];
        }
    });
    return cleaned;
};

// ── Shared Helpers ─────────────────────────────────────────────

/**
 * Extract platform-specific data objects from composer state.
 * Handles both known keys (facebookData, instagramData, etc.) and
 * dynamically-added `*Data` keys.
 */
export const extractPlatformDataMap = (state) => {
    const { facebookData, instagramData, googleData, tiktokData } = state;
    const platformDataMap = {
        facebook: facebookData,
        instagram: instagramData,
        google: googleData,
        tiktok: tiktokData
    };

    Object.keys(state).forEach(key => {
        if (key.endsWith('Data') && key !== 'originalData' && !KNOWN_PLATFORM_KEYS.includes(key)) {
            platformDataMap[key.replace('Data', '').toLowerCase()] = state[key];
        }
    });

    return platformDataMap;
};

/**
 * Determine the media type from a media object.
 */
export const getMediaType = (m) =>
    (m.type?.startsWith('video') || m.resource_type === 'video') ? 'video' : 'image';

/**
 * Process an array of media items for FormData upload.
 * Appends local files to formData, returns processed items with uploadIndex or url.
 *
 * @param {Array} items - media items to process
 * @param {FormData} formData - FormData instance to append files to
 * @param {number} startIndex - starting file index counter
 * @param {Object|null} idToIndexMap - optional map to populate { id → fileIndex }
 * @returns {{ items: Array, nextIndex: number }}
 */
export const processMediaForUpload = (items, formData, startIndex, idToIndexMap = null) => {
    const result = [];
    let fileIndex = startIndex;

    items.forEach((m) => {
        const editMetadata = extractMediaEditMetadata(m);
        const type = getMediaType(m);

        if (m.isLocal && m.file) {
            formData.append('files', m.file);
            if (idToIndexMap && m.id) {
                idToIndexMap[m.id] = fileIndex;
            }
            result.push({ type, uploadIndex: fileIndex++, editData: editMetadata });
        } else if (m.url) {
            result.push({ type, url: m.url, editData: editMetadata });
        }
    });

    return { items: result, nextIndex: fileIndex };
};

/**
 * Derive post type string from boolean flags.
 */
export const getPostType = (isReel, isStory) =>
    isReel ? 'reel' : (isStory ? 'story' : 'post');

/**
 * Return the bulk-request key for the post type.
 */
export const getBulkRequestKey = (isReel, isStory) =>
    isReel ? 'reels' : (isStory ? 'stories' : 'posts');

/**
 * Normalize a schedule time value to an ISO string.
 */
export const normalizeScheduleTime = (time) => {
    if (!time) return undefined;
    if (time instanceof Date) return time.toISOString();
    if (typeof time === 'string') return time;
    return new Date(time).toISOString();
};

/**
 * Normalize an array of schedule times to ISO strings.
 */
export const normalizeScheduleTimes = (times) => {
    if (!times || times.length === 0) return undefined;
    return times.map(t => t instanceof Date ? t.toISOString() : new Date(t).toISOString());
};
