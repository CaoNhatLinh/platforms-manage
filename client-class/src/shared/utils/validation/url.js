/**
 * URL validation utilities
 */

// Supported media formats
const SUPPORTED_FORMATS = {
    image: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'],
    video: ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v']
};

/**
 * Validate URL format cho media (image/video)
 * @param {string} url - URL cần validate
 * @param {string} expectedType - Expected media type ('image' | 'video')
 * @returns {{ valid: boolean, error: string|null, hint?: string }} Validation result
 */
export const validateUrlFormat = (url, expectedType) => {
    if (!url || !url.trim()) return { valid: true, error: null };

    const lowerUrl = url.toLowerCase();

    // Kiểm tra xem URL có phải video không
    const isVideoUrl = SUPPORTED_FORMATS.video.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/video/') ||
        lowerUrl.includes('resource_type=video');

    // Kiểm tra xem URL có phải image không
    const isImageUrl = SUPPORTED_FORMATS.image.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/image/') ||
        lowerUrl.includes('resource_type=image');

    if (expectedType === 'image' && isVideoUrl) {
        return {
            valid: false,
            error: 'This URL appears to be a video, but you selected "Image".',
            hint: `Supported image formats: ${SUPPORTED_FORMATS.image.join(', ')}`
        };
    }

    if (expectedType === 'video' && isImageUrl) {
        return {
            valid: false,
            error: 'This URL appears to be an image, but you selected "Video".',
            hint: `Supported video formats: ${SUPPORTED_FORMATS.video.join(', ')}`
        };
    }

    return { valid: true, error: null };
};

/**
 * Check if URL is valid
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
export const isValidUrl = (url) => {
    if (!url) return false;
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

/**
 * Get media type from URL
 * @param {string} url - URL to check
 * @returns {'image'|'video'|'unknown'} Detected media type
 */
export const getMediaTypeFromUrl = (url) => {
    if (!url) return 'unknown';
    
    const lowerUrl = url.toLowerCase();
    
    if (SUPPORTED_FORMATS.video.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/video/') ||
        lowerUrl.includes('resource_type=video')) {
        return 'video';
    }
    
    if (SUPPORTED_FORMATS.image.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/image/') ||
        lowerUrl.includes('resource_type=image')) {
        return 'image';
    }
    
    return 'unknown';
};
