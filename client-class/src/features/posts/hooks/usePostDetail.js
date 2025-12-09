/**
 * Custom hook để quản lý state cho Post Detail Modal
 */

import { useState, useEffect, useCallback } from 'react';
import postDetailService from '../services/postDetailService';

/**
 * Hook chính để fetch và quản lý post detail data
 * @param {string} postId - ID của post
 * @param {object} options - Các tùy chọn
 * @returns {object} { data, loading, error, refetch }
 */
export const usePostDetail = (postId, options = {}) => {
    const {
        enabled = true, // Cho phép conditional fetching
        includeInsights = true,
        useCache = true
    } = options;

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchDetail = useCallback(async () => {
        if (!postId || !enabled) return;

        setLoading(true);
        setError(null);

        try {
            const result = await postDetailService.getPostDetail(postId, {
                useCache,
                includeInsights
            });
            setData(result);
        } catch (err) {
            setError(err.message || 'Failed to load post details');
            setData(null);
        } finally {
            setLoading(false);
        }
    }, [postId, enabled, useCache, includeInsights]);

    // Fetch khi postId thay đổi
    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    // Function để refetch (bypass cache)
    const refetch = useCallback(() => {
        postDetailService.clearPostDetailCache(postId);
        fetchDetail();
    }, [postId, fetchDetail]);

    return {
        data,
        loading,
        error,
        refetch,
        // Helper getters
        isScheduled: data?.type === 'scheduled',
        isReel: data?.type === 'reel' || data?.mediaType === 'REELS',
        isStory: data?.type === 'story' || data?.mediaType === 'STORY',
        platform: data?.platform,
        hasInsights: !!data?.insights
    };
};

/**
 * Hook cho post engagement (lazy loading)
 */
export const usePostEngagement = (postId, options = {}) => {
    const { enabled = true } = options;

    const [engagement, setEngagement] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!postId || !enabled) return;

        const fetch = async () => {
            setLoading(true);
            try {
                const result = await postDetailService.getPostEngagement(postId);
                setEngagement(result);
            } catch (err) {
                console.error('Failed to fetch engagement:', err);
            } finally {
                setLoading(false);
            }
        };

        fetch();
    }, [postId, enabled]);

    return { engagement, loading };
};

/**
 * Hook cho post comments (lazy loading với pagination)
 */
export const usePostComments = (postId, options = {}) => {
    const { enabled = false, initialLimit = 20 } = options;

    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    const fetchComments = useCallback(async (limit = initialLimit) => {
        if (!postId) return;

        setLoading(true);
        try {
            const result = await postDetailService.getPostComments(postId, limit);
            setComments(result);
            setHasMore(result.length === limit);
        } catch (err) {
            console.error('Failed to fetch comments:', err);
        } finally {
            setLoading(false);
        }
    }, [postId, initialLimit]);

    useEffect(() => {
        if (enabled && postId) {
            fetchComments();
        }
    }, [enabled, postId, fetchComments]);

    const loadMore = useCallback(() => {
        fetchComments(comments.length + initialLimit);
    }, [comments.length, initialLimit, fetchComments]);

    return {
        comments,
        loading,
        hasMore,
        loadMore,
        refetch: () => fetchComments(initialLimit)
    };
};

/**
 * Hook để quản lý modal state
 */
export const usePostDetailModal = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedPostId, setSelectedPostId] = useState(null);

    const openModal = useCallback((postId) => {
        setSelectedPostId(postId);
        setIsOpen(true);
    }, []);

    const closeModal = useCallback(() => {
        setIsOpen(false);
        // Delay clear postId để animation đóng modal mượt hơn
        setTimeout(() => setSelectedPostId(null), 300);
    }, []);

    return {
        isOpen,
        selectedPostId,
        openModal,
        closeModal
    };
};

export default usePostDetail;
