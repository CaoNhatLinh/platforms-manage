const SUPPORTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
const SUPPORTED_VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v'];

const matchesMediaType = (url, extensions, pathSegment, resourceType) => {
    const lowerUrl = url.toLowerCase();
    return extensions.some((ext) => lowerUrl.includes(ext)) ||
        lowerUrl.includes(pathSegment) ||
        lowerUrl.includes(resourceType);
};

const isVideoUrl = (url) =>
    matchesMediaType(url, SUPPORTED_VIDEO_EXTENSIONS, '/video/', 'resource_type=video');

const isImageUrl = (url) =>
    matchesMediaType(url, SUPPORTED_IMAGE_EXTENSIONS, '/image/', 'resource_type=image');

const validateUrlFormat = (url, expectedType) => {
    if (!url || !url.trim()) return { valid: true, error: null };

    if (expectedType === 'image' && isVideoUrl(url)) {
        return {
            valid: false,
            error: 'This URL appears to be a video, but you selected "Image".',
            hint: `Supported image formats: ${SUPPORTED_IMAGE_EXTENSIONS.join(', ')}`,
        };
    }

    if (expectedType === 'video' && isImageUrl(url)) {
        return {
            valid: false,
            error: 'This URL appears to be an image, but you selected "Video".',
            hint: `Supported video formats: ${SUPPORTED_VIDEO_EXTENSIONS.join(', ')}`,
        };
    }

    return { valid: true, error: null };
};

const isValidUrl = (url) => {
    if (!url) return false;
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

const getMediaTypeFromUrl = (url) => {
    if (!url) return 'unknown';
    if (isVideoUrl(url)) return 'video';
    if (isImageUrl(url)) return 'image';
    return 'unknown';
};

export { getMediaTypeFromUrl, isValidUrl, validateUrlFormat };
