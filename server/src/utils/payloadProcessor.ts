export interface PlatformData {
    message?: string;
    mediaUrls?: string[];
    link?: string;
}

export interface ProcessedPayload {
    message: string;
    mediaUrls: string[];
    link?: string;
}


export const getDataForPlatform = (
    platform: 'facebook' | 'instagram' | 'google',
    originalData: PlatformData,
    platformSpecific?: Record<string, any>
): ProcessedPayload => {
    const baseData = {
        message: originalData.message || '',
        mediaUrls: originalData.mediaUrls || [],
        link: originalData.link
    };

    
    if (!platformSpecific || !platformSpecific[platform]) {
        return baseData;
    }

    const specific = platformSpecific[platform];
    
    return {
        message: specific.message !== undefined ? specific.message : baseData.message,
        mediaUrls: specific.mediaUrls !== undefined ? specific.mediaUrls : baseData.mediaUrls,
        link: specific.link !== undefined ? specific.link : baseData.link
    };
};


export const hasAnyContent = (data: ProcessedPayload): boolean => {
    const hasText = data.message && data.message.trim().length > 0;
    const hasMedia = data.mediaUrls && data.mediaUrls.length > 0;
    const hasLink = data.link && data.link.trim().length > 0;
    
    return !!(hasLink||hasText || hasMedia );
};