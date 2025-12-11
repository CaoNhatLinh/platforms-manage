import { apiClient } from '@/features/auth/services/authService';

export const postsService = {
    createPost: async (postData) => {
        try {
            const response = await apiClient.post('/api/posts', postData);
            return response.data;
        } catch (error) {
            console.error('Error creating post:', error);
            throw error;
        }
    },

    getPosts: async (options = {}) => {
        try {
            const {
                accountId,
                page = 1,
                limit = 20,
                startDate,
                endDate,
                sortBy = 'createdAt',
                sortOrder = 'desc',
                transform = true,
                getAll = false,
                status
            } = options;

            const params = {
                page,
                limit: getAll ? 1000 : limit,
                sortBy,
                sortOrder,
                ...(accountId && { accountId }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate }),
                ...(status && { status })
            };

            const response = await apiClient.get('/api/posts', { params });
            let posts = response.data.data || [];

            if (transform) {
                posts = posts.map(post => ({
                    ...post,
                    scheduledTime: post.scheduledTime ? new Date(post.scheduledTime) : null,
                    createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
                    updatedAt: post.updatedAt ? new Date(post.updatedAt) : new Date(),
                    mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : [])
                }));
            }

            return {
                posts,
                meta: response.data.meta
            };
        } catch (error) {
            console.error('Error fetching posts:', error);
            throw error;
        }
    },

    getPostById: async (postId) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}`);
            return response.data.data;
        } catch (error) {
            console.error('Error fetching post details:', error);
            throw error;
        }
    },

    getPostEngagement: async (postId) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}/engagement`);
            return response.data.data;
        } catch (error) {
            console.error('Error fetching post engagement:', error);
            return { totalReactions: 0, totalComments: 0, totalShares: 0 };
        }
    },

    getPostComments: async (postId, limit = 50) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}/comments`, {
                params: { limit }
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching post comments:', error);
            return [];
        }
    },

    updateScheduledPost: async (postId, updateData) => {
        try {
            const response = await apiClient.put(`/api/posts/scheduled/${postId}`, updateData);
            return response.data.data;
        } catch (error) {
            console.error('Error updating scheduled post:', error);
            throw error;
        }
    },

    deleteScheduledPost: async (postId) => {
        try {
            const response = await apiClient.delete(`/api/posts/scheduled/${postId}`);
            return response.data;
        } catch (error) {
            console.error('Error deleting scheduled post:', error);
            throw error;
        }
    },

    updatePostSchedule: async (postId, scheduledTime) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}/schedule`, { scheduledTime });
            return response.data;
        } catch (error) {
            console.error('Error updating post schedule:', error);
            throw error;
        }
    },

    bulkImportReels: async (payload) => {
        try {
            // payload is already in the format { reels: [...] }, send directly
            const response = await apiClient.post('/api/posts/bulk-reels', payload);
            return response.data;
        } catch (error) {
            console.error('Error bulk importing reels:', error);
            throw error;
        }
    },

    updateFacebookPost: async (postId, updates) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}`, updates);
            return response.data;
        } catch (error) {
            console.error('Error updating Facebook post:', error);
            throw error;
        }
    },

    getDrafts: async (type = null) => {
        try {
            const params = type ? { type } : {};
            const response = await apiClient.get('/api/posts/drafts', { params });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching drafts:', error);
            throw error;
        }
    },

    createDraft: async (draftData) => {
        try {
            const response = await apiClient.post('/api/posts/drafts', draftData);
            return response.data.data;
        } catch (error) {
            console.error('Error creating draft:', error);
            throw error;
        }
    },

    updateDraft: async (draftId, draftData) => {
        try {
            const response = await apiClient.put(`/api/posts/drafts/${draftId}`, draftData);
            return response.data.data;
        } catch (error) {
            console.error('Error updating draft:', error);
            throw error;
        }
    },

    deleteDraft: async (draftId) => {
        try {
            const response = await apiClient.delete(`/api/posts/drafts/${draftId}`);
            return response.data;
        } catch (error) {
            console.error('Error deleting draft:', error);
            throw error;
        }
    }
};