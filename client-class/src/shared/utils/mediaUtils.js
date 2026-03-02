import { logInfo } from '@/shared/utils/logger';

/**
 * Đảm bảo URL sử dụng HTTPS
 */
export const ensureHttps = (url) => {
    if (!url || typeof url !== 'string') return url;
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    return url.replace(/^http:\/\//i, 'https://');
};

/**
 * Lấy URL hiển thị từ media item
 * Hỗ trợ cả remote URL và local file (blob URL)
 */
export const getMediaUrl = (item) => {
    if (!item) return null;
    // Ưu tiên: url > thumbnailUrl > blob từ file
    if (item.url) return ensureHttps(item.url);
    if (item.thumbnailUrl) return ensureHttps(item.thumbnailUrl);
    // Nếu là local file, tạo blob URL
    if (item.file && item.file instanceof File) {
        return URL.createObjectURL(item.file);
    }
    return null;
};

export const getVideoMetadata = (fileOrUrl) => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.muted = true;
        video.playsInline = true;

        const captureThumbnail = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                // Reduce quality slightly for thumbnails to save memory
                const thumbnail = canvas.toDataURL('image/jpeg', 0.7);

                resolve({
                    duration: video.duration,
                    width: video.videoWidth,
                    height: video.videoHeight,
                    thumbnail
                });
            } catch (e) {
                logInfo('Failed to capture video thumbnail (CORS?)', e);
                // Return metadata without thumbnail if capture fails
                resolve({
                    duration: video.duration,
                    width: video.videoWidth,
                    height: video.videoHeight,
                    thumbnail: null
                });
            } finally {
                if (fileOrUrl instanceof File) {
                    URL.revokeObjectURL(video.src);
                }
                video.remove();
            }
        };

        // Wait for metadata, then seek to capture frame
        video.onloadedmetadata = () => {
            // Seek to 0.5s or duration/2 if shorter, to avoid black starting frames
            let seekTime = 0.5;
            if (video.duration < 1) seekTime = 0;
            video.currentTime = seekTime;
        };

        video.onseeked = () => {
            captureThumbnail();
        };

        video.onerror = () => {
            reject(new Error("Failed to load video metadata"));
        };

        if (fileOrUrl instanceof File) {
            video.src = URL.createObjectURL(fileOrUrl);
        } else {
            video.src = fileOrUrl;
            video.crossOrigin = 'anonymous';
        }
    });
};

/**
 * Get file size from URL (HEAD request)
 */
export const getUrlFileSize = async (url) => {
    if (!url) return 0;
    try {
        const response = await fetch(url, { method: 'HEAD' });
        const size = response.headers.get('content-length');
        return size ? parseInt(size, 10) : 0;
    } catch (e) {
        logInfo('Failed to get file size', e);
        return 0;
    }
};

/**
 * Generate Cloudinary Thumbnail URL
 */
export const getCloudinaryThumbnail = (url, width = 96, height = 96) => {
    if (!url) return '';
    if (url.includes('cloudinary.com') && url.includes('/upload/')) {
        const parts = url.split('/upload/');
        return ensureHttps(`${parts[0]}/upload/w_${width},h_${height},c_fill,q_auto/${parts[1].replace(/\.[^/.]+$/, ".jpg")}`);
    }
    return ensureHttps(url);
};

/**
 * Prepare local files for preview with metadata
 * Loads video duration, width, height for validation
 */
export const prepareLocalMedia = async (files) => {
    const fileArray = Array.from(files);
    return Promise.all(fileArray.map(async (file) => {
        const isVideo = file.type.startsWith('video/');
        let duration, width, height, thumbnail;

        if (isVideo) {
            try {
                const metadata = await getVideoMetadata(file);
                duration = metadata.duration;
                width = metadata.width;
                height = metadata.height;
                thumbnail = metadata.thumbnail;
            } catch (error) {
                logInfo('Failed to load video metadata: ' + file.name, error);
            }
        }

        return {
            id: Date.now() + Math.random().toString(36).substr(2, 9),
            file,
            url: URL.createObjectURL(file), // Stable URL for File
            type: isVideo ? 'video' : 'image',
            isLocal: true,
            name: file.name,
            duration,
            width,
            height,
            thumbnailUrl: thumbnail // Use generated thumbnail
        };
    }));
};

/**
 * Create media object from URL with metadata
 * Loads video duration for validation
 */
export const createMediaFromUrl = async (url, type = 'image') => {
    let duration, width, height, thumbnail;

    if (type === 'video') {
        try {
            const metadata = await getVideoMetadata(url);
            duration = metadata.duration;
            width = metadata.width;
            height = metadata.height;
            thumbnail = metadata.thumbnail;
        } catch (error) {
            logInfo('Failed to load video metadata from URL: ' + url, error);
        }
    }

    return {
        id: Date.now() + Math.random().toString(36).substr(2, 9),
        url,
        type,
        isLocal: false,
        duration,
        width,
        height,
        thumbnailUrl: thumbnail
    };
};




export const isVideoMedia = (media) => {
    if (!media) return false;
    const url = typeof media === 'string' ? media : (media.url || '');
    if (!url) return false;
    return /\.(mp4|mov|avi|wmv|flv|webm|mkv)$/i.test(url) ||
        url.includes('/video/') ||
        (typeof media === 'object' && media.type === 'video');
};

/**
 * Get display URL for post media (handling legacy structure)
 */
export const getDisplayMediaUrl = (post) => {
    if (!post) return null;
    if (post.media && post.media.length > 0) {
        return post.media[0].thumbnailUrl || post.media[0].url;
    }
    // Legacy support
    const legacyMedia = post.mediaUrl || post.full_picture || post.picture;
    return legacyMedia;
};

/**
 * Check if post has video
 */
export const postHasVideo = (post) => {
    if (!post) return false;
    if (post.media && post.media.length > 0) {
        return post.media.some(m => m.type === 'video' || isVideoMedia(m.url));
    }
    return post.media_type === 'VIDEO' || post.status_type === 'added_video' || isVideoMedia(post.mediaUrl);
};
