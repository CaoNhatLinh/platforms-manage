import { apiClient } from './authService';
import {
    handleServiceError, extractResponse, transformPost, getMultipartConfig,
    DEFAULT_PAGE, DEFAULT_SCHEDULED_LIMIT, DEFAULT_SCHEDULED_STATUSES,
    SORT_FIELD_SCHEDULED, SORT_ASC, ENDPOINTS
} from './postServiceHelpers';

export const scheduledPostService = {
    getScheduledPosts: async (options = {}) => {
        try {
            const {
                page = DEFAULT_PAGE,
                limit = DEFAULT_SCHEDULED_LIMIT,
                status = DEFAULT_SCHEDULED_STATUSES
            } = options;

            const params = {
                page,
                limit,
                status,
                sortBy: SORT_FIELD_SCHEDULED,
                sortOrder: SORT_ASC
            };

            const response = await apiClient.get(ENDPOINTS.POSTS, { params });
            const posts = (response.data.data || []).map(transformPost);

            return {
                success: response.data.success,
                data: { posts, meta: response.data.meta || {} },
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getScheduledPosts');
        }
    },

    updateScheduledPost: async (postId, updateData) => {
        try {
            const response = await apiClient.put(`${ENDPOINTS.POSTS}/scheduled/${postId}`, updateData);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'updateScheduledPost');
        }
    },

    updateScheduledPostFull: async (postId, formData) => {
        try {
            const response = await apiClient.put(
                `${ENDPOINTS.POSTS}/scheduled/${postId}`,
                formData,
                getMultipartConfig()
            );
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'updateScheduledPostFull');
        }
    },

    deleteScheduledPost: async (postId) => {
        try {
            const response = await apiClient.delete(`${ENDPOINTS.POSTS}/scheduled/${postId}`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'deleteScheduledPost');
        }
    },

    updatePostSchedule: async (postId, scheduledTime) => {
        try {
            const response = await apiClient.patch(`${ENDPOINTS.POSTS}/${postId}/schedule`, { scheduledTime });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'updatePostSchedule');
        }
    },

    /** @deprecated Use updatePostSchedule directly */
    updateSchedule: async (postId, scheduledTime) => {
        return scheduledPostService.updatePostSchedule(postId, scheduledTime);
    }
};
