/**
 * Caption Template Service
 *
 * Service for managing caption templates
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
    meta: response?.data?.meta ?? null,
    message: response?.data?.message ?? ''
  };
};

const captionTemplateService = {
  /**
   * Get all caption templates
   */
  getTemplates: async (params = {}) => {
    try {
      const response = await apiClient.get('/api/caption-templates', { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch caption templates', error);
      return { success: false, message: error.message, data: [] };
    }
  },

  /**
   * Get caption template by ID
   */
  getTemplate: async (id) => {
    try {
      const response = await apiClient.get(`/api/caption-templates/${id}`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch caption template', error);
      return { success: false, message: error.message };
    }
  },

  /**
   * Create new caption template
   */
  createTemplate: async (data) => {
    try {
      const response = await apiClient.post('/api/caption-templates', data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to create caption template', error);
      throw error;
    }
  },

  /**
   * Update caption template
   */
  updateTemplate: async (id, data) => {
    try {
      const response = await apiClient.patch(`/api/caption-templates/${id}`, data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to update caption template', error);
      throw error;
    }
  },

  /**
   * Delete caption template
   */
  delete: async (id) => {
    try {
      const response = await apiClient.delete(`/api/caption-templates/${id}`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to delete caption template', error);
      throw error;
    }
  },

  /**
   * Toggle favorite status
   */
  toggleFavorite: async (id) => {
    try {
      const response = await apiClient.post(`/api/caption-templates/${id}/favorite`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to toggle favorite', error);
      throw error;
    }
  },

  /**
   * Record usage
   */
  recordUsage: async (id) => {
    try {
      const response = await apiClient.post(`/api/caption-templates/${id}/usage`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to record usage', error);
      return { success: false };
    }
  },

  /**
   * Duplicate template
   */
  duplicateTemplate: async (id) => {
    try {
      const response = await apiClient.post(`/api/caption-templates/${id}/duplicate`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to duplicate template', error);
      throw error;
    }
  },

  /**
   * Get categories (Names only)
   */
  getCategories: async (params = {}) => {
    try {
      const response = await apiClient.get('/api/caption-templates/meta/categories', { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch categories', error);
      return { success: false, data: [] };
    }
  },

  /**
   * Get tags
   */
  getTags: async (params = {}) => {
    try {
      const response = await apiClient.get('/api/caption-templates/meta/tags', { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch tags', error);
      return { success: false, data: [] };
    }
  },

  /**
   * Create category
   */
  createCategory: async (data) => {
    try {
      const response = await apiClient.post('/api/caption-templates/categories', data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to create category', error);
      throw error;
    }
  },

  /**
   * Get categories with details
   */
  getCategoriesWithDetails: async () => {
    try {
      const response = await apiClient.get('/api/caption-templates/categories');
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch categories with details', error);
      return { success: false, data: [] };
    }
  },

  /**
   * Update category
   */
  updateCategory: async (id, data) => {
    try {
      const response = await apiClient.patch(`/api/caption-templates/categories/${id}`, data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to update category', error);
      throw error;
    }
  },

  /**
   * Delete category
   */
  deleteCategory: async (id) => {
    try {
      const response = await apiClient.delete(`/api/caption-templates/categories/${id}`);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to delete category', error);
      throw error;
    }
  }
};

export default captionTemplateService;
