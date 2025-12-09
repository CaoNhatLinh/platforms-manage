export const getDisplayMediaUrl = (post) => {
    if (!post) return null;
    return (
        post.thumbnailUrl ||
        (Array.isArray(post.mediaUrls) ? post.mediaUrls.find(url => url) : null) ||
        post.mediaUrl ||
        post.platformSpecific?.full_picture ||
        null
    );
};
export const isVideoMedia = (media) => {
    if (!media) return false;
    if (typeof media === 'string') {
        return /\.(mp4|mov|avi|wmv|webm)(\?|$)/i.test(media);
    }
    if (media.type?.startsWith('video')) return true;
    if (media.resource_type === 'video') return true;
    if (media.mediaType === 'video') return true;
    const url = media.url || media.secure_url || '';
    return /\.(mp4|mov|avi|wmv|webm)(\?|$)/i.test(url);
};
export const isGifMedia = (media) => {
    if (!media) return false;
    if (typeof media === 'string') {
        return /\.gif(\?|$)/i.test(media);
    }
    if (media.format === 'gif') return true;
    const url = media.url || media.secure_url || '';
    return /\.gif(\?|$)/i.test(url);
};
export const postHasVideo = (post) => {
    if (!post) return false;
    if (post.mediaType === 'video') return true;
    if (post.isReel === true) return true;
    if (post.platformSpecific?.media_type === 'VIDEO') return true;
    const mediaUrl = getDisplayMediaUrl(post);
    if (mediaUrl && isVideoMedia(mediaUrl)) return true;
    if (Array.isArray(post.media)) {
        return post.media.some(m => isVideoMedia(m));
    }
    return false;
};
export const getMediaTypeLabel = (post) => {
    if (!post) return 'Post';
    if (post.isReel) return 'Reel';
    if (postHasVideo(post)) return 'Video';
    const mediaUrl = getDisplayMediaUrl(post);
    if (mediaUrl) {
        if (isGifMedia(mediaUrl)) return 'GIF';
        return 'Photo';
    }
    return 'Text';
};
export const getMediaCount = (post) => {
    if (!post) return 0;
    if (Array.isArray(post.mediaUrls)) return post.mediaUrls.filter(Boolean).length;
    if (Array.isArray(post.media)) return post.media.length;
    if (post.mediaUrl) return 1;
    return 0;
};


export const getCloudinaryVideoThumbnail = (videoUrl, width = 120, height = 120) => {
    if (!videoUrl) return null;

    
    if (/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(videoUrl)) return videoUrl;

    
    if (videoUrl.includes('cloudinary.com') && videoUrl.includes('/video/')) {
        return videoUrl
            .replace('/video/upload/', `/video/upload/so_auto,w_${width},h_${height},c_fill/`)
            .replace(/\.(mp4|mov|webm|avi|mkv)(\?.*)?$/i, '.jpg');
    }

    return null; 
};