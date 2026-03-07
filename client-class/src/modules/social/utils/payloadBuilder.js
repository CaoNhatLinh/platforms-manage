/**
 * Backward-compatible barrel for payload builders.
 *
 * New code should import directly from:
 * - ./draftPayloadBuilder    → buildDraftPayload
 * - ./multipartPayloadBuilder → buildMultipartPostPayload
 * - ./payloadHelpers          → utility functions & constants
 * - ./platformOverrideBuilder → buildPlatformOverrides
 */
import { convertToPlatformFormat } from './textUtils';
import {
    sanitizeContent,
    cleanMedia,
    cleanObject,
    extractPlatformDataMap
} from './payloadHelpers';
import { buildPlatformOverrides } from './platformOverrideBuilder';
import { buildDraftPayload } from './draftPayloadBuilder';
import { buildMultipartPostPayload } from './multipartPayloadBuilder';

/**
 * Build a simple JSON post payload from composer state.
 * @deprecated Possibly unused — kept for backward compatibility.
 */
const buildPostPayload = (state) => {
    const {
        selectedAccountIds,
        scheduleTime,
        scheduleTimes,
        originalData,
        isReel,
        isStory
    } = state;

    const platformDataMap = extractPlatformDataMap(state);
    const platformOverrides = buildPlatformOverrides(platformDataMap);

    return cleanObject({
        platform: 'both',
        draftId: state.draftId,
        scheduleTime: scheduleTimes?.length > 0 ? null : (scheduleTime || null),
        scheduleTimes: scheduleTimes?.length > 0 ? scheduleTimes : null,
        isReel: isReel || false,
        isStory: isStory || false,
        socialAccountIds: selectedAccountIds,
        message: convertToPlatformFormat(sanitizeContent(originalData.text), 'facebook'),
        mediaUrls: originalData.media.map(m => m.url),
        link: originalData.link,
        media: cleanMedia(originalData.media),
        firstComment: sanitizeContent(originalData.firstComment),
        firstCommentMedia: cleanMedia(originalData.firstCommentMedia),
        platformOverrides
    });
};

export { buildPostPayload, buildDraftPayload, buildMultipartPostPayload };
