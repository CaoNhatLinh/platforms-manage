import { stripHTML } from '@/common/utils';
import { isVideoMedia } from '@/common/utils';

// Removed duplicate isVideoMedia - now imported from utils/mediaHelpers

export const hasMixedMedia = (mediaList) => {
    if (!Array.isArray(mediaList) || mediaList.length <= 1) return false;
    const hasVideo = mediaList.some(m => isVideoMedia(m));
    const hasImage = mediaList.some(m => !isVideoMedia(m));
    return hasVideo && hasImage;
};
export const isGifMedia = (mediaItem) => {
    if (!mediaItem) return false;
    return (
        mediaItem.type === 'image/gif' ||
        mediaItem.format === 'gif' ||
        mediaItem.url?.match(/\.gif$/i)
    );
};
export const validateFacebookPost = (data, selectedAccounts, isReel = false) => {
    if (selectedAccounts.length === 0) return { valid: true };
    if (hasMixedMedia(data.media)) {
        return {
            valid: false,
            error: isReel
                ? 'Reels cannot mix photos and videos.'
                : 'Facebook does not support mixing photos and videos in the same post.'
        };
    }

    const videoCount = data.media?.filter(m => isVideoMedia(m)).length || 0;
    if (videoCount > 1 && !isReel) {
        return {
            valid: false,
            error: 'Facebook supports only 1 video per post. Please select one video or use an Instagram Carousel.'
        };
    }
    if (isReel) {
        const imageCount = data.media.filter(m => !isVideoMedia(m)).length;
        if (imageCount > 0) {
            return { valid: false, error: 'Reels created from photos must be single video reels. For bulk upload, use videos only.' };
        }
    }
    const hasContent = data.text && stripHTML(data.text).trim().length > 0;
    const hasMedia = data.media && data.media.length > 0;
    const hasLink = data.link && data.link.trim().length > 0;
    if (!hasContent && !hasMedia && !hasLink) {
        return {
            valid: false,
            error: 'Facebook post requires text, media, or a link.'
        };
    }
    return { valid: true };
};
export const validateInstagramPost = (data, selectedAccounts, isReel = false, isStory = false) => {
    if (selectedAccounts.length === 0) return { valid: true };
    const mediaCount = data.media?.length || 0;


    if (isStory) {
        if (mediaCount === 0) {
            return {
                valid: false,
                error: 'Instagram Stories requires 1 image or video.'
            };
        }
        // Removed single media check to allow bulk story upload
        return { valid: true };
    }


    if (mediaCount === 0) {
        return {
            valid: false,
            error: 'Instagram requires at least 1 image or video to post.'
        };
    }
    if (isReel) {
        const imageCount = data.media.filter(m => !isVideoMedia(m)).length;
        if (imageCount > 0) {
            return { valid: false, error: 'Reels only support videos. Please remove images.' };
        }
    } else {
        if (mediaCount > 10) {
            return {
                valid: false,
                error: 'Instagram cho phép tối đa 10 media trong 1 bài.'
            };
        }
    }


    const hasGif = data.media?.some(m => isGifMedia(m));
    if (hasGif) {
        return {
            valid: false,
            error: 'Instagram does not support GIFs. Please use JPEG/PNG images or a video.'
        };
    }


    const textContent = data.text ? stripHTML(data.text) : '';
    if (textContent.length > 2200) {
        return {
            valid: false,
            error: `Caption exceeds Instagram limit (${textContent.length}/2200 characters).`
        };
    }


    const hashtags = textContent.match(/#[\w\u00C0-\u024F]+/g) || [];
    if (hashtags.length > 30) {
        return {
            valid: false,
            error: `Exceeded Instagram hashtag limit (${hashtags.length}/30).`
        };
    }


    const mentions = textContent.match(/@[\w.]+/g) || [];
    if (mentions.length > 20) {

        console.warn(`Instagram mention limit warning: ${mentions.length}/20`);
    }

    return { valid: true };
};
export const validateGooglePost = (data, selectedAccounts) => {
    if (selectedAccounts.length === 0) return { valid: true };
    const hasContent = data.text && stripHTML(data.text).trim().length > 0;
    const hasMedia = data.media && data.media.length > 0;
    const hasLink = data.link && data.link.trim().length > 0;
    if (!hasContent && !hasMedia && !hasLink) {
        return {
            valid: false,
            error: 'Google post requires text, media, or a link.'
        };
    }
    return { valid: true };
};
export const validateScheduleTime = (scheduleTime, isStory = false) => {
    if (!scheduleTime) return { valid: true };
    const now = new Date();
    const scheduleDate = scheduleTime instanceof Date ? scheduleTime : new Date(scheduleTime);
    const minMinutes = isStory ? 20 : 10;
    const minTime = new Date(now.getTime() + minMinutes * 60 * 1000);
    const maxTime = new Date(now.getTime() + 29 * 24 * 60 * 60 * 1000);
    if (scheduleDate <= now) {
        return {
            valid: false,
            error: 'Scheduled time cannot be in the past.'
        };
    }
    if (scheduleDate < minTime) {
        return {
            valid: false,
            error: `Scheduled time must be at least ${minMinutes} minutes from now.`
        };
    }
    if (scheduleDate > maxTime) {
        return {
            valid: false,
            error: 'Scheduled time cannot be more than 29 days from now.'
        };
    }
    return { valid: true };
};
export const validatePost = (state) => {
    const { selectedFacebook, selectedInstagram, selectedGoogle, isReel, isStory, scheduleTime, originalData } = state;
    if (selectedFacebook.length === 0 && selectedInstagram.length === 0 && selectedGoogle.length === 0) {
        return {
            valid: false,
            error: 'Please select at least one account.'
        };
    }
    const scheduleValidation = validateScheduleTime(scheduleTime, isStory);
    if (!scheduleValidation.valid) return scheduleValidation;

    if (isStory) {
        const hasMedia = originalData?.media && originalData.media.length > 0;
        if (!hasMedia) {
            return {
                valid: false,
                error: 'Stories require at least 1 image or video.'
            };
        }

        // Removed single media check for bulk upload
        return { valid: true };
    }
    const fbData = getFinalPlatformData(state, 'facebook');
    const igData = getFinalPlatformData(state, 'instagram');
    const googleData = getFinalPlatformData(state, 'google');
    const fbValidation = validateFacebookPost(fbData, selectedFacebook, isReel);
    if (!fbValidation.valid) return fbValidation;
    const igValidation = validateInstagramPost(igData, selectedInstagram, isReel, isStory);
    if (!igValidation.valid) return igValidation;
    const googleValidation = validateGooglePost(googleData, selectedGoogle);
    if (!googleValidation.valid) return googleValidation;
    return { valid: true };
};
const getFinalPlatformData = (state, platform) => {
    const { originalData, facebookData, instagramData, googleData } = state;
    if (platform === 'facebook') {
        return facebookData.isModified ? facebookData : originalData;
    }
    if (platform === 'instagram') {
        return instagramData.isModified ? instagramData : originalData;
    }
    if (platform === 'google') {
        return (googleData && googleData.isModified) ? googleData : originalData;
    }
    return originalData;
};