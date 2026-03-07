import { apiClient as api } from './authService';
import { API } from '../api';

const extractResponse = (response) => ({
    success: response.data.success,
    data: response.data.data,
    message: response.data.message
});

class ScheduleGroupsService {
    async createGroup(data) {
        const response = await api.post(API.SCHEDULE_GROUPS, {
            ...data,
            scheduleTimes: data.scheduleTimes.map(t =>
                t instanceof Date ? t.toISOString() : t
            )
        });
        return extractResponse(response);
    }

    async getGroups(params = {}) {
        const response = await api.get(API.SCHEDULE_GROUPS, { params });
        return extractResponse(response);
    }

    async getGroup(groupId) {
        const response = await api.get(`${API.SCHEDULE_GROUPS}/${groupId}`);
        return extractResponse(response);
    }

    async updateGroup(groupId, data) {
        const response = await api.patch(`${API.SCHEDULE_GROUPS}/${groupId}`, {
            ...data,
            scheduleTimes: data.scheduleTimes?.map(t =>
                t instanceof Date ? t.toISOString() : t
            )
        });
        return extractResponse(response);
    }

    async deleteGroup(groupId) {
        const response = await api.delete(`${API.SCHEDULE_GROUPS}/${groupId}`);
        return extractResponse(response);
    }

    async pauseGroup(groupId) {
        const response = await api.post(`${API.SCHEDULE_GROUPS}/${groupId}/pause`);
        return extractResponse(response);
    }

    async resumeGroup(groupId) {
        const response = await api.post(`${API.SCHEDULE_GROUPS}/${groupId}/resume`);
        return extractResponse(response);
    }

    async addAccount(groupId, accountId) {
        const response = await api.post(`${API.SCHEDULE_GROUPS}/${groupId}/accounts`, { accountId });
        return extractResponse(response);
    }

    async removeAccount(groupId, accountId) {
        const response = await api.delete(`${API.SCHEDULE_GROUPS}/${groupId}/accounts/${accountId}`);
        return extractResponse(response);
    }

    async resolveConflict(groupId, data) {
        const response = await api.post(`${API.SCHEDULE_GROUPS}/${groupId}/resolve-conflict`, data);
        return extractResponse(response);
    }

    async getGroupPosts(groupId, params = {}) {
        const groupData = await this.getGroup(groupId);
        let posts = groupData.posts || [];

        if (params.status) {
            posts = posts.filter(p => p.status === params.status);
        }

        return { posts };
    }
}

export const scheduleGroupsService = new ScheduleGroupsService();
export default scheduleGroupsService;
