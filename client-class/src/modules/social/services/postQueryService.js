import { apiClient } from './authService';
import {
    handleServiceError, extractResponse, transformPost,
    DEFAULT_PAGE, DEFAULT_LIMIT, DEFAULT_BULK_LIMIT, DEFAULT_ALL_LIMIT,
    SORT_FIELD_CREATED, SORT_DESC, APPROVAL_STATUS_DRAFT, ENDPOINTS
} from './postServiceHelpers';

export const postQueryService = {
    getPosts: async (options = {}) => {
        try {
            const {
                accountId,
                accountIds,
                page = DEFAULT_PAGE,
                limit = DEFAULT_LIMIT,
                startDate,
                endDate,
                sortBy = SORT_FIELD_CREATED,
                sortOrder = SORT_DESC,
                transform = true,
                getAll = false,
                status,
                cursor,
                includeStats = true,
                platform,
                search,
                approvalStatus
            } = options;

            const params = {
                page,
                limit: getAll ? DEFAULT_BULK_LIMIT : limit,
                sortBy,
                sortOrder,
                ...(accountId && { accountId }),
                ...(accountIds && { accountIds }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate }),
                ...(status && { status }),
                ...(cursor && { cursor }),
                includeStats: String(includeStats),
                ...(platform && { platform }),
                ...(search && { search }),
                ...(approvalStatus && { approvalStatus })
            };

            const response = await apiClient.get(ENDPOINTS.POSTS, { params });
            let posts = response.data.data || [];

            if (transform) {
                posts = posts.map(transformPost);
            }

            return {
                success: response.data.success,
                data: posts,
                meta: response.data.meta || {},
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getPosts');
        }
    },

    getPostById: async (postId) => {
        try {
            const response = await apiClient.get(`${ENDPOINTS.POSTS}/${postId}`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'getPostById');
        }
    },

    getAllPosts: async (options = {}) => {
        try {
            const {
                page = DEFAULT_PAGE,
                limit = DEFAULT_ALL_LIMIT,
            } = options;

            const params = {
                page,
                limit,
                sortBy: SORT_FIELD_CREATED,
                sortOrder: SORT_DESC
            };

            const response = await apiClient.get(ENDPOINTS.POSTS, { params });
            const posts = (response.data.data || []).map(post => ({
                ...transformPost(post),
                approvalStatus: post.approvalStatus || APPROVAL_STATUS_DRAFT
            }));

            return {
                success: response.data.success,
                data: { posts, meta: response.data.meta || {} },
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getAllPosts');
        }
    },

    updatePublishedPost: async (postId, updates) => {
        try {
            const response = await apiClient.patch(`${ENDPOINTS.POSTS}/${postId}`, updates);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'updatePublishedPost');
        }
    },

    /** @deprecated Use updatePublishedPost directly */
    updateFacebookPost: async (postId, updates) => {
        return postQueryService.updatePublishedPost(postId, updates);
    },

    deletePublishedPost: async (postId) => {
        try {
            const response = await apiClient.delete(`${ENDPOINTS.POSTS}/${postId}`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'deletePublishedPost');
        }
    },

    duplicatePost: async (postId) => {
        try {
            const response = await apiClient.post(`${ENDPOINTS.POSTS}/${postId}/duplicate`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'duplicatePost');
        }
    },

    async deletePost(postId) {
        try {
            const response = await apiClient.delete(`${ENDPOINTS.POSTS}/${postId}`);
            return {
                success: response.data.success,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'deletePost');
        }
    }
};
