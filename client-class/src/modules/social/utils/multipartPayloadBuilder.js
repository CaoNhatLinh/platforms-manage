import { getFinalPlatformData } from './postValidation';
import {
    sanitizeContent,
    processMediaForUpload,
    getBulkRequestKey,
    normalizeScheduleTime,
    normalizeScheduleTimes
} from './payloadHelpers';
import { buildPlatformOverrides } from './platformOverrideBuilder';

// ── Private helpers ────────────────────────────────────────────

/**
 * Collect per-platform selected account IDs and build the platform data map
 * by inspecting `state.selected*` arrays.
 */
const collectPlatformsAndOverrides = (state) => {
    const { selectedAccountIds } = state;
    const platforms = [];
    const platformDataMap = {};

    Object.keys(state).forEach(key => {
        if (key.startsWith('selected') && key !== 'selectedAccountIds' && Array.isArray(state[key])) {
            const platformName = key.replace('selected', '').toLowerCase();
            const activeIds = (state[key] || []).filter(id => selectedAccountIds.includes(id));
            if (activeIds.length > 0) {
                platforms.push(platformName);
                platformDataMap[platformName] = getFinalPlatformData(state, platformName);
            }
        }
    });

    return { platforms, platformDataMap };
};

/**
 * Merge media from platform overrides into the base upload list,
 * deduplicating by id or url.
 */
const mergeOverrideMedia = (baseMedia, overrides, field) => {
    const merged = [...baseMedia];
    overrides.forEach(override => {
        if (override[field]) {
            override[field].forEach(m => {
                if (!merged.find(orig => orig.id === m.id || orig.url === m.url)) {
                    merged.push(m);
                }
            });
        }
    });
    return merged;
};

/**
 * Resolve upload indices on override media by matching against the
 * original media list and idToIndex map.
 */
const resolveOverrideUploadIndices = (overrides, field, originalMedia, processedItems, idToIndexMap) => {
    overrides.forEach(override => {
        if (override[field]) {
            override[field].forEach((m, index) => {
                const originalItem = originalMedia.find(orig =>
                    orig.url === m.url ||
                    (orig.url && m.url && orig.url.includes(m.url)) ||
                    (m.url && orig.url && m.url.includes(orig.url))
                );

                if (originalItem?.id && idToIndexMap[originalItem.id] !== undefined) {
                    m.uploadIndex = idToIndexMap[originalItem.id];
                } else {
                    const mediaByPosition = processedItems[index];
                    if (mediaByPosition?.uploadIndex !== undefined) {
                        m.uploadIndex = mediaByPosition.uploadIndex;
                    }
                }
            });
        }
    });
};

/**
 * Build the final base media array from originalData media,
 * mapping each item to its processed counterpart via idToIndex lookup.
 */
const buildFinalBaseMedia = (originalMedia, processedItems, idToIndexMap) => {
    if (!originalMedia || originalMedia.length === 0) return undefined;

    const result = [];
    originalMedia.forEach((origM) => {
        if (origM.id && idToIndexMap[origM.id] !== undefined) {
            const matched = processedItems.find(m => m.uploadIndex === idToIndexMap[origM.id]);
            result.push(matched || { uploadIndex: idToIndexMap[origM.id], type: origM.type });
        } else {
            const matched = processedItems.find(m => m.url === origM.url);
            if (matched) result.push(matched);
        }
    });

    return result.length > 0 ? result : undefined;
};

// ── Main export ────────────────────────────────────────────────

/**
 * Build a multipart FormData payload for creating / scheduling a post.
 *
 * @param {Object} state - Composer state
 * @returns {{ formData: FormData, bulkRequest: Object }}
 */
export const buildMultipartPostPayload = (state) => {
    const {
        originalData,
        selectedAccountIds,
        scheduleTime,
        scheduleTimes,
        isStory,
        isReel
    } = state;

    const formData = new FormData();

    // ── 1. Platforms & overrides ───────────────────────────────
    const { platforms, platformDataMap } = collectPlatformsAndOverrides(state);
    const platformOverrides = buildPlatformOverrides(platformDataMap);

    // ── 2. Merge override media into upload lists ──────────────
    const mediaToUpload = mergeOverrideMedia(originalData.media || [], platformOverrides, 'media');
    const firstCommentMediaToUpload = mergeOverrideMedia(originalData.firstCommentMedia || [], platformOverrides, 'firstCommentMedia');

    // ── 3. Process media for FormData ──────────────────────────
    const mediaIdToIndexMap = {};
    const { items: mediaItems, nextIndex } = processMediaForUpload(
        mediaToUpload, formData, 0, mediaIdToIndexMap
    );

    const fcMediaIdToIndexMap = {};
    const { items: firstCommentMediaItems } = processMediaForUpload(
        firstCommentMediaToUpload, formData, nextIndex, fcMediaIdToIndexMap
    );

    // ── 4. Resolve override upload indices ─────────────────────
    resolveOverrideUploadIndices(platformOverrides, 'media', mediaToUpload, mediaItems, mediaIdToIndexMap);
    resolveOverrideUploadIndices(platformOverrides, 'firstCommentMedia', firstCommentMediaToUpload, firstCommentMediaItems, fcMediaIdToIndexMap);

    // ── 5. Build the item payload ──────────────────────────────
    const finalScheduleTimes = normalizeScheduleTimes(scheduleTimes);
    const scheduledTimeStr = finalScheduleTimes ? null : normalizeScheduleTime(scheduleTime);

    const clientId = self.crypto?.randomUUID
        ? self.crypto.randomUUID()
        : `temp-${Date.now()}`;

    const item = {
        clientId,
        platforms,
        accountIds: selectedAccountIds,
        content: {
            text: sanitizeContent(originalData.text) || '',
            link: originalData.link || undefined
        },
        media: buildFinalBaseMedia(originalData.media, mediaItems, mediaIdToIndexMap),
        firstComment: originalData.firstComment ? sanitizeContent(originalData.firstComment) : undefined,
        firstCommentMedia: buildFinalBaseMedia(originalData.firstCommentMedia, firstCommentMediaItems, fcMediaIdToIndexMap),
        scheduledTime: scheduledTimeStr,
        scheduleTimes: finalScheduleTimes,
        platformOverrides: platformOverrides.length > 0 ? platformOverrides : undefined
    };

    // ── 6. Wrap in bulk request ────────────────────────────────
    const bulkKey = getBulkRequestKey(isReel, isStory);
    const bulkRequest = { [bulkKey]: [item] };

    formData.append('data', JSON.stringify(bulkRequest));

    return { formData, bulkRequest };
};
