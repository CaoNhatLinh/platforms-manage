export const PLATFORM_LIMITS = {
    facebook: {
        post: {
            maxImages: 10,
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
    }
};


export const MESSAGES = {
    FB_NO_MIXED_MEDIA: 'Facebook does not support mixing photos and videos in the same post.',
    FB_MAX_IMAGES: 'Facebook allows a maximum of 10 images per post.',
    IG_MEDIA_REQUIRED: 'Instagram requires at least 1 photo or video to post.',
    IG_MAX_IMAGES: 'Instagram allows a maximum of 10 items in a carousel.',
    IG_CAPTION_TOO_LONG: 'Caption exceeds 2,200 characters limit.',
    IG_TOO_MANY_HASHTAGS: 'Exceeds 30 hashtags limit.',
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
        content = '',
        isReel = false,
        isStory = false
    }) {
        const errors = [];
        const warnings = [];

        
        const hasFacebook = selectedAccounts.some(acc =>
            acc.platform === 'facebook' || acc.provider === 'facebook_page'
        );
        const hasInstagram = selectedAccounts.some(acc =>
            acc.platform === 'instagram' || acc.provider === 'instagram_business'
        );

        
        const videoUrls = mediaUrls.filter(url => isVideoUrl(url));
        const imageUrls = mediaUrls.filter(url => !isVideoUrl(url));
        const hasVideos = videoUrls.length > 0;
        const hasImages = imageUrls.length > 0;
        const hasMixedMedia = hasVideos && hasImages;

        
        if (hasFacebook) {
            if (isReel) {
                if (hasImages && !hasVideos) {
                    errors.push({ platform: 'facebook', message: MESSAGES.REEL_VIDEO_ONLY });
                }
            } else if (isStory) {
                if (mediaUrls.length > 1) {
                    errors.push({ platform: 'facebook', message: MESSAGES.STORY_SINGLE_MEDIA });
                }
            } else {
                
                if (hasMixedMedia) {
                    errors.push({ platform: 'facebook', message: MESSAGES.FB_NO_MIXED_MEDIA });
                }
                if (imageUrls.length > 10) {
                    errors.push({ platform: 'facebook', message: MESSAGES.FB_MAX_IMAGES });
                }
            }
        }

        
        if (hasInstagram) {
            if (isReel) {
                if (hasImages && !hasVideos) {
                    errors.push({ platform: 'instagram', message: MESSAGES.REEL_VIDEO_ONLY });
                }
                if (mediaUrls.length === 0) {
                    errors.push({ platform: 'instagram', message: 'Reels require a video.' });
                }
            } else if (isStory) {
                if (mediaUrls.length === 0) {
                    errors.push({ platform: 'instagram', message: MESSAGES.STORY_MEDIA_REQUIRED });
                }
                if (mediaUrls.length > 1) {
                    errors.push({ platform: 'instagram', message: MESSAGES.STORY_SINGLE_MEDIA });
                }
            } else {
                
                if (mediaUrls.length === 0) {
                    errors.push({ platform: 'instagram', message: MESSAGES.IG_MEDIA_REQUIRED });
                }
                if (imageUrls.length > 10) {
                    errors.push({ platform: 'instagram', message: MESSAGES.IG_MAX_IMAGES });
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
        const grouped = { facebook: [], instagram: [], general: [] };
        errors.forEach(err => {
            if (err.platform === 'facebook') grouped.facebook.push(err.message);
            else if (err.platform === 'instagram') grouped.instagram.push(err.message);
            else grouped.general.push(err.message);
        });
        return grouped;
    }
}


export const postValidationService = new PostValidationService();