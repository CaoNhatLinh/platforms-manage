import { apiClient } from './authService';
import { logError } from '../utils/logger';
import {
    handleServiceError, extractResponse, getMultipartConfig, ENDPOINTS
} from './postServiceHelpers';

export const bulkTaskService = {
    getTaskHistory: async () => {
        try {
            const response = await apiClient.get(ENDPOINTS.BULK_HISTORY);
            return extractResponse(response);
        } catch (error) {
            logError('PostsService.getTaskHistory', error);
            return { success: false, data: [], message: error.message };
        }
    },

    createPost: async (postData) => {
        try {
            const config = (postData instanceof FormData) ? getMultipartConfig() : {};
            const response = await apiClient.post(ENDPOINTS.BULK_CREATE, postData, config);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'createPost');
        }
    },

    bulkUpdateApproval: async (postIds, approvalStatus) => {
        try {
            const response = await apiClient.post(ENDPOINTS.POSTS_BULK_APPROVAL, {
                postIds,
                approvalStatus
            });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'bulkUpdateApproval');
        }
    },

    bulkRetry: async (postIds) => {
        try {
            const response = await apiClient.post(ENDPOINTS.POSTS_BULK_RETRY, { postIds });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'bulkRetry');
        }
    },

    bulkImportReels: async (payload) => {
        try {
            const config = (payload instanceof FormData) ? getMultipartConfig() : {};
            const response = await apiClient.post(ENDPOINTS.BULK_CREATE, payload, config);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'bulkImportReels');
        }
    },

    retryPost: async (retryData) => {
        try {
            const response = await apiClient.post(ENDPOINTS.BULK_RETRY, retryData);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'retryPost');
        }
    },

    getTaskStatus: async (taskId) => {
        try {
            const response = await apiClient.get(`${ENDPOINTS.BULK_TASK}/${taskId}`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'getTaskStatus');
        }
    },

    deleteTask: async (taskId) => {
        try {
            await apiClient.delete(`${ENDPOINTS.BULK_TASK}/${taskId}`);
            return true;
        } catch (error) {
            logError('Failed to delete task', error);
            return false;
        }
    },

    clearHistory: async () => {
        try {
            await apiClient.delete(ENDPOINTS.BULK_HISTORY_CLEAR);
            return true;
        } catch (error) {
            logError('Failed to clear history', error);
            return false;
        }
    },

    bulkReschedule: async (postIds, scheduledTime) => {
        try {
            const response = await apiClient.post(ENDPOINTS.POSTS_BULK_RESCHEDULE, {
                postIds,
                scheduledTime: scheduledTime instanceof Date ? scheduledTime.toISOString() : scheduledTime
            });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'bulkReschedule');
        }
    }
};
