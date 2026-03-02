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


export const isVideoUrl = (url) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    return /\.(mp4|mov|avi|mkv|webm)$/i.test(lower) ||
        lower.includes('/video/') ||
        lower.includes('resource_type=video');
};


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


        // Detect platforms by provider field (e.g. 'facebook_page', 'instagram_business')
        const hasFacebook = selectedAccounts.some(acc =>
            (acc.provider || '').toLowerCase().includes('facebook') || acc.platform === 'facebook'
        );
        const hasInstagram = selectedAccounts.some(acc =>
            (acc.provider || '').toLowerCase().includes('instagram') || acc.platform === 'instagram'
        );
        const hasTikTok = selectedAccounts.some(acc =>
            (acc.provider || '').toLowerCase().includes('tiktok') || acc.platform === 'tiktok'
        );
        const hasGoogle = selectedAccounts.some(acc =>
            (acc.provider || '').toLowerCase().includes('google') || acc.platform === 'google'
        );

        const isVideoItem = (item) => {
            if (!item) return false;
            if (typeof item === 'string') return isVideoUrl(item);
            if (item.type?.startsWith('video')) return true;
            if (item.resource_type === 'video') return true;
            if (item.file?.type?.startsWith('video')) return true;
            return isVideoUrl(item.url);
        };

        // Use mediaItems if provided (rich objects), otherwise fallback to URLs
        const itemsToCheck = mediaItems.length > 0 ? mediaItems : mediaUrls;

        const videoItems = itemsToCheck.filter(item => isVideoItem(item));
        const imageItems = itemsToCheck.filter(item => !isVideoItem(item));

        const hasVideos = videoItems.length > 0;
        const hasImages = imageItems.length > 0;
        const hasMixedMedia = hasVideos && hasImages;


        // Unified media count (prefer rich mediaItems over plain URLs)
        const mediaCount = itemsToCheck.length;

        if (hasFacebook) {
            if (isReel) {
                if (hasImages && !hasVideos) {
                    errors.push({ platform: 'facebook', message: MESSAGES.REEL_VIDEO_ONLY });
                }
                if (mediaCount === 0) {
                    errors.push({ platform: 'facebook', message: 'Reels require a video.' });
                }
            } else if (isStory) {
                if (mediaCount === 0) {
                    errors.push({ platform: 'facebook', message: MESSAGES.STORY_MEDIA_REQUIRED });
                }
            } else {
                if (hasMixedMedia) {
                    errors.push({ platform: 'facebook', message: MESSAGES.FB_NO_MIXED_MEDIA });
                }
                if (imageItems.length > 10) {
                    errors.push({ platform: 'facebook', message: MESSAGES.FB_MAX_IMAGES });
                }
                if (videoItems.length > 1) {
                    errors.push({ platform: 'facebook', message: MESSAGES.FB_MAX_VIDEOS });
                }
            }
        }

        if (hasInstagram) {
            if (isReel) {
                if (hasImages && !hasVideos) {
                    errors.push({ platform: 'instagram', message: MESSAGES.REEL_VIDEO_ONLY });
                }
                if (mediaCount === 0) {
                    errors.push({ platform: 'instagram', message: 'Reels require a video.' });
                }
            } else if (isStory) {
                if (mediaCount === 0) {
                    errors.push({ platform: 'instagram', message: MESSAGES.STORY_MEDIA_REQUIRED });
                }
            } else {
                if (mediaCount === 0) {
                    errors.push({ platform: 'instagram', message: MESSAGES.IG_MEDIA_REQUIRED });
                }
                if (mediaCount > 10) {
                    errors.push({ platform: 'instagram', message: MESSAGES.IG_MAX_ITEMS });
                }
                if (content.length > 2200) {
                    errors.push({ platform: 'instagram', message: MESSAGES.IG_CAPTION_TOO_LONG });
                }
                const hashCount = (content.match(/#\w+/g) || []).length;
                if (hashCount > 30) {
                    warnings.push({ platform: 'instagram', message: MESSAGES.IG_TOO_MANY_HASHTAGS });
                }
            }
        }

        if (hasTikTok) {
            if (mediaCount === 0) {
                errors.push({ platform: 'tiktok', message: 'TikTok requires at least one video or 2+ images.' });
            } else if (hasMixedMedia) {
                errors.push({ platform: 'tiktok', message: 'TikTok does not support mixing photos and videos.' });
            } else if (hasVideos && videoItems.length > 1) {
                errors.push({ platform: 'tiktok', message: 'TikTok supports only 1 video per post.' });
            } else if (!hasVideos && imageItems.length < 2) {
                errors.push({ platform: 'tiktok', message: 'TikTok photo carousel requires at least 2 images.' });
            } else if (!hasVideos && imageItems.length > 35) {
                errors.push({ platform: 'tiktok', message: 'TikTok photo carousel supports max 35 images.' });
            }
            // TikTok video caption max 2200 chars
            if (hasVideos && content.length > 2200) {
                errors.push({ platform: 'tiktok', message: MESSAGES.TT_CAPTION_TOO_LONG });
            }
        }

        if (hasGoogle) {
            if (!isReel && !isStory) {
                const hasContent = content.trim().length > 0;
                if (!hasContent && mediaCount === 0) {
                    errors.push({ platform: 'google', message: MESSAGES.GOOGLE_EMPTY_POST });
                }
                if (content.length > 1500) {
                    errors.push({ platform: 'google', message: MESSAGES.GOOGLE_CAPTION_TOO_LONG });
                }
                if (mediaCount > 10) {
                    errors.push({ platform: 'google', message: 'Google allows a maximum of 10 media items per post.' });
                }
            }
        }


        if (selectedAccounts.length === 0) {
            errors.push({ message: MESSAGES.NO_PLATFORM });
        }

        return {
            errors,
            warnings,
            canPublish: errors.length === 0
        };
    }


    getErrorsByPlatform(errors) {
        const grouped = { facebook: [], instagram: [], tiktok: [], google: [], general: [] };
        errors.forEach(err => {
            if (err.platform === 'facebook') grouped.facebook.push(err.message);
            else if (err.platform === 'instagram') grouped.instagram.push(err.message);
            else if (err.platform === 'tiktok') grouped.tiktok.push(err.message);
            else if (err.platform === 'google') grouped.google.push(err.message);
            else grouped.general.push(err.message);
        });
        return grouped;
    }
}


export const postValidationService = new PostValidationService();
