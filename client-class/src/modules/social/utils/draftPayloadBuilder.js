import {
    sanitizeContent,
    extractPlatformDataMap,
    processMediaForUpload,
    getPostType,
    getBulkRequestKey
} from './payloadHelpers';
import { buildPlatformOverrides } from './platformOverrideBuilder';

/**
 * Build a draft payload from composer state.
 * Returns either a plain JSON object (no local files) or a FormData
 * instance with `_isMultipart = true` (when local files need uploading).
 *
 * @param {Object} state - Composer state
 * @returns {Object|FormData}
 */
export const buildDraftPayload = (state) => {
    const {
        scheduleTime,
        originalData,
        isReel,
        isStory,
        selectedAccountIds
    } = state;

    const platformDataMap = extractPlatformDataMap(state);
    const platformOverrides = buildPlatformOverrides(platformDataMap);
    const postType = getPostType(isReel, isStory);

    const mediaItems = originalData.media || [];
    const firstCommentMediaItems = originalData.firstCommentMedia || [];
    const hasLocalFiles = mediaItems.some(m => m.isLocal && m.file) ||
        firstCommentMediaItems.some(m => m.isLocal && m.file);

    // ── JSON path (no local files) ─────────────────────────────
    if (!hasLocalFiles) {
        return {
            isDraft: true,
            platform: 'both',
            type: postType,
            scheduleTime: scheduleTime || null,
            isReel: isReel || false,
            isStory: isStory || false,
            reelTitle: state.reelTitle || '',
            socialAccountIds: selectedAccountIds || state.selectedAccounts,
            content: sanitizeContent(originalData.text),
            mediaUrls: mediaItems.map(m => m.url),
            link: originalData.link,
            firstComment: sanitizeContent(originalData.firstComment),
            firstCommentMediaUrls: (originalData.firstCommentMedia || []).map(m => m.url),
            platformOverrides
        };
    }

    // ── FormData path (has local files) ────────────────────────
    const formData = new FormData();

    const { items: mainMedia, nextIndex } = processMediaForUpload(mediaItems, formData, 0);
    const { items: fcMedia } = processMediaForUpload(firstCommentMediaItems, formData, nextIndex);

    const processedMedia = [
        ...mainMedia,
        ...fcMedia.map(m => ({ ...m, isFirstCommentMedia: true }))
    ];

    const itemPayload = {
        clientId: `draft_${Date.now()}`,
        isDraft: true,
        scheduledTime: scheduleTime || null,
        platforms: selectedAccountIds || state.selectedAccounts,
        content: sanitizeContent(originalData.text),
        media: processedMedia.filter(m => !m.isFirstCommentMedia),
        firstComment: sanitizeContent(originalData.firstComment),
        firstCommentMedia: processedMedia.filter(m => m.isFirstCommentMedia),
        link: originalData.link,
        title: state.reelTitle || '',
        platformOverrides
    };

    const bulkKey = getBulkRequestKey(isReel, isStory);
    const dataPayload = { [bulkKey]: [itemPayload] };

    formData.append('data', JSON.stringify(dataPayload));
    formData._isMultipart = true;

    return formData;
};
