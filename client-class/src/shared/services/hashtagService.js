/**
 * Hashtag Service - API Client
 *
 * CRUD operations for Hashtag Groups
 */

import { apiClient } from '@/modules/social/features/auth/services/authService';

class HashtagService {
    /**
     * Lấy danh sách Hashtag Groups của user
     * @param {string} platform - Optional: Filter by platform (facebook, instagram, tiktok)
     * @param {number} page - Optional: Page number for pagination
     * @param {number} pageSize - Optional: Items per page for pagination
     * @returns {Promise<{ groups: Array, meta?: Object }>}
     */
    async getGroups(platform, page, pageSize) {
        const params = {};
        if (platform) params.platform = platform;
        if (page) params.page = page;
        if (pageSize) params.pageSize = pageSize;

        const response = await apiClient.get('/api/hashtags', { params });
        return {
            success: response.data.success,
            data: response.data.data.groups || response.data.data,
            meta: response.data.meta,
            message: response.data.message
        };
    }

    /**
     * Tạo Hashtag Group mới
     * @param {{ name: string, tags: string[], platform?: string }} data
     * @returns {Promise<{ group: object }>}
     */
    async createGroup(data) {
        const response = await apiClient.post('/api/hashtags', data);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Cập nhật Hashtag Group
     * @param {string} id - Group ID
     * @param {{ name?: string, tags?: string[], platform?: string }} data
     * @returns {Promise<void>}
     */
    async updateGroup(id, data) {
        const response = await apiClient.put(`/api/hashtags/${id}`, data);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Xóa Hashtag Group
     * @param {string} id - Group ID
     * @returns {Promise<void>}
     */
    async deleteGroup(id) {
        const response = await apiClient.delete(`/api/hashtags/${id}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }
}

const hashtagService = new HashtagService();
export default hashtagService;
