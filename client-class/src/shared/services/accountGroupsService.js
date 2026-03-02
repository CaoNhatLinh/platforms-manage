/**
 * Account Groups Service
 *
 * Client-side service for Account Group management.
 * Groups organize social accounts by location, brand, or custom criteria.
 */

import { apiClient as api } from '@/modules/social/features/auth/services/authService';

class AccountGroupsService {
    /**
     * Get all groups with optional filters
     * @param {Object} [params] - Query params
     * @param {number} [params.page] - Page number
     * @param {number} [params.limit] - Items per page
     * @param {string} [params.search] - Search by name/description
     * @param {string} [params.accountId] - Filter groups containing this account
     * @returns {Promise<{success: boolean, data: Object[], meta: Object}>}
     */
    async getGroups({ page = 1, limit = 20, search = '', accountId = '' } = {}) {
        const params = { page, limit };
        if (search) params.search = search;
        if (accountId) params.accountId = accountId;

        const response = await api.get('/api/account-groups', { params });
        return {
            success: response.data.success,
            data: response.data.data || [],
            meta: response.data.meta || {},
        };
    }

    /**
     * Get a single group by ID with full account details
     * @param {string} groupId - Group ID
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async getGroup(groupId) {
        const response = await api.get(`/api/account-groups/${groupId}`);
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    /**
     * Create a new account group
     * @param {Object} data - Creation data
     * @param {string} data.name - Group name
     * @param {string} [data.description] - Description
     * @param {string} [data.color] - Color hex
     * @param {string[]} [data.accountIds] - Initial account IDs
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async createGroup({ name, description = '', color = '', accountIds = [] }) {
        const response = await api.post('/api/account-groups', {
            name,
            description,
            color,
            accountIds,
        });
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    /**
     * Update group info (name, description, color)
     * @param {string} groupId - Group ID
     * @param {Object} data - Update data
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async updateGroup(groupId, { name, description, color }) {
        const body = {};
        if (name !== undefined) body.name = name;
        if (description !== undefined) body.description = description;
        if (color !== undefined) body.color = color;

        const response = await api.patch(`/api/account-groups/${groupId}`, body);
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    /**
     * Delete a group (does NOT delete accounts)
     * @param {string} groupId - Group ID
     * @returns {Promise<{success: boolean, message: string}>}
     */
    async deleteGroup(groupId) {
        const response = await api.delete(`/api/account-groups/${groupId}`);
        return {
            success: response.data.success,
            message: response.data.message,
        };
    }

    /**
     * Add a single account to a group
     * @param {string} groupId - Group ID
     * @param {string} accountId - Account ID
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async addAccount(groupId, accountId) {
        const response = await api.post(`/api/account-groups/${groupId}/accounts`, {
            accountId,
        });
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    /**
     * Remove a single account from a group (does NOT delete the account)
     * @param {string} groupId - Group ID
     * @param {string} accountId - Account ID
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async removeAccount(groupId, accountId) {
        const response = await api.delete(
            `/api/account-groups/${groupId}/accounts/${accountId}`
        );
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    /**
     * Batch sync accounts in a group (add missing, remove extra).
     * Uses Promise.allSettled for partial-failure resilience.
     * Backend uses atomic Firestore operations, so parallel calls are safe.
     * @param {string} groupId - Group ID
     * @param {string[]} currentAccountIds - Currently assigned account IDs
     * @param {string[]} newAccountIds - Desired account IDs
     * @returns {Promise<{added: number, removed: number, failed: number}>}
     */
    async syncGroupAccounts(groupId, currentAccountIds = [], newAccountIds = []) {
        const currentSet = new Set(currentAccountIds);
        const newSet = new Set(newAccountIds);

        const toAdd = newAccountIds.filter((id) => !currentSet.has(id));
        const toRemove = currentAccountIds.filter((id) => !newSet.has(id));

        const ops = [
            ...toAdd.map((id) => this.addAccount(groupId, id)),
            ...toRemove.map((id) => this.removeAccount(groupId, id)),
        ];

        if (ops.length === 0) {
            return { added: 0, removed: 0, failed: 0 };
        }

        const results = await Promise.allSettled(ops);
        const failed = results.filter((r) => r.status === 'rejected').length;

        return { added: toAdd.length, removed: toRemove.length, failed };
    }
}

export const accountGroupsService = new AccountGroupsService();
export default accountGroupsService;
