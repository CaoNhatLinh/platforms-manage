/**
 * Platform and Post Constants
 * Configuration for different social media platforms and post features
 */

export const PLATFORM_TABS = [
    { id: 'original', label: 'Original Draft' },
    { id: 'facebook', label: 'Facebook' },
    { id: 'instagram', label: 'Instagram' },
    { id: 'google', label: 'Google Business' }
];

export const MEDIA_LIMITS = {
    instagram: { max: 10, min: 1 },
    facebook: { max: 100, min: 0 },
    google: { max: 10, min: 0 }
};

export const PLATFORM_FEATURES = {
    facebook: {
        supportsLink: true,
        supportsMixedMedia: false,
        supportsReels: true,
        supportsStory: true
    },
    instagram: {
        supportsLink: false,
        supportsMixedMedia: true,
        supportsReels: true,
        supportsStory: true
    },
    google: {
        supportsLink: true,
        supportsMixedMedia: true,
        supportsReels: false,
        supportsStory: false
    }
};

export const POST_STATUS = {
    DRAFT: 'DRAFT',
    SCHEDULED: 'SCHEDULED',
    PUBLISHED: 'PUBLISHED',
    FAILED: 'FAILED'
};

export const CONTENT_TYPES = {
    TEXT: 'text',
    IMAGE: 'image',
    VIDEO: 'video',
    REEL: 'reel',
    LINK: 'link',
    CAROUSEL: 'carousel'
};
