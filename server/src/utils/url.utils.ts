/**
 * URL Utilities
 * Common URL manipulation and validation functions
 */

/**
 * Extract post ID from Facebook permalink
 * Format: https://www.facebook.com/{page}/posts/{postId}
 */
export const extractFacebookPostId = (permalink: string): string | null => {
    try {
        const url = new URL(permalink);
        const pathParts = url.pathname.split('/');
        const postsIndex = pathParts.indexOf('posts');
        if (postsIndex !== -1 && pathParts[postsIndex + 1]) {
            return pathParts[postsIndex + 1];
        }
        return null;
    } catch {
        return null;
    }
};

/**
 * Extract media ID from Instagram permalink
 * Format: https://www.instagram.com/p/{shortcode}/
 */
export const extractInstagramMediaId = (permalink: string): string | null => {
    try {
        const url = new URL(permalink);
        const pathParts = url.pathname.split('/').filter(Boolean);
        if (pathParts[0] === 'p' && pathParts[1]) {
            return pathParts[1];
        }
        return null;
    } catch {
        return null;
    }
};

/**
 * Build Facebook Graph API URL
 */
export const buildFacebookApiUrl = (endpoint: string, version: string = 'v21.0'): string => {
    const baseUrl = 'https://graph.facebook.com';
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${baseUrl}/${version}${cleanEndpoint}`;
};

/**
 * Build Instagram Graph API URL (same as Facebook)
 */
export const buildInstagramApiUrl = (endpoint: string, version: string = 'v21.0'): string => {
    return buildFacebookApiUrl(endpoint, version);
};

/**
 * Add query parameters to URL
 */
export const addQueryParams = (url: string, params: Record<string, string | number | boolean>): string => {
    const urlObj = new URL(url);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            urlObj.searchParams.set(key, String(value));
        }
    });
    return urlObj.toString();
};

/**
 * Validate URL format
 */
export const isValidUrl = (url: string): boolean => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

/**
 * Get domain from URL
 */
export const getDomain = (url: string): string | null => {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch {
        return null;
    }
};

/**
 * Check if URL is from Meta platforms (Facebook/Instagram)
 */
export const isMetaUrl = (url: string): boolean => {
    const domain = getDomain(url);
    if (!domain) return false;
    return domain.includes('facebook.com') ||
        domain.includes('instagram.com') ||
        domain.includes('fbcdn.net') ||
        domain.includes('cdninstagram.com');
};

/**
 * Sanitize URL for display (remove tracking params)
 */
export const sanitizeUrl = (url: string): string => {
    try {
        const urlObj = new URL(url);
        // Remove common tracking parameters
        const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'igshid'];
        trackingParams.forEach(param => urlObj.searchParams.delete(param));
        return urlObj.toString();
    } catch {
        return url;
    }
};
