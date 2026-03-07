export const PLATFORM_LIMITS = {
    facebook: {
        post: {
            maxImages: 10,
            maxVideos: 1,
            allowMixedMedia: false,
            mediaRequired: false,
            captionMaxLength: 63206
        },
        reel: {
            mediaType: 'video'
        },
        story: {
            singleMediaOnly: true,
            maxVideoDuration: 60
        }
    },
    instagram: {
        post: {
            maxItems: 10,
            allowMixedMedia: true,
            mediaRequired: true,
            captionMaxLength: 2200,
            maxHashtags: 30,
            maxMentions: 20
        },
        reel: {
            mediaType: 'video'
        },
        story: {
            mediaRequired: true,
            singleMediaOnly: true,
            maxVideoDuration: 60
        }
    },
    tiktok: {
        video: {
            maxVideos: 1,
            captionMaxLength: 2200,
            allowMixedMedia: false,
            mediaRequired: true
        },
        photo: {
            minImages: 2,
            maxImages: 35,
            titleMaxLength: 90,
            descriptionMaxLength: 4000,
            allowMixedMedia: false,
            mediaRequired: true
        }
    },
    google: {
        post: {
            maxMedia: 10,
            mediaRequired: false,
            captionMaxLength: 1500
        }
    }
};

export const MESSAGES = {
    FB_NO_MIXED_MEDIA: 'Facebook does not support mixing photos and videos in the same post.',
    FB_MAX_IMAGES: 'Facebook allows a maximum of 10 images per post.',
    FB_MAX_VIDEOS: 'Facebook supports only 1 video per post.',
    IG_MEDIA_REQUIRED: 'Instagram requires at least 1 photo or video to post.',
    IG_MAX_ITEMS: 'Instagram allows a maximum of 10 items in a carousel.',
    IG_CAPTION_TOO_LONG: 'Caption exceeds 2,200 characters limit.',
    IG_TOO_MANY_HASHTAGS: 'Exceeds 30 hashtags limit.',
    TT_CAPTION_TOO_LONG: 'TikTok video caption exceeds 2,200 characters limit.',
    GOOGLE_EMPTY_POST: 'Google post requires text, media, or a link.',
    GOOGLE_CAPTION_TOO_LONG: 'Google post exceeds 1,500 characters limit.',
    REEL_VIDEO_ONLY: 'Reels only accept videos, not images.',
    STORY_SINGLE_MEDIA: 'Story only accepts 1 photo or 1 video.',
    STORY_MEDIA_REQUIRED: 'Story requires at least 1 photo or video.',
    NO_PLATFORM: 'Please select at least 1 account to publish.'
};

const VIDEO_URL_PATTERN = /\.(mp4|mov|avi|mkv|webm)$/i;

const FB_MAX_IMAGES = 10;
const FB_MAX_VIDEOS = 1;
const IG_MAX_CAROUSEL = 10;
const IG_CAPTION_MAX = 2200;
const IG_MAX_HASHTAGS = 30;
const TT_CAPTION_MAX = 2200;
const TT_MIN_PHOTO_CAROUSEL = 2;
const TT_MAX_PHOTO_CAROUSEL = 35;
const GOOGLE_CAPTION_MAX = 1500;
const GOOGLE_MAX_MEDIA = 10;

export const isVideoUrl = (url) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    return VIDEO_URL_PATTERN.test(lower) ||
        lower.includes('/video/') ||
        lower.includes('resource_type=video');
};

const isVideoItem = (item) => {
    if (!item) return false;
    if (typeof item === 'string') return isVideoUrl(item);
    if (item.type?.startsWith('video')) return true;
    if (item.resource_type === 'video') return true;
    if (item.file?.type?.startsWith('video')) return true;
    return isVideoUrl(item.url);
};

const hasPlatform = (accounts, platformName) =>
    accounts.some(acc =>
        (acc.provider || '').toLowerCase().includes(platformName) ||
        acc.platform === platformName
    );

class PostValidationService {
    validate({
        selectedAccounts = [],
        mediaUrls = [],
        mediaItems = [],
        content = '',
        isReel = false,
        isStory = false
    }) {
        const errors = [];
        const warnings = [];

        const isFacebook = hasPlatform(selectedAccounts, 'facebook');
        const isInstagram = hasPlatform(selectedAccounts, 'instagram');
        const isTikTok = hasPlatform(selectedAccounts, 'tiktok');
        const isGoogle = hasPlatform(selectedAccounts, 'google');

        const itemsToCheck = mediaItems.length > 0 ? mediaItems : mediaUrls;
        const videoItems = itemsToCheck.filter(isVideoItem);
        const imageItems = itemsToCheck.filter(item => !isVideoItem(item));
        const hasVideos = videoItems.length > 0;
        const hasImages = imageItems.length > 0;
        const hasMixedMedia = hasVideos && hasImages;
        const mediaCount = itemsToCheck.length;

        if (isFacebook) {
            this._validateFacebook(errors, { isReel, isStory, hasImages, hasVideos, hasMixedMedia, mediaCount, imageItems, videoItems });
        }

        if (isInstagram) {
            this._validateInstagram(errors, warnings, { isReel, isStory, mediaCount, content, hasImages, hasVideos });
        }

        if (isTikTok) {
            this._validateTikTok(errors, { mediaCount, hasMixedMedia, hasVideos, videoItems, imageItems, content });
        }

        if (isGoogle) {
            this._validateGoogle(errors, { isReel, isStory, content, mediaCount });
        }

        if (selectedAccounts.length === 0) {
            errors.push({ message: MESSAGES.NO_PLATFORM });
        }

        return { errors, warnings, canPublish: errors.length === 0 };
    }

    _validateFacebook(errors, { isReel, isStory, hasImages, hasVideos, hasMixedMedia, mediaCount, imageItems, videoItems }) {
        if (isReel) {
            if (hasImages && !hasVideos) {
                errors.push({ platform: 'facebook', message: MESSAGES.REEL_VIDEO_ONLY });
            }
            if (mediaCount === 0) {
                errors.push({ platform: 'facebook', message: 'Reels require a video.' });
            }
            return;
        }

        if (isStory) {
            if (mediaCount === 0) {
                errors.push({ platform: 'facebook', message: MESSAGES.STORY_MEDIA_REQUIRED });
            }
            return;
        }

        if (hasMixedMedia) {
            errors.push({ platform: 'facebook', message: MESSAGES.FB_NO_MIXED_MEDIA });
        }
        if (imageItems.length > FB_MAX_IMAGES) {
            errors.push({ platform: 'facebook', message: MESSAGES.FB_MAX_IMAGES });
        }
        if (videoItems.length > FB_MAX_VIDEOS) {
            errors.push({ platform: 'facebook', message: MESSAGES.FB_MAX_VIDEOS });
        }
    }

    _validateInstagram(errors, warnings, { isReel, isStory, mediaCount, content, hasImages, hasVideos }) {
        if (isReel) {
            if (hasImages && !hasVideos) {
                errors.push({ platform: 'instagram', message: MESSAGES.REEL_VIDEO_ONLY });
            }
            if (mediaCount === 0) {
                errors.push({ platform: 'instagram', message: 'Reels require a video.' });
            }
            return;
        }

        if (isStory) {
            if (mediaCount === 0) {
                errors.push({ platform: 'instagram', message: MESSAGES.STORY_MEDIA_REQUIRED });
            }
            return;
        }

        if (mediaCount === 0) {
            errors.push({ platform: 'instagram', message: MESSAGES.IG_MEDIA_REQUIRED });
        }
        if (mediaCount > IG_MAX_CAROUSEL) {
            errors.push({ platform: 'instagram', message: MESSAGES.IG_MAX_ITEMS });
        }
        if (content.length > IG_CAPTION_MAX) {
            errors.push({ platform: 'instagram', message: MESSAGES.IG_CAPTION_TOO_LONG });
        }

        const hashCount = (content.match(/#\w+/g) || []).length;
        if (hashCount > IG_MAX_HASHTAGS) {
            warnings.push({ platform: 'instagram', message: MESSAGES.IG_TOO_MANY_HASHTAGS });
        }
    }

    _validateTikTok(errors, { mediaCount, hasMixedMedia, hasVideos, videoItems, imageItems, content }) {
        if (mediaCount === 0) {
            errors.push({ platform: 'tiktok', message: 'TikTok requires at least one video or 2+ images.' });
        } else if (hasMixedMedia) {
            errors.push({ platform: 'tiktok', message: 'TikTok does not support mixing photos and videos.' });
        } else if (hasVideos && videoItems.length > 1) {
            errors.push({ platform: 'tiktok', message: 'TikTok supports only 1 video per post.' });
        } else if (!hasVideos && imageItems.length < TT_MIN_PHOTO_CAROUSEL) {
            errors.push({ platform: 'tiktok', message: 'TikTok photo carousel requires at least 2 images.' });
        } else if (!hasVideos && imageItems.length > TT_MAX_PHOTO_CAROUSEL) {
            errors.push({ platform: 'tiktok', message: 'TikTok photo carousel supports max 35 images.' });
        }

        if (hasVideos && content.length > TT_CAPTION_MAX) {
            errors.push({ platform: 'tiktok', message: MESSAGES.TT_CAPTION_TOO_LONG });
        }
    }

    _validateGoogle(errors, { isReel, isStory, content, mediaCount }) {
        if (isReel || isStory) return;

        const hasContent = content.trim().length > 0;
        if (!hasContent && mediaCount === 0) {
            errors.push({ platform: 'google', message: MESSAGES.GOOGLE_EMPTY_POST });
        }
        if (content.length > GOOGLE_CAPTION_MAX) {
            errors.push({ platform: 'google', message: MESSAGES.GOOGLE_CAPTION_TOO_LONG });
        }
        if (mediaCount > GOOGLE_MAX_MEDIA) {
            errors.push({ platform: 'google', message: 'Google allows a maximum of 10 media items per post.' });
        }
    }

    getErrorsByPlatform(errors) {
        const grouped = { facebook: [], instagram: [], tiktok: [], google: [], general: [] };
        errors.forEach(err => {
            const key = grouped[err.platform] ? err.platform : 'general';
            grouped[key].push(err.message);
        });
        return grouped;
    }
}

export const postValidationService = new PostValidationService();
