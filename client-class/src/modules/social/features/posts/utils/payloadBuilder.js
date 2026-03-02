
import { convertToPlatformFormat } from '@/shared/utils';
import { getFinalPlatformData } from './postValidation';
import { extractMediaEditMetadata } from './mediaProcessor';

const sanitizeContent = (c) => {
    if (!c) return '';
    const trimmed = c.trim();
    if (trimmed.toLowerCase() === '<br>' || trimmed.toLowerCase() === '<p><br></p>') return '';
    return trimmed;
};

const cleanMedia = (media) => {
    if (!Array.isArray(media)) return [];
    return media.map(m => {
        const cleaned = {
            url: typeof m === 'string' ? m : m.url,
            type: m.type || (m.url?.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image')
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

const cleanObject = (obj) => {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
        if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
            cleaned[key] = obj[key];
        }
    });
    return cleaned;
};

/**
 * Build platform overrides directly from platform data
 * Each override can have its own content, media, firstComment, and options
 */
const buildPlatformOverrides = (fbData, igData, googleData, tiktokData) => {
    const overrides = [];

    if (fbData && fbData.isModified) {
        overrides.push(cleanObject({
            platform: 'facebook',
            content: convertToPlatformFormat(sanitizeContent(fbData.text), 'facebook'),
            media: cleanMedia(fbData.media),
            firstComment: sanitizeContent(fbData.firstComment),
            firstCommentMedia: cleanMedia(fbData.firstCommentMedia),
            options: cleanObject({
                link: fbData.link
            })
        }));
    }

    if (igData && igData.isModified) {
        overrides.push(cleanObject({
            platform: 'instagram',
            content: convertToPlatformFormat(sanitizeContent(igData.text), 'instagram'),
            media: cleanMedia(igData.media),
            firstComment: sanitizeContent(igData.firstComment),
            firstCommentMedia: cleanMedia(igData.firstCommentMedia)
        }));
    }

    if (googleData && googleData.isModified) {
        overrides.push(cleanObject({
            platform: 'google',
            content: convertToPlatformFormat(sanitizeContent(googleData.text), 'google'),
            media: cleanMedia(googleData.media),
            firstComment: sanitizeContent(googleData.firstComment),
            firstCommentMedia: cleanMedia(googleData.firstCommentMedia),
            options: cleanObject({
                link: googleData.link,
                topicType: googleData.topicType,
                cta: googleData.cta?.enabled ? googleData.cta : undefined,
                event: googleData.topicType === 'EVENT' ? googleData.event : undefined,
                offer: googleData.topicType === 'OFFER' ? googleData.offer : undefined
            })
        }));
    }

    if (tiktokData && tiktokData.isModified) {
        overrides.push(cleanObject({
            platform: 'tiktok',
            content: convertToPlatformFormat(sanitizeContent(tiktokData.text), 'tiktok'),
            title: tiktokData.title,
            media: cleanMedia(tiktokData.media),
            firstComment: sanitizeContent(tiktokData.firstComment),
            firstCommentMedia: cleanMedia(tiktokData.firstCommentMedia),
            options: cleanObject({
                privacyLevel: tiktokData.privacyLevel,
                disableComment: tiktokData.disableComment,
                disableDuet: tiktokData.disableDuet,
                disableStitch: tiktokData.disableStitch,
                autoAddMusic: tiktokData.autoAddMusic,
                uploadAsDraft: tiktokData.uploadAsDraft
            })
        }));
    }

    return overrides;
};

export const buildPostPayload = (state) => {
    const {
        selectedAccountIds,
        scheduleTime,
        scheduleTimes, // Multi-schedule array
        originalData,
        facebookData,
        instagramData,
        googleData,
        tiktokData,
        isReel,
        isStory
    } = state;
    const platformOverrides = buildPlatformOverrides(facebookData, instagramData, googleData, tiktokData);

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
export const buildDraftPayload = (state) => {
    const {
        scheduleTime,
        originalData,
        facebookData,
        instagramData,
        googleData,
        tiktokData,
        isReel,
        isStory,
        selectedAccountIds
    } = state;
    const platformOverrides = buildPlatformOverrides(facebookData, instagramData, googleData, tiktokData);

    const postType = isReel ? 'reel' : (isStory ? 'story' : 'post');

    // ✅ Check if there are any local files that need to be uploaded
    const mediaItems = originalData.media || [];
    const firstCommentMediaItems = originalData.firstCommentMedia || [];
    const hasLocalFiles = mediaItems.some(m => m.isLocal && m.file) || firstCommentMediaItems.some(m => m.isLocal && m.file);

    // If no local files, use simple JSON payload (URL-based media)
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
            // For simple JSON drafts, we map firstCommentMedia URLs if available
            firstCommentMediaUrls: (originalData.firstCommentMedia || []).map(m => m.url),
            platformOverrides
        };
    }

    // ✅ Has local files → Build FormData to upload files
    const formData = new FormData();
    const processedMedia = [];
    let fileIndex = 0;

    mediaItems.forEach((m) => {
        const editMetadata = extractMediaEditMetadata(m);
        const type = m.type?.startsWith('video') || m.resource_type === 'video' ? 'video' : 'image';

        if (m.isLocal && m.file) {
            // Local file → append to FormData
            formData.append('files', m.file);
            processedMedia.push({
                type,
                uploadIndex: fileIndex++,
                editData: editMetadata
            });
        } else if (m.url) {
            // External URL → just include URL
            processedMedia.push({
                type,
                url: m.url,
                editData: editMetadata
            });
        }
    });

    // Process First Comment Media
    firstCommentMediaItems.forEach((m) => {
        const editMetadata = extractMediaEditMetadata(m);
        // First comment media likely image or video
        const type = m.type?.startsWith('video') || m.resource_type === 'video' ? 'video' : 'image';

        if (m.isLocal && m.file) {
            formData.append('files', m.file);
            processedMedia.push({
                type,
                uploadIndex: fileIndex++,
                editData: editMetadata,
                isFirstCommentMedia: true // Mark as first comment media
            });
        } else if (m.url) {
            processedMedia.push({
                type,
                url: m.url,
                editData: editMetadata,
                isFirstCommentMedia: true
            });
        }
    });

    // Build base item (same structure as BulkPost/BulkReel/BulkStory)
    const itemPayload = {
        clientId: `draft_${Date.now()}`,
        isDraft: true,
        scheduledTime: scheduleTime || null,
        platforms: selectedAccountIds || state.selectedAccounts,
        content: sanitizeContent(originalData.text),
        media: processedMedia.filter(m => !m.isFirstCommentMedia), // Main media
        firstComment: sanitizeContent(originalData.firstComment),
        firstCommentMedia: processedMedia.filter(m => m.isFirstCommentMedia), // Separated first comment media
        link: originalData.link,
        title: state.reelTitle || '',
        platformOverrides
    };

    // ✅ Wrap in correct array based on type (bulk API format)
    const dataPayload = {};
    if (postType === 'reel') {
        dataPayload.reels = [itemPayload];
    } else if (postType === 'story') {
        dataPayload.stories = [itemPayload];
    } else {
        dataPayload.posts = [itemPayload];
    }

    formData.append('data', JSON.stringify(dataPayload));

    // Mark as multipart for caller to handle differently
    formData._isMultipart = true;

    return formData;
};

/**
 * Builds a FormData object for creating a post with media files.
 * @param {Object} state - The current state of the composer.
 * @returns {FormData} - The FormData payload.
 */
/**
 * Builds a FormData object for creating a post via Bulk API v2
 * @param {Object} state - The current state of the composer.
 * @returns {FormData} - The FormData payload with 'data' (JSON) and 'files'.
 */
export const buildMultipartPostPayload = (state) => {
    const {
        originalData,
        selectedAccountIds,
        scheduleTime,
        selectedFacebook,
        selectedInstagram,
        selectedGoogle,
        selectedTiktok,
        isStory,
        isReel
    } = state;

    const formData = new FormData();
    const mediaItems = [];
    let fileIndex = 0;

    // Filter selected* arrays to only include accounts that are in selectedAccountIds
    // This ensures we only work with actually selected accounts for this post
    const activeSelectedFacebook = selectedFacebook?.filter(id => selectedAccountIds.includes(id)) || [];
    const activeSelectedInstagram = selectedInstagram?.filter(id => selectedAccountIds.includes(id)) || [];
    const activeSelectedGoogle = selectedGoogle?.filter(id => selectedAccountIds.includes(id)) || [];
    const activeSelectedTiktok = selectedTiktok?.filter(id => selectedAccountIds.includes(id)) || [];

    // Determine media to upload (Legacy priority logic kept for consistency)
    let mediaToUpload = originalData.media || [];
    if (!mediaToUpload || mediaToUpload.length === 0) {
        const { tiktokData, facebookData, instagramData, googleData } = state;
        if (activeSelectedTiktok.length > 0 && tiktokData?.media?.length > 0) mediaToUpload = tiktokData.media;
        else if (activeSelectedInstagram.length > 0 && instagramData?.media?.length > 0) mediaToUpload = instagramData.media;
        else if (activeSelectedFacebook.length > 0 && facebookData?.media?.length > 0) mediaToUpload = facebookData.media;
        else if (activeSelectedGoogle.length > 0 && googleData?.media?.length > 0) mediaToUpload = googleData.media;
    }

    const mediaIdToIndexMap = {};
    const firstCommentMediaIdToIndexMap = {};

    // Process Media Items
    (mediaToUpload || []).forEach((m) => {
        const editMetadata = extractMediaEditMetadata(m);
        const type = m.type?.startsWith('video') || m.resource_type === 'video' ? 'video' : 'image';

        if (m.isLocal && m.file) {
            formData.append('files', m.file);
            // Map ID to Upload Index
            if (m.id) {
                mediaIdToIndexMap[m.id] = fileIndex;
            }
            mediaItems.push({
                type,
                uploadIndex: fileIndex++,
                editData: editMetadata
            });
        } else if (m.url) {
            mediaItems.push({
                type,
                url: m.url,
                editData: editMetadata
            });
        }
    });

    // Process First Comment Media (Original Only for now as base)
    // NOTE: This logic might need expansion if we allow platform-specific unique first comment media uploads
    // For now, we assume user uploads first comment media in Original tab or it's handled via URL overrides
    const firstCommentMediaToUpload = originalData.firstCommentMedia || [];
    const firstCommentMediaItems = [];

    firstCommentMediaToUpload.forEach((m) => {
        const editMetadata = extractMediaEditMetadata(m);
        const type = m.type?.startsWith('video') || m.resource_type === 'video' ? 'video' : 'image';

        if (m.isLocal && m.file) {
            formData.append('files', m.file);
            if (m.id) {
                firstCommentMediaIdToIndexMap[m.id] = fileIndex;
            }
            firstCommentMediaItems.push({
                type,
                uploadIndex: fileIndex++,
                editData: editMetadata
            });
        } else if (m.url) {
            firstCommentMediaItems.push({
                type,
                url: m.url,
                editData: editMetadata
            });
        }
    });

    // Content
    const content = {
        text: sanitizeContent(originalData.text) || '',
        link: originalData.link || undefined
    };

    // Scheduled Time
    let scheduledTimeStr = undefined;
    if (scheduleTime) {
        scheduledTimeStr = scheduleTime instanceof Date
            ? scheduleTime.toISOString()
            : (typeof scheduleTime === 'string' ? scheduleTime : new Date(scheduleTime).toISOString());
    }

    // Multi-schedule Times
    // ✅ FIX: Process multiple schedule times if present
    const { scheduleTimes } = state;
    let finalScheduleTimes = undefined;

    if (scheduleTimes && scheduleTimes.length > 0) {
        finalScheduleTimes = scheduleTimes.map(t =>
            t instanceof Date ? t.toISOString() : new Date(t).toISOString()
        );
        // If multi-schedule is used, clear single scheduledTimeStr to avoid confusion
        scheduledTimeStr = null;
    }

    // Platforms
    // Use the filtered arrays computed at the beginning
    const platforms = [];
    if (activeSelectedFacebook.length > 0) platforms.push('facebook');
    if (activeSelectedInstagram.length > 0) platforms.push('instagram');
    if (activeSelectedGoogle.length > 0) platforms.push('google');
    if (activeSelectedTiktok.length > 0) platforms.push('tiktok');

    // Build platform overrides with firstComment support
    const platformOverrides = buildPlatformOverrides(
        activeSelectedFacebook.length > 0 ? getFinalPlatformData(state, 'facebook') : null,
        activeSelectedInstagram.length > 0 ? getFinalPlatformData(state, 'instagram') : null,
        activeSelectedGoogle.length > 0 ? getFinalPlatformData(state, 'google') : null,
        activeSelectedTiktok.length > 0 ? getFinalPlatformData(state, 'tiktok') : null
    );

    // ✅ FIX: Apply upload indices to platform override media
    platformOverrides.forEach(override => {
        if (override.media) {
            override.media.forEach((m, index) => {
                // Strategy 1: Match by array position
                const mediaByPosition = mediaItems[index];
                if (mediaByPosition && mediaByPosition.uploadIndex !== undefined) {
                    m.uploadIndex = mediaByPosition.uploadIndex;
                    return;
                }

                // Strategy 2: Match by URL
                const originalMedia = (mediaToUpload || []).find(orig => {
                    return orig.url === m.url ||
                        (orig.url && m.url && orig.url.includes(m.url)) ||
                        (m.url && orig.url && m.url.includes(orig.url));
                });
                if (originalMedia && originalMedia.id && mediaIdToIndexMap[originalMedia.id] !== undefined) {
                    m.uploadIndex = mediaIdToIndexMap[originalMedia.id];
                }
            });
        }
    });

    // Handle First Comment Media in Platform Overrides
    // If platform has its own firstCommentMedia, we need to map upload indices too
    platformOverrides.forEach(override => {
        if (override.firstCommentMedia) {
            override.firstCommentMedia.forEach((m) => {
                // Strategy 1: Match by array position (if user uploaded explicit first comment media for platform)
                // This is complex because we didn't iterate platform specific media in main loop above.
                // For MVP, we assume first comment media inherits from Original or uses URLs.
                // If we find a local file here that wasn't in originalData, it won't be uploaded!
                // FIX: We need to ensure platform specific first comment media is also added to formData if unique.
                // But typically UI adds to 'originalData' for first comment or uses standard inheritance.

                // Strategy 2: Match by URL (if inherited)
                const originalMedia = (firstCommentMediaToUpload || []).find(orig => {
                    return orig.url === m.url ||
                        (orig.url && m.url && orig.url.includes(m.url)) ||
                        (m.url && orig.url && m.url.includes(orig.url));
                });

                if (originalMedia && originalMedia.id && firstCommentMediaIdToIndexMap[originalMedia.id] !== undefined) {
                    m.uploadIndex = firstCommentMediaIdToIndexMap[originalMedia.id];
                }
            });
        }
    });

    // Single Item Construction
    const clientId = self.crypto && self.crypto.randomUUID ? self.crypto.randomUUID() : `temp-${Date.now()}`;

    const item = {
        clientId,
        platforms,
        accountIds: selectedAccountIds,
        content,
        media: mediaItems.length > 0 ? mediaItems : undefined,
        firstComment: originalData.firstComment ? sanitizeContent(originalData.firstComment) : undefined,
        firstCommentMedia: firstCommentMediaItems.length > 0 ? firstCommentMediaItems : undefined,
        scheduledTime: scheduledTimeStr,
        scheduleTimes: finalScheduleTimes,
        platformOverrides: platformOverrides.length > 0 ? platformOverrides : undefined
    };

    // Bulk Request Object
    const bulkRequest = {};

    if (isStory) {
        bulkRequest.stories = [item];
    } else if (isReel) {
        bulkRequest.reels = [item];
    } else {
        bulkRequest.posts = [item];
    }

    // Add main data payload
    formData.append('data', JSON.stringify(bulkRequest));

    return { formData, bulkRequest };
};
