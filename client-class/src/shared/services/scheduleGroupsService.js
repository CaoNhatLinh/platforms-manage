/**
 * Schedule Groups Service
 * 
 * Client-side service for Schedule Group management
 * Handles API calls to /api/schedule-groups endpoints
 */

import { apiClient as api } from '@/modules/social/features/auth/services/authService';

class ScheduleGroupsService {
    /**
     * Create a new schedule group
     * @param {Object} data - Group creation data
     * @param {string} data.platform - Platform (facebook, instagram, tiktok)
     * @param {string} data.content - Post content
     * @param {string} [data.title] - Optional title
     * @param {string[]} [data.mediaUrls] - Media URLs
     * @param {Date[]} data.scheduleTimes - Array of schedule times
     * @param {string} data.timezone - User's timezone
     * @param {string[]} data.accountIds - Target account IDs
     * @param {string} [data.firstComment] - First comment
     * @returns {Promise<{group: Object, postsCreated: number}>}
     */
    async createGroup(data) {
        const response = await api.post('/api/schedule-groups', {
            ...data,
            scheduleTimes: data.scheduleTimes.map(t =>
                t instanceof Date ? t.toISOString() : t
            )
        });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Get all groups for current user
     * @param {Object} [params] - Query params
     * @param {string} [params.platform] - Filter by platform
     * @param {string} [params.status] - Filter by status (active, paused, completed)
     * @returns {Promise<{groups: Object[], total: number}>}
     */
    async getGroups(params = {}) {
        const response = await api.get('/api/schedule-groups', { params });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Get a single group with its posts
     * @param {string} groupId - Group ID
     * @returns {Promise<{group: Object, posts: Object[]}>}
     */
    async getGroup(groupId) {
        const response = await api.get(`/api/schedule-groups/${groupId}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Update a schedule group
     * @param {string} groupId - Group ID
     * @param {Object} data - Update data
     * @param {number} data.expectedVersion - Current version for conflict detection
     * @param {string} [data.content] - New content
     * @param {string} [data.title] - New title
     * @param {string[]} [data.mediaUrls] - New media URLs
     * @param {Date[]} [data.scheduleTimes] - New schedule times
     * @param {boolean} [data.updateAllPosts] - Override customized posts
     * @param {boolean} [data.updateDetachedSchedules] - Update detached posts
     * @returns {Promise<{group: Object, postsUpdated: number} | {isConflict: true, currentVersion: number, currentGroup: Object}>}
     */
    async updateGroup(groupId, data) {
        const response = await api.patch(`/api/schedule-groups/${groupId}`, {
            ...data,
            scheduleTimes: data.scheduleTimes?.map(t =>
                t instanceof Date ? t.toISOString() : t
            )
        });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Delete a schedule group (soft delete)
     * @param {string} groupId - Group ID
     * @returns {Promise<void>}
     */
    async deleteGroup(groupId) {
        const response = await api.delete(`/api/schedule-groups/${groupId}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Pause a schedule group
     * @param {string} groupId - Group ID
     * @returns {Promise<{group: Object, postsPaused: number}>}
     */
    async pauseGroup(groupId) {
        const response = await api.post(`/api/schedule-groups/${groupId}/pause`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Resume a paused schedule group
     * @param {string} groupId - Group ID
     * @returns {Promise<{group: Object, postsResumed: number}>}
     */
    async resumeGroup(groupId) {
        const response = await api.post(`/api/schedule-groups/${groupId}/resume`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Add an account to a group
     * @param {string} groupId - Group ID
     * @param {string} accountId - Account ID to add
     * @returns {Promise<{postsCreated: number, futureTimesCount: number}>}
     */
    async addAccount(groupId, accountId) {
        const response = await api.post(`/api/schedule-groups/${groupId}/accounts`, { accountId });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Remove an account from a group
     * @param {string} groupId - Group ID
     * @param {string} accountId - Account ID to remove
     * @returns {Promise<{postsDeleted: number}>}
     */
    async removeAccount(groupId, accountId) {
        const response = await api.delete(`/api/schedule-groups/${groupId}/accounts/${accountId}`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Resolve a version conflict
     * @param {string} groupId - Group ID
     * @param {Object} data - Conflict resolution data
     * @param {'reapply' | 'discard'} data.strategy - Resolution strategy
     * @param {Object} [data.pendingChanges] - Changes to reapply if strategy is 'reapply'
     * @returns {Promise<{group: Object}>}
     */
    async resolveConflict(groupId, data) {
        const response = await api.post(`/api/schedule-groups/${groupId}/resolve-conflict`, data);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Get posts in a group
     * @deprecated Use getGroup() instead - it returns both group and posts
     * @param {string} groupId - Group ID
     * @param {Object} [params] - Query params
     * @param {string} [params.status] - Filter by post status
     * @returns {Promise<{posts: Object[]}>}
     */
    async getGroupPosts(groupId, params = {}) {
        // Backend doesn't have this endpoint - use getGroup() instead
        const groupData = await this.getGroup(groupId);
        let posts = groupData.posts || [];

        // Filter by status if provided (Client-side Polyfill)
        if (params.status) {
            posts = posts.filter(p => p.status === params.status);
        }

        return { posts };
    }
}

export const scheduleGroupsService = new ScheduleGroupsService();
export default scheduleGroupsService;
