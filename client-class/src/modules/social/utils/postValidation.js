import { MS_PER_DAY, MS_PER_MINUTE } from '../constants/time';
import { isVideoMedia } from './mediaUtils';
import { stripHTML } from './textUtils';

import { PostStateManager } from './postStateManager';

const INSTAGRAM_CAPTION_LIMIT = 2200;
const INSTAGRAM_MEDIA_LIMIT = 10;
const INSTAGRAM_HASHTAG_LIMIT = 30;
const TIKTOK_VIDEO_CAPTION_LIMIT = 2200;
const TIKTOK_PHOTO_TITLE_LIMIT = 90;
const TIKTOK_PHOTO_DESC_LIMIT = 4000;
const TIKTOK_PHOTO_MIN = 2;
const TIKTOK_PHOTO_MAX = 35;
const SCHEDULE_MIN_MINUTES_DEFAULT = 10;
const SCHEDULE_MIN_MINUTES_STORY = 20;
const SCHEDULE_MAX_DAYS = 29;

const hasMixedMedia = (mediaList) => {
    if (!Array.isArray(mediaList) || mediaList.length <= 1) return false;
    const hasVideo = mediaList.some(m => isVideoMedia(m));
    const hasImage = mediaList.some(m => !isVideoMedia(m));
    return hasVideo && hasImage;
};

const isGifMedia = (mediaItem) => {
    if (!mediaItem) return false;
    return (
        mediaItem.type === 'image/gif' ||
        mediaItem.format === 'gif' ||
        mediaItem.url?.match(/\.gif$/i)
    );
};

const validateFacebookPost = (data, selectedAccounts, isReel = false) => {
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

const validateInstagramPost = (data, selectedAccounts, isReel = false, isStory = false) => {
    if (selectedAccounts.length === 0) return { valid: true };
    const mediaCount = data.media?.length || 0;

    if (isStory) {
        if (mediaCount === 0) {
            return {
                valid: false,
                error: 'Instagram Stories requires 1 image or video.'
            };
        }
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
    } else if (mediaCount > INSTAGRAM_MEDIA_LIMIT) {
        return {
            valid: false,
            error: 'Instagram allows a maximum of 10 media items per post.'
        };
    }

    const hasGif = data.media?.some(m => isGifMedia(m));
    if (hasGif) {
        return {
            valid: false,
            error: 'Instagram does not support GIFs. Please use JPEG/PNG images or a video.'
        };
    }

    const textContent = data.text ? stripHTML(data.text) : '';
    if (textContent.length > INSTAGRAM_CAPTION_LIMIT) {
        return {
            valid: false,
            error: `Caption exceeds Instagram limit (${textContent.length}/${INSTAGRAM_CAPTION_LIMIT} characters).`
        };
    }

    const hashtags = textContent.match(/#[\w\u00C0-\u024F]+/g) || [];
    if (hashtags.length > INSTAGRAM_HASHTAG_LIMIT) {
        return {
            valid: false,
            error: `Exceeded Instagram hashtag limit (${hashtags.length}/${INSTAGRAM_HASHTAG_LIMIT}).`
        };
    }

    return { valid: true };
};

const validateGooglePost = (data, selectedAccounts) => {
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

const validateTikTokPost = (data, selectedAccounts) => {
    if (selectedAccounts.length === 0) return { valid: true };

    const hasMedia = data.media && data.media.length > 0;
    if (!hasMedia) {
        return {
            valid: false,
            error: 'TikTok requires at least one video or 2+ images.'
        };
    }

    if (hasMixedMedia(data.media)) {
        return {
            valid: false,
            error: 'TikTok does not support mixing photos and videos. Choose video OR photos only.'
        };
    }

    const videoCount = data.media.filter(m => isVideoMedia(m)).length;
    const imageCount = data.media.length - videoCount;
    const isVideo = videoCount > 0;
    const caption = data.text ? stripHTML(data.text).trim() : '';
    const title = data.title ? data.title.trim() : '';

    if (isVideo) {
        if (videoCount > 1) {
            return {
                valid: false,
                error: 'TikTok only supports 1 video per post. Use Bulk upload to post multiple videos as separate posts.'
            };
        }

        if (caption && caption.length > TIKTOK_VIDEO_CAPTION_LIMIT) {
            return {
                valid: false,
                error: `TikTok video caption exceeds ${TIKTOK_VIDEO_CAPTION_LIMIT} characters (current: ${caption.length})`
            };
        }

        return { valid: true };
    }

    if (imageCount > 0) {
        if (imageCount < TIKTOK_PHOTO_MIN) {
            return {
                valid: false,
                error: `TikTok photo carousel requires at least ${TIKTOK_PHOTO_MIN} images.`
            };
        }
        if (imageCount > TIKTOK_PHOTO_MAX) {
            return {
                valid: false,
                error: `TikTok photo carousel supports maximum ${TIKTOK_PHOTO_MAX} images.`
            };
        }
        if (title && title.length > TIKTOK_PHOTO_TITLE_LIMIT) {
            return {
                valid: false,
                error: `TikTok photo title exceeds ${TIKTOK_PHOTO_TITLE_LIMIT} characters (current: ${title.length})`
            };
        }
        if (caption && caption.length > TIKTOK_PHOTO_DESC_LIMIT) {
            return {
                valid: false,
                error: `TikTok photo description exceeds ${TIKTOK_PHOTO_DESC_LIMIT} characters (current: ${caption.length})`
            };
        }

        return { valid: true };
    }

    return { valid: true };
};

const validateScheduleTime = (scheduleTime, isStory = false) => {
    if (!scheduleTime) return { valid: true };
    const now = new Date();
    const scheduleDate = scheduleTime instanceof Date ? scheduleTime : new Date(scheduleTime);
    const minMinutes = isStory ? SCHEDULE_MIN_MINUTES_STORY : SCHEDULE_MIN_MINUTES_DEFAULT;
    const minTime = new Date(now.getTime() + minMinutes * MS_PER_MINUTE);
    const maxTime = new Date(now.getTime() + SCHEDULE_MAX_DAYS * MS_PER_DAY);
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
            error: `Scheduled time cannot be more than ${SCHEDULE_MAX_DAYS} days from now.`
        };
    }
    return { valid: true };
};

const validatePost = (state) => {
    const { selectedFacebook, selectedInstagram, selectedGoogle, selectedTiktok, isReel, isStory, scheduleTime, originalData } = state;
    if (selectedFacebook.length === 0 && selectedInstagram.length === 0 && selectedGoogle.length === 0 && (!selectedTiktok || selectedTiktok.length === 0)) {
        return {
            valid: false,
            error: 'Please select at least one account.'
        };
    }
    const scheduleValidation = validateScheduleTime(scheduleTime, isStory);
    if (!scheduleValidation.valid) return scheduleValidation;

    if (isStory) {
        let hasValidStoryMedia = false;

        if (selectedFacebook.length > 0) {
            const fbStoryData = getFinalPlatformData(state, 'facebook');
            if (fbStoryData.media && fbStoryData.media.length > 0) {
                hasValidStoryMedia = true;
            } else {
                return { valid: false, error: 'Facebook Story requires at least 1 image or video.' };
            }
        }

        if (selectedInstagram.length > 0) {
            const igStoryData = getFinalPlatformData(state, 'instagram');
            if (igStoryData.media && igStoryData.media.length > 0) {
                hasValidStoryMedia = true;
            } else {
                return { valid: false, error: 'Instagram Story requires at least 1 image or video.' };
            }
        }
        if (!hasValidStoryMedia) {
            const hasGlobalMedia = originalData?.media && originalData.media.length > 0;
            if (!hasGlobalMedia && selectedFacebook.length === 0 && selectedInstagram.length === 0) {
                return { valid: false, error: 'Stories require at least 1 image or video.' };
            }
        }

        return { valid: true };
    }
    const fbData = getFinalPlatformData(state, 'facebook');
    const igData = getFinalPlatformData(state, 'instagram');
    const googleData = getFinalPlatformData(state, 'google');
    const tiktokData = getFinalPlatformData(state, 'tiktok');

    const fbValidation = validateFacebookPost(fbData, selectedFacebook, isReel);
    if (!fbValidation.valid) return fbValidation;
    const igValidation = validateInstagramPost(igData, selectedInstagram, isReel, isStory);
    if (!igValidation.valid) return igValidation;
    const googleValidation = validateGooglePost(googleData, selectedGoogle);
    if (!googleValidation.valid) return googleValidation;
    const tiktokValidation = validateTikTokPost(tiktokData, selectedTiktok || []);
    if (!tiktokValidation.valid) return tiktokValidation;

    return { valid: true };
};

const getFinalPlatformData = (state, platform) => {
    return PostStateManager.getFinalData(state, platform);
};

export {
    hasMixedMedia,
    isGifMedia,
    validateFacebookPost,
    validateInstagramPost,
    validateGooglePost,
    validateTikTokPost,
    validateScheduleTime,
    validatePost,
    getFinalPlatformData,
};
