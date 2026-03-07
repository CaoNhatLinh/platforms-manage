import { apiClient } from './authService';
import { API } from '../api';
import { createServiceErrorHandler, normalizeApiData } from './_shared/serviceUtils';

const DEFAULT_PENDING_LIMIT = 50;

const handleError = createServiceErrorHandler('ApprovalService');

const approvalService = {

    submitForApproval: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_SUBMIT, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'submitForApproval');
        }
    },

    reviewPosts: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_REVIEW, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'reviewPosts');
        }
    },

    resubmitRevision: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_RESUBMIT, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'resubmitRevision');
        }
    },

    getPendingPosts: async (options = {}) => {
        try {
            const { approvalFilter, status, limit = DEFAULT_PENDING_LIMIT, offset = 0, groupId, includeCommentPreview = true } = options;
            const params = {
                limit,
                offset,
                includeCommentPreview: String(includeCommentPreview),
                ...(approvalFilter && { approvalFilter }),
                ...(status && { status }),
                ...(groupId && { groupId }),
            };
            const response = await apiClient.get(API.APPROVAL_PENDING, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getPendingPosts');
        }
    },

    getParticipants: async (options = {}) => {
        try {
            const params = {};
            if (options.postId) params.postId = options.postId;
            if (options.limit) params.limit = options.limit;
            const response = await apiClient.get(API.APPROVAL_PARTICIPANTS, { params });
            return normalizeApiData(response);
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
                const response = await apiClient.post(API.APPROVAL_COMMENTS(postId), formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                return normalizeApiData(response);
            }
            const response = await apiClient.post(API.APPROVAL_COMMENTS(postId), data);
            return normalizeApiData(response);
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
            const response = await apiClient.get(API.APPROVAL_COMMENTS(postId), { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getComments');
        }
    },

    editComment: async (commentId, data) => {
        try {
            const response = await apiClient.patch(API.APPROVAL_COMMENT(commentId), data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'editComment');
        }
    },

    deleteComment: async (commentId) => {
        try {
            const response = await apiClient.delete(API.APPROVAL_COMMENT(commentId));
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'deleteComment');
        }
    },

    toggleReaction: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_REACTIONS, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'toggleReaction');
        }
    },

    getReactions: async (commentId) => {
        try {
            const response = await apiClient.get(API.APPROVAL_REACTIONS_ITEM(commentId));
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getReactions');
        }
    },

    getTemplates: async (options = {}) => {
        try {
            const params = {};
            if (options.category) params.category = options.category;
            const response = await apiClient.get(API.APPROVAL_TEMPLATES, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getTemplates');
        }
    },

    createTemplate: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_TEMPLATES, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'createTemplate');
        }
    },

    deleteTemplate: async (templateId) => {
        try {
            const response = await apiClient.delete(API.APPROVAL_TEMPLATE(templateId));
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'deleteTemplate');
        }
    },

    markAsRead: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_READ_RECEIPTS, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'markAsRead');
        }
    },

    getUnreadCounts: async (options = {}) => {
        try {
            const params = {};
            if (options.postIds?.length) params.postIds = options.postIds.join(',');
            const response = await apiClient.get(API.APPROVAL_READ_RECEIPTS_UNREAD, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getUnreadCounts');
        }
    },

    setDeadline: async (postId, data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_DEADLINES(postId), data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'setDeadline');
        }
    },

    getDeadline: async (postId) => {
        try {
            const response = await apiClient.get(API.APPROVAL_DEADLINES(postId));
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getDeadline');
        }
    },

    removeDeadline: async (postId) => {
        try {
            const response = await apiClient.delete(API.APPROVAL_DEADLINES(postId));
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'removeDeadline');
        }
    },

    getVersions: async (postId, options = {}) => {
        try {
            const params = {};
            if (options.limit) params.limit = options.limit;
            const response = await apiClient.get(API.APPROVAL_VERSIONS(postId), { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getVersions');
        }
    },

    getDashboard: async (options = {}) => {
        try {
            const params = {};
            if (options.period) params.period = options.period;
            const response = await apiClient.get(API.APPROVAL_METRICS_DASHBOARD, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getDashboard');
        }
    },

    getTeamPerformance: async (options = {}) => {
        try {
            const params = {};
            if (options.period) params.period = options.period;
            const response = await apiClient.get(API.APPROVAL_METRICS_TEAM, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getTeamPerformance');
        }
    },

    getBottlenecks: async (options = {}) => {
        try {
            const params = {};
            if (options.threshold) params.threshold = options.threshold;
            const response = await apiClient.get(API.APPROVAL_METRICS_BOTTLENECKS, { params });
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'getBottlenecks');
        }
    },

    bulkAction: async (data) => {
        try {
            const response = await apiClient.post(API.APPROVAL_BULK, data);
            return normalizeApiData(response);
        } catch (error) {
            handleError(error, 'bulkAction');
        }
    },
};

export { approvalService };
