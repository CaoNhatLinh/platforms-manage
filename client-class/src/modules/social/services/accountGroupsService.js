import { apiClient as api } from './authService';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_LIMIT = 20;

import { API } from '../api';

class AccountGroupsService {
    async getGroups({ page = DEFAULT_PAGE, limit = DEFAULT_PAGE_LIMIT, search = '', accountId = '' } = {}) {
        const params = { page, limit };
        if (search) params.search = search;
        if (accountId) params.accountId = accountId;

        const response = await api.get(API.ACCOUNT_GROUPS, { params });
        return {
            success: response.data.success,
            data: response.data.data || [],
            meta: response.data.meta || {},
        };
    }

    async getGroup(groupId) {
        const response = await api.get(API.ACCOUNT_GROUP(groupId));
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    async createGroup({ name, description = '', color = '', accountIds = [] }) {
        const response = await api.post(API.ACCOUNT_GROUPS, {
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

    async updateGroup(groupId, { name, description, color }) {
        const body = {};
        if (name !== undefined) body.name = name;
        if (description !== undefined) body.description = description;
        if (color !== undefined) body.color = color;

        const response = await api.patch(API.ACCOUNT_GROUP(groupId), body);
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    async deleteGroup(groupId) {
        const response = await api.delete(API.ACCOUNT_GROUP(groupId));
        return {
            success: response.data.success,
            message: response.data.message,
        };
    }

    async addAccount(groupId, accountId) {
        const response = await api.post(API.ACCOUNT_GROUP_ACCOUNTS(groupId), {
            accountId,
        });
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

    async removeAccount(groupId, accountId) {
        const response = await api.delete(
            API.ACCOUNT_GROUP_ACCOUNT(groupId, accountId)
        );
        return {
            success: response.data.success,
            data: response.data.data,
        };
    }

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
