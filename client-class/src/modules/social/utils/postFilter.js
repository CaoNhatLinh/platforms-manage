const FILTER_ALL = 'ALL';
const FILTER_PHOTOS = 'PHOTOS';
const FILTER_REELS = 'REELS';
const FILTER_STORIES = 'STORIES';
const FILTER_LINKS = 'LINKS';

const filterPosts = (posts, filter, startDate, endDate) => {
    let filtered = posts;
    if (startDate && endDate) {
        filtered = posts.filter((post) => {
            const postDate = new Date(post.created_time);
            return postDate >= startDate && postDate <= endDate;
        });
    }

    if (filter === FILTER_ALL) return filtered;

    return filtered.filter((post) => {
        const isInstagram = post.platform === 'instagram';
        const mediaType = (post.media_type || post.mediaType || '').toUpperCase();
        const productType = (post.media_product_type || '').toUpperCase();

        if (filter === FILTER_PHOTOS) {
            if (isInstagram) {
                return mediaType === 'IMAGE' || mediaType === 'CAROUSEL' || mediaType === 'CAROUSEL_ALBUM';
            }
            return mediaType === 'IMAGE' || mediaType === 'PHOTO' || mediaType === 'CAROUSEL';
        }

        if (filter === FILTER_REELS) {
            if (isInstagram) {
                return productType === 'REELS' || post.isReel === true;
            }
            return mediaType === 'VIDEO' || post.isReel === true;
        }

        if (filter === FILTER_STORIES) {
            return productType === 'STORY' || productType === 'STORIES';
        }

        if (filter === FILTER_LINKS) {
            if (isInstagram) return false;
            return mediaType === 'LINK';
        }

        return true;
    });
};

export { filterPosts };
