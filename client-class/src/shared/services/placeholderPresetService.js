/**
 * Placeholder Preset Service
 *
 * Service to manage sample data for placeholders in templates
 */

import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

/**
 * Normalize API response to ensure consistency
 */
const normalizeResponse = (response) => {
    return {
        success: response?.data?.success ?? false,
        data: response?.data?.data ?? null,
        message: response?.data?.message ?? ''
    };
};

const placeholderPresetService = {
    /**
     * Lấy tất cả placeholder presets của user
     * @param {Object} params - Query parameters (category optional)
     */
    getPresets: async (params = {}) => {
        try {
            const response = await apiClient.get('/api/placeholder-presets', { params });
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to fetch placeholder presets', error);
            return { success: false, message: error.message, data: [] };
        }
    },

    /**
     * Tạo custom placeholder mới
     * @param {Object} data - { key, label, category, type, sampleValue, description }
     */
    createPreset: async (data) => {
        try {
            const response = await apiClient.post('/api/placeholder-presets', data);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to create placeholder preset', error);
            throw error;
        }
    },

    /**
     * Cập nhật dữ liệu mẫu của placeholder
     * @param {string} id - Preset ID
     * @param {Object} data - { label, sampleValue, description }
     */
    updatePreset: async (id, data) => {
        try {
            const response = await apiClient.patch(`/api/placeholder-presets/${id}`, data);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to update placeholder preset', error);
            throw error;
        }
    },

    /**
     * Xóa custom placeholder (không thể xóa system placeholders)
     * @param {string} id - Preset ID
     */
    deletePreset: async (id) => {
        try {
            const response = await apiClient.delete(`/api/placeholder-presets/${id}`);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to delete placeholder preset', error);
            throw error;
        }
    }
};

export default placeholderPresetService;
