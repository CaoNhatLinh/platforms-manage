import { apiClient } from './authService';
import {
    handleServiceError, extractResponse,
    DEFAULT_COMMENTS_LIMIT, ENDPOINTS,
    POST_STATUS_DRAFT, POST_STATUS_PAUSED, POST_STATUS_SCHEDULED
} from './postServiceHelpers';

export const postLifecycleService = {
    getPostFirstComment: async (postId) => {
        try {
            const response = await apiClient.get(`${ENDPOINTS.POSTS}/${postId}/first-comment`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'getPostFirstComment');
        }
    },

    getPostEngagement: async (postId) => {
        try {
            const response = await apiClient.get(`${ENDPOINTS.POSTS}/${postId}/engagement`);
            return extractResponse(response);
        } catch (_error) {
            return {
                success: false,
                data: { totalReactions: 0, totalComments: 0, totalShares: 0 },
                message: 'Failed to load engagement'
            };
        }
    },

    getPostComments: async (postId, limit = DEFAULT_COMMENTS_LIMIT) => {
        try {
            const response = await apiClient.get(`${ENDPOINTS.POSTS}/${postId}/comments`, {
                params: { limit }
            });
            return extractResponse(response);
        } catch (_error) {
            return { success: false, data: [], message: 'Failed to load comments' };
        }
    },

    publishNow: async (postId) => {
        try {
            const response = await apiClient.post(`${ENDPOINTS.POSTS}/${postId}/publish-now`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'publishNow');
        }
    },

    moveToDraft: async (postId) => {
        try {
            const response = await apiClient.patch(`${ENDPOINTS.POSTS}/${postId}`, {
                status: POST_STATUS_DRAFT,
                scheduledTime: null
            });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'moveToDraft');
        }
    },

    pausePost: async (postId) => {
        try {
            const response = await apiClient.patch(`${ENDPOINTS.POSTS}/${postId}`, { status: POST_STATUS_PAUSED });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'pausePost');
        }
    },

    resumePost: async (postId) => {
        try {
            const response = await apiClient.patch(`${ENDPOINTS.POSTS}/${postId}`, { status: POST_STATUS_SCHEDULED });
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'resumePost');
        }
    },

    async syncStories() {
        try {
            const response = await apiClient.post(ENDPOINTS.POSTS_SYNC_STORIES);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'syncStories');
        }
    }
};
