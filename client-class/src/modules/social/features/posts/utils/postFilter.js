
/**
 * Post filtering utilities
 */

/**
 * Filter posts based on type and date range
 * @param {Array} posts - List of posts
 * @param {string} filter - Filter type (ALL, PHOTOS, REELS, STORIES, LINKS)
 * @param {Date} startDate - Start date for filtering
 * @param {Date} endDate - End date for filtering
 * @returns {Array} - Filtered posts
 */
export const filterPosts = (posts, filter, startDate, endDate) => {
    // First filter by date range if dates are set
    let filtered = posts;
    if (startDate && endDate) {
        filtered = posts.filter((post) => {
            const postDate = new Date(post.created_time);
            return postDate >= startDate && postDate <= endDate;
        });
    }

    if (filter === 'ALL') return filtered;

    return filtered.filter((post) => {
        const isInstagram = post.platform === "instagram";
        const mediaType = (post.media_type || post.mediaType || "").toUpperCase();
        const productType = (post.media_product_type || "").toUpperCase();

        if (filter === "PHOTOS") {
            if (isInstagram) {
                return (
                    mediaType === "IMAGE" ||
                    mediaType === "CAROUSEL" ||
                    mediaType === "CAROUSEL_ALBUM"
                );
            }
            return (
                mediaType === "IMAGE" ||
                mediaType === "PHOTO" ||
                mediaType === "CAROUSEL"
            );
        }

        if (filter === "REELS") {
            if (isInstagram) {
                return productType === "REELS" || post.isReel === true;
            }
            return mediaType === "VIDEO" || post.isReel === true;
        }

        if (filter === "STORIES") {
            return productType === "STORY" || productType === "STORIES";
        }

        if (filter === "LINKS") {
            if (isInstagram) return false;
            return mediaType === "LINK";
        }

        return true;
    });
};
