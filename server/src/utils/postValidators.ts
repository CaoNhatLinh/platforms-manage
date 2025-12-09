export interface ValidationResult {
    isValid: boolean;
    canSkip: boolean;
    reason?: string;
}


export const isVideoUrl = (url: string): boolean => {
    return url.match(/\.(mp4|mov|avi|mkv|webm)$/i) !== null || 
           url.includes('/video/') || 
           url.includes('resource_type=video');
};


export const hasMixedMedia = (mediaUrls: string[]): boolean => {
    if (!mediaUrls || mediaUrls.length <= 1) return false;
    
    const hasVideo = mediaUrls.some(url => isVideoUrl(url));
    const hasImage = mediaUrls.some(url => !isVideoUrl(url));
    
    return hasVideo && hasImage;
};


export const validateFacebookPost = (
    message: string | undefined,
    mediaUrls: string[] | undefined,
    link: string | undefined
): ValidationResult => {
    const hasContent = message && message.trim().length > 0;
    const hasMedia = mediaUrls && mediaUrls.length > 0;
    const hasLink = link && link.trim().length > 0;

    
    
    
    
    
    
    
    
    if (!hasContent && !hasMedia && !hasLink) {
        return {
            isValid: false,
            canSkip: true,
            reason: 'No content for Facebook'
        };
    }

    if (hasMedia && hasMixedMedia(mediaUrls!)) {
        return {
            isValid: false,
            canSkip: false,
            reason: 'Facebook does not support mixing photos and videos'
        };
    }

    return { isValid: true, canSkip: false };
};


export const validateInstagramPost = (
    message: string | undefined,
    mediaUrls: string[] | undefined
): ValidationResult => {
    const hasMedia = mediaUrls && mediaUrls.length > 0;

    if (!hasMedia) {
        return {
            isValid: false,
            canSkip: true,
            reason: 'Instagram requires at least one media item'
        };
    }
    if (mediaUrls!.length > 10) {
        return {
            isValid: false,
            canSkip: false,
            reason: 'Instagram allows maximum 10 media items'
        };
    }

    return { isValid: true, canSkip: false };
};


export const validateGooglePost = (
    message: string | undefined,
    mediaUrls: string[] | undefined,
    link: string | undefined
): ValidationResult => {
    const hasContent = message && message.trim().length > 0;
    const hasMedia = mediaUrls && mediaUrls.length > 0;
    const hasLink = link && link.trim().length > 0;

    
    
    
    
    

    if (!hasContent && !hasMedia && !hasLink) {
        return {
            isValid: false,
            canSkip: true,
            reason: 'No content for Google Business Profile'
        };
    }

    return { isValid: true, canSkip: false };
};