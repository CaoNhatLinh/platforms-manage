
import { convertToPlatformFormat } from '@/common/utils';
const cleanObject = (obj) => {
    const cleaned = {};
    Object.keys(obj).forEach(key => {
        if (obj[key] !== undefined && obj[key] !== '') {
            cleaned[key] = obj[key];
        }
    });
    return cleaned;
};
const buildPlatformSpecific = (fbData, igData, googleData) => {
    const platformSpecific = {};
    if (fbData && fbData.isModified) {
        platformSpecific.facebook = cleanObject({
            message: convertToPlatformFormat(fbData.text, 'facebook'),
            mediaUrls: fbData.media.map(m => m.url),
            link: fbData.link
        });
    }
    if (igData && igData.isModified) {
        platformSpecific.instagram = cleanObject({
            message: convertToPlatformFormat(igData.text, 'instagram'),
            mediaUrls: igData.media.map(m => m.url)
        });
    }
    if (googleData && googleData.isModified) {
        platformSpecific.google = cleanObject({
            message: convertToPlatformFormat(googleData.text, 'google'),
            mediaUrls: googleData.media.map(m => m.url),
            link: googleData.link,
            topicType: googleData.topicType,
            cta: googleData.cta?.enabled ? googleData.cta : undefined,
            event: googleData.topicType === 'EVENT' ? googleData.event : undefined,
            offer: googleData.topicType === 'OFFER' ? googleData.offer : undefined
        });
    }
    return Object.keys(platformSpecific).length > 0 ? platformSpecific : undefined;
};
export const buildPostPayload = (state) => {
    const {
        selectedAccountIds,
        scheduleTime,
        originalData,
        facebookData,
        instagramData,
        googleData,
        isReel,
        isStory
    } = state;
    const platformSpecific = buildPlatformSpecific(facebookData, instagramData, googleData);
    return cleanObject({
        platform: 'both',
        draftId: state.draftId,
        scheduleTime: scheduleTime || null,
        isReel: isReel || false,
        isStory: isStory || false,
        socialAccountIds: selectedAccountIds,
        message: convertToPlatformFormat(originalData.text, 'facebook'),
        mediaUrls: originalData.media.map(m => m.url),
        link: originalData.link,
        platformSpecific
    });
};
export const buildDraftPayload = (state) => {
    const {
        selectedAccountIds,
        scheduleTime,
        originalData,
        facebookData,
        instagramData,
        googleData
    } = state;
    const platformSpecific = buildPlatformSpecific(facebookData, instagramData, googleData);
    return {
        isDraft: true,
        platform: 'both',
        scheduleTime: scheduleTime || null,
        isReel: state.isReel || false,
        isStory: state.isStory || false,
        reelTitle: state.reelTitle || '',
        socialAccountIds: state.selectedAccountIds || state.selectedAccounts,
        content: originalData.text,
        mediaUrls: originalData.media.map(m => m.url),
        link: originalData.link,
        platformSpecific
    };
};
