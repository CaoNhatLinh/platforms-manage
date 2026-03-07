import { convertToPlatformFormat } from './textUtils';
import { sanitizeContent, cleanMedia, cleanObject } from './payloadHelpers';

/**
 * Build platform-specific payload overrides from a platformDataMap.
 * Only includes platforms where `isModified` is true.
 *
 * @param {Object|null} platformDataMap - { facebook: {...}, instagram: {...}, ... }
 * @returns {Array} array of override objects
 */
export const buildPlatformOverrides = (platformDataMap) => {
    const overrides = [];
    if (!platformDataMap) return overrides;

    Object.keys(platformDataMap).forEach(platform => {
        const data = platformDataMap[platform];
        if (data && data.isModified) {
            const override = cleanObject({
                platform,
                content: convertToPlatformFormat(sanitizeContent(data.text), platform),
                media: cleanMedia(data.media),
                firstComment: sanitizeContent(data.firstComment),
                firstCommentMedia: cleanMedia(data.firstCommentMedia)
            });

            if (platform === 'facebook') {
                override.options = cleanObject({ link: data.link });
            } else if (platform === 'google') {
                override.options = cleanObject({
                    link: data.link,
                    topicType: data.topicType,
                    cta: data.cta?.enabled ? data.cta : undefined,
                    event: data.topicType === 'EVENT' ? data.event : undefined,
                    offer: data.topicType === 'OFFER' ? data.offer : undefined
                });
            } else if (platform === 'tiktok') {
                override.title = data.title;
                override.options = cleanObject({
                    privacyLevel: data.privacyLevel,
                    disableComment: data.disableComment,
                    disableDuet: data.disableDuet,
                    disableStitch: data.disableStitch,
                    autoAddMusic: data.autoAddMusic,
                    uploadAsDraft: data.uploadAsDraft
                });
            }

            overrides.push(override);
        }
    });

    return overrides;
};
