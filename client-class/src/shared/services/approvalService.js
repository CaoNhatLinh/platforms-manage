import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

const handleError = (error, context) => {
    logError(`ApprovalService.${context}`, error);
    throw error;
};

export const approvalService = {

    submitForApproval: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/submit', data);
            return response.data;
        } catch (error) {
            handleError(error, 'submitForApproval');
        }
    },

    reviewPosts: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/review', data);
            return response.data;
        } catch (error) {
            handleError(error, 'reviewPosts');
        }
    },

    resubmitRevision: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/resubmit', data);
            return response.data;
        } catch (error) {
            handleError(error, 'resubmitRevision');
        }
    },

    getPendingPosts: async (options = {}) => {
        try {
            const { approvalFilter, status, limit = 50, offset = 0, groupId, includeCommentPreview = true } = options;
            const params = {
                limit,
                offset,
                includeCommentPreview: String(includeCommentPreview),
                ...(approvalFilter && { approvalFilter }),
                ...(status && { status }),
                ...(groupId && { groupId }),
            };
            const response = await apiClient.get('/api/approval/pending', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getPendingPosts');
        }
    },

    getParticipants: async (options = {}) => {
        try {
            const params = {};
            if (options.postId) params.postId = options.postId;
            if (options.limit) params.limit = options.limit;
            const response = await apiClient.get('/api/approval/participants', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getParticipants');
        }
    },

    addComment: async (postId, data, file = null) => {
        try {
            if (file) {
                const formData = new FormData();
                if (data.text) formData.append('text', data.text);
                if (data.mentions?.length) formData.append('mentions', JSON.stringify(data.mentions));
                formData.append('file', file);
                const response = await apiClient.post(`/api/approval/${postId}/comments`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                return response.data;
            }
            const response = await apiClient.post(`/api/approval/${postId}/comments`, data);
            return response.data;
        } catch (error) {
            handleError(error, 'addComment');
        }
    },

    getComments: async (postId, options = {}) => {
        try {
            const params = {};
            if (options.limit) params.limit = options.limit;
            if (options.after) params.after = options.after;
            if (options.before) params.before = options.before;
            const response = await apiClient.get(`/api/approval/${postId}/comments`, { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getComments');
        }
    },

    editComment: async (commentId, data) => {
        try {
            const response = await apiClient.patch(`/api/approval/comments/${commentId}`, data);
            return response.data;
        } catch (error) {
            handleError(error, 'editComment');
        }
    },

    deleteComment: async (commentId) => {
        try {
            const response = await apiClient.delete(`/api/approval/comments/${commentId}`);
            return response.data;
        } catch (error) {
            handleError(error, 'deleteComment');
        }
    },

    toggleReaction: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/reactions', data);
            return response.data;
        } catch (error) {
            handleError(error, 'toggleReaction');
        }
    },

    getReactions: async (commentId) => {
        try {
            const response = await apiClient.get(`/api/approval/reactions/${commentId}`);
            return response.data;
        } catch (error) {
            handleError(error, 'getReactions');
        }
    },

    getTemplates: async (options = {}) => {
        try {
            const params = {};
            if (options.category) params.category = options.category;
            const response = await apiClient.get('/api/approval/templates', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getTemplates');
        }
    },

    createTemplate: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/templates', data);
            return response.data;
        } catch (error) {
            handleError(error, 'createTemplate');
        }
    },

    deleteTemplate: async (templateId) => {
        try {
            const response = await apiClient.delete(`/api/approval/templates/${templateId}`);
            return response.data;
        } catch (error) {
            handleError(error, 'deleteTemplate');
        }
    },

    markAsRead: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/read-receipts', data);
            return response.data;
        } catch (error) {
            handleError(error, 'markAsRead');
        }
    },

    getUnreadCounts: async (options = {}) => {
        try {
            const params = {};
            if (options.postIds?.length) params.postIds = options.postIds.join(',');
            const response = await apiClient.get('/api/approval/read-receipts/unread', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getUnreadCounts');
        }
    },

    setDeadline: async (postId, data) => {
        try {
            const response = await apiClient.post(`/api/approval/deadlines/${postId}`, data);
            return response.data;
        } catch (error) {
            handleError(error, 'setDeadline');
        }
    },

    getDeadline: async (postId) => {
        try {
            const response = await apiClient.get(`/api/approval/deadlines/${postId}`);
            return response.data;
        } catch (error) {
            handleError(error, 'getDeadline');
        }
    },

    removeDeadline: async (postId) => {
        try {
            const response = await apiClient.delete(`/api/approval/deadlines/${postId}`);
            return response.data;
        } catch (error) {
            handleError(error, 'removeDeadline');
        }
    },

    getVersions: async (postId, options = {}) => {
        try {
            const params = {};
            if (options.limit) params.limit = options.limit;
            const response = await apiClient.get(`/api/approval/versions/${postId}`, { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getVersions');
        }
    },

    getDashboard: async (options = {}) => {
        try {
            const params = {};
            if (options.period) params.period = options.period;
            const response = await apiClient.get('/api/approval/metrics/dashboard', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getDashboard');
        }
    },

    getTeamPerformance: async (options = {}) => {
        try {
            const params = {};
            if (options.period) params.period = options.period;
            const response = await apiClient.get('/api/approval/metrics/team', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getTeamPerformance');
        }
    },

    getBottlenecks: async (options = {}) => {
        try {
            const params = {};
            if (options.threshold) params.threshold = options.threshold;
            const response = await apiClient.get('/api/approval/metrics/bottlenecks', { params });
            return response.data;
        } catch (error) {
            handleError(error, 'getBottlenecks');
        }
    },

    bulkAction: async (data) => {
        try {
            const response = await apiClient.post('/api/approval/bulk', data);
            return response.data;
        } catch (error) {
            handleError(error, 'bulkAction');
        }
    },
};
