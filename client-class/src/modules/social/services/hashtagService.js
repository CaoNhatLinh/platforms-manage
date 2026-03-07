import { apiClient } from './authService';
import { API } from '../api';

const normalizeResponse = (response) => ({
    success: response.data.success,
    data: response.data.data,
    message: response.data.message
});

class HashtagService {
    async getGroups(platform, page, pageSize) {
        const params = {};
        if (platform) params.platform = platform;
        if (page) params.page = page;
        if (pageSize) params.pageSize = pageSize;

        const response = await apiClient.get(API.HASHTAGS, { params });
        return {
            ...normalizeResponse(response),
            data: response.data.data.groups || response.data.data,
            meta: response.data.meta
        };
    }

    async createGroup(data) {
        const response = await apiClient.post(API.HASHTAGS, data);
        return normalizeResponse(response);
    }

    async updateGroup(id, data) {
        const response = await apiClient.put(API.HASHTAG(id), data);
        return normalizeResponse(response);
    }

    async deleteGroup(id) {
        const response = await apiClient.delete(API.HASHTAG(id));
        return normalizeResponse(response);
    }
}

const hashtagService = new HashtagService();
export default hashtagService;
