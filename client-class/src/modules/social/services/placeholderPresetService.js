import { apiClient } from './authService';
import { logError } from '../utils/logger';
import { API } from '../api';

const normalizeResponse = (response) => ({
    success: response?.data?.success ?? false,
    data: response?.data?.data ?? null,
    message: response?.data?.message ?? ''
});

const placeholderPresetService = {
    getPresets: async (params = {}) => {
        try {
            const response = await apiClient.get(API.PLACEHOLDER_PRESETS, { params });
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to fetch placeholder presets', error);
            return { success: false, message: error.message, data: [] };
        }
    },

    createPreset: async (data) => {
        try {
            const response = await apiClient.post(API.PLACEHOLDER_PRESETS, data);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to create placeholder preset', error);
            throw error;
        }
    },

    updatePreset: async (id, data) => {
        try {
            const response = await apiClient.patch(`${API.PLACEHOLDER_PRESETS}/${id}`, data);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to update placeholder preset', error);
            throw error;
        }
    },

    deletePreset: async (id) => {
        try {
            const response = await apiClient.delete(`${API.PLACEHOLDER_PRESETS}/${id}`);
            return normalizeResponse(response);
        } catch (error) {
            logError('Failed to delete placeholder preset', error);
            throw error;
        }
    }
};

export default placeholderPresetService;
