/**
 * API Limitation Constants
 * Định nghĩa các giới hạn của từng platform API để hiển thị warning cho user
 */

export const API_LIMITATIONS = {
    instagram: {
        post: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'Instagram API does not support editing or deleting posts. Please use the Instagram app directly.'
        },
        reel: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'Instagram API does not support editing or deleting Reels. Please use the Instagram app directly.'
        },
        story: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'Instagram Stories cannot be edited or deleted via API. Stories expire automatically after 24 hours.'
        }
    },

    facebook: {
        post: {
            canEdit: true,
            canDelete: true,
            editableFields: ['message'],
            nonEditableFields: ['media', 'link', 'attachments'],
            reason: 'Only the post message (text) can be edited. Media and links cannot be changed after publishing.'
        },
        reel: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'Facebook Reels cannot be edited or deleted via API once published.'
        },
        story: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'Facebook Stories cannot be edited or deleted via API. Stories expire automatically after 24 hours.'
        },
        video: {
            canEdit: true,
            canDelete: true,
            editableFields: ['description', 'title'],
            reason: 'Only video title and description can be edited.'
        }
    },

    google: {
        post: {
            canEdit: true,
            canDelete: true,
            editableFields: ['summary', 'media', 'callToAction'],
            reason: 'Post content, media, and call-to-action can be edited.'
        }
    },

    tiktok: {
        video: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'TikTok API does not support editing or deleting videos. Please use the TikTok app directly.',
            rateLimit: {
                initRequestsPerMinute: 6,
                videosPerDay: 15
            }
        },
        post: {
            canEdit: false,
            canDelete: false,
            editableFields: [],
            reason: 'TikTok videos cannot be modified after publishing via API.'
        }
    }
};


export function getEditCapability(platform, contentType) {
    const platformLimits = API_LIMITATIONS[platform];
    if (!platformLimits) {
        return { canEdit: false, reason: 'Unknown platform', editableFields: [] };
    }

    const typeLimit = platformLimits[contentType] || platformLimits.post;
    return {
        canEdit: typeLimit.canEdit,
        canDelete: typeLimit.canDelete,
        reason: typeLimit.reason,
        editableFields: typeLimit.editableFields || [],
        nonEditableFields: typeLimit.nonEditableFields || []
    };
}


export function getDeleteCapability(platform, contentType) {
    const platformLimits = API_LIMITATIONS[platform];
    if (!platformLimits) {
        return { canDelete: false, reason: 'Unknown platform' };
    }

    const typeLimit = platformLimits[contentType] || platformLimits.post;
    return {
        canDelete: typeLimit.canDelete,
        reason: typeLimit.reason
    };
}


export function getWarningMessage(action, platform, contentType) {
    const capability = action === 'edit'
        ? getEditCapability(platform, contentType)
        : getDeleteCapability(platform, contentType);

    if (action === 'edit' && !capability.canEdit) {
        return {
            title: 'Cannot Edit This Content',
            message: capability.reason,
            type: 'error'
        };
    }

    if (action === 'delete' && !capability.canDelete) {
        return {
            title: 'Cannot Delete This Content',
            message: capability.reason,
            type: 'error'
        };
    }

    if (action === 'edit' && capability.editableFields?.length > 0) {
        return {
            title: 'Limited Editing',
            message: `${capability.reason}\n\nEditable fields: ${capability.editableFields.join(', ')}`,
            type: 'warning'
        };
    }

    return null;
}


export function detectPostType(post) {
    let platform = 'facebook';
    let contentType = 'post';

    if (post.id?.startsWith('ig_') || post.platform === 'instagram') {
        platform = 'instagram';
    } else if (post.id?.startsWith('google_') || post.platform === 'google') {
        platform = 'google';
    } else if (post.id?.startsWith('tiktok_') || post.platform === 'tiktok') {
        platform = 'tiktok';
    } else if (post.id?.startsWith('fb_') || post.platform === 'facebook') {
        platform = 'facebook';
    }

    if (post.isStory || post.type === 'story' || post.media_product_type === 'STORY') {
        contentType = 'story';
    } else if (post.isReel || post.type === 'reel' || post.media_product_type === 'REELS') {
        contentType = 'reel';
    } else if (post.type === 'video') {
        contentType = 'video';
    } else {
        contentType = 'post';
    }

    return { platform, contentType };
}
