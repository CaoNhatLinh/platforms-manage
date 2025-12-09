/**
 * Platform Constants
 * Platform names, limits, and configurations
 */

export const PLATFORM_NAMES = {
    FACEBOOK: 'facebook',
    INSTAGRAM: 'instagram',
    GOOGLE: 'google'
} as const;

export const POST_STATUS = {
    PENDING: 'pending',
    SUCCESS: 'SUCCESS',
    FAILED: 'FAILED',
    SKIPPED: 'SKIPPED',
    PUBLISHED: 'PUBLISHED',
    SCHEDULED: 'SCHEDULED',
    DRAFT: 'DRAFT'
} as const;

export const MEDIA_LIMITS = {
    facebook: {
        post: {
            maxImages: 10,
            maxVideos: 1,
            maxVideoSize: 10 * 1024 * 1024 * 1024, // 10GB
            maxImageSize: 4 * 1024 * 1024 // 4MB
        },
        story: {
            maxDuration: 60 // seconds
        }
    },
    instagram: {
        post: {
            maxItems: 10,
            minItems: 1
        },
        reel: {
            minDuration: 3, // seconds
            maxDuration: 90 // seconds
        },
        story: {
            maxDuration: 60 // seconds
        }
    }
} as const;

export const COLLECTIONS = {
    USERS: 'users',
    DRAFTS: 'drafts',
    SOCIAL_ACCOUNTS: 'social_accounts',
    POSTS: 'posts',
    SCHEDULED_STORIES: 'scheduled_stories'
} as const;

export type PlatformName = typeof PLATFORM_NAMES[keyof typeof PLATFORM_NAMES];
export type PostStatusType = typeof POST_STATUS[keyof typeof POST_STATUS];
