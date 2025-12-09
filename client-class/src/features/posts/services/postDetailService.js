/**
 * Service xử lý API calls cho Post Detail Modal
 * Bao gồm caching để tối ưu performance
 */

import api from '../../../services/api';

// Simple LRU Cache cho insights (5 phút TTL)
const CACHE_TTL = 5 * 60 * 1000; // 5 phút
const insightsCache = new Map();

/**
 * Lấy từ cache nếu còn hạn
 */
const getFromCache = (key) => {
    const cached = insightsCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.data;
    }
    // Xóa cache hết hạn
    if (cached) {
        insightsCache.delete(key);
    }
    return null;
};

/**
 * Lưu vào cache
 */
const setCache = (key, data) => {
    // Giới hạn cache size (LRU behavior đơn giản)
    if (insightsCache.size > 50) {
        const firstKey = insightsCache.keys().next().value;
        insightsCache.delete(firstKey);
    }
    insightsCache.set(key, { data, timestamp: Date.now() });
};

/**
 * Clear cache (gọi khi cần refresh)
 */
export const clearPostDetailCache = (postId = null) => {
    if (postId) {
        insightsCache.delete(postId);
    } else {
        insightsCache.clear();
    }
};

/**
 * Lấy chi tiết post với insights
 * @param {string} postId - ID của post (fb_xxx, ig_xxx, story_xxx, schedule_xxx)
 * @param {object} options - Các tùy chọn
 * @param {boolean} options.useCache - Sử dụng cache (default: true)
 * @param {boolean} options.includeInsights - Lấy insights (default: true)
 * @returns {Promise<object>} Post detail data
 */
export const getPostDetail = async (postId, options = {}) => {
    const { useCache = true, includeInsights = true } = options;

    // Kiểm tra cache
    if (useCache) {
        const cached = getFromCache(postId);
        if (cached) {
            console.log('[PostDetail] Returning cached data for:', postId);
            return cached;
        }
    }

    try {
        const response = await api.get(`/posts/${postId}/detail`, {
            params: { includeInsights }
        });

        if (response.data.success) {
            // Lưu cache
            setCache(postId, response.data.data);
            return response.data.data;
        }

        throw new Error(response.data.error || 'Failed to fetch post detail');
    } catch (error) {
        console.error('[PostDetail] Error fetching:', error.message);
        throw error;
    }
};

/**
 * Lấy engagement data riêng (cho lazy loading)
 */
export const getPostEngagement = async (postId) => {
    try {
        const response = await api.get(`/posts/${postId}/engagement`);
        return response.data.success ? response.data.data : null;
    } catch (error) {
        console.error('[PostDetail] Error fetching engagement:', error.message);
        return null;
    }
};

/**
 * Lấy comments của post
 * @param {string} postId 
 * @param {number} limit 
 */
export const getPostComments = async (postId, limit = 20) => {
    try {
        const response = await api.get(`/posts/${postId}/comments`, {
            params: { limit }
        });
        return response.data.success ? response.data.data : [];
    } catch (error) {
        console.error('[PostDetail] Error fetching comments:', error.message);
        return [];
    }
};

/**
 * Xác định loại post từ ID
 * @param {string} postId 
 * @returns {object} { platform, type }
 */
export const parsePostId = (postId) => {
    if (!postId) return { platform: null, type: null };

    if (postId.startsWith('fb_')) {
        return { platform: 'facebook', type: 'post' };
    }
    if (postId.startsWith('ig_')) {
        return { platform: 'instagram', type: 'post' };
    }
    if (postId.startsWith('story_fb_')) {
        return { platform: 'facebook', type: 'story' };
    }
    if (postId.startsWith('story_ig_')) {
        return { platform: 'instagram', type: 'story' };
    }
    if (postId.startsWith('schedule_')) {
        // Scheduled posts có format: schedule_{platform}_{id}
        const parts = postId.split('_');
        const platform = parts[1] === 'fb' ? 'facebook' : 'instagram';
        return { platform, type: 'scheduled' };
    }

    return { platform: null, type: null };
};

/**
 * Format số lớn (1000 -> 1K, 1000000 -> 1M)
 */
export const formatNumber = (num) => {
    if (num === null || num === undefined) return '-';
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
};

/**
 * Format thời gian xem (ms -> "Xm Ys" hoặc "Xs")
 */
export const formatWatchTime = (ms) => {
    if (!ms) return '-';
    const seconds = Math.floor(ms / 1000);
    if (seconds >= 60) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
};

/**
 * Tính engagement rate
 */
export const calculateEngagementRate = (engagement, reach) => {
    if (!engagement || !reach || reach === 0) return null;
    const total = (engagement.likes || 0) +
        (engagement.comments || 0) +
        (engagement.shares || 0) +
        (engagement.saves || 0);
    return ((total / reach) * 100).toFixed(2);
};

export default {
    getPostDetail,
    getPostEngagement,
    getPostComments,
    parsePostId,
    formatNumber,
    formatWatchTime,
    calculateEngagementRate,
    clearPostDetailCache
};
