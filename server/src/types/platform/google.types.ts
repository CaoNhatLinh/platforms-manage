/**
 * Google Business-specific Types
 */

export interface GoogleBusinessLocation {
    name: string; // accounts/{id}/locations/{id}
    title: string;
    storefrontAddress?: {
        addressLines?: string[];
        locality?: string;
        postalCode?: string;
        regionCode?: string;
    };
}

export interface GooglePost {
    name: string; // Full resource name
    languageCode?: string;
    summary?: string;
    callToAction?: {
        actionType: string;
        url?: string;
    };
    media?: Array<{
        mediaFormat: 'PHOTO' | 'VIDEO';
        sourceUrl: string;
    }>;
    createTime: string;
    updateTime: string;
    state?: 'LOCAL_POST_STATE_UNSPECIFIED' | 'REJECTED' | 'LIVE' | 'PROCESSING';
}

export interface GoogleInsights {
    views?: number;
    clicks?: number;
    calls?: number;
    directionRequests?: number;
}
