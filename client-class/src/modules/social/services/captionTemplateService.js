import { apiClient } from './authService';
import { logError } from '../utils/logger';
import { API } from '../api';

const normalizeResponse = (response) => ({
  success: response?.data?.success ?? false,
  data: response?.data?.data ?? null,
  meta: response?.data?.meta ?? null,
  message: response?.data?.message ?? ''
});

const captionTemplateService = {
  getTemplates: async (params = {}) => {
    try {
      const response = await apiClient.get(API.CAPTION_TEMPLATES, { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch caption templates', error);
      return { success: false, message: error.message, data: [] };
    }
  },

  getTemplate: async (id) => {
    try {
      const response = await apiClient.get(API.CAPTION_TEMPLATE(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch caption template', error);
      return { success: false, message: error.message };
    }
  },

  createTemplate: async (data) => {
    try {
      const response = await apiClient.post(API.CAPTION_TEMPLATES, data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to create caption template', error);
      throw error;
    }
  },

  updateTemplate: async (id, data) => {
    try {
      const response = await apiClient.patch(API.CAPTION_TEMPLATE(id), data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to update caption template', error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiClient.delete(API.CAPTION_TEMPLATE(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to delete caption template', error);
      throw error;
    }
  },

  toggleFavorite: async (id) => {
    try {
      const response = await apiClient.post(API.CAPTION_TEMPLATE_FAVORITE(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to toggle favorite', error);
      throw error;
    }
  },

  recordUsage: async (id) => {
    try {
      const response = await apiClient.post(API.CAPTION_TEMPLATE_USAGE(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to record usage', error);
      return { success: false };
    }
  },

  duplicateTemplate: async (id) => {
    try {
      const response = await apiClient.post(API.CAPTION_TEMPLATE_DUPLICATE(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to duplicate template', error);
      throw error;
    }
  },

  getCategories: async (params = {}) => {
    try {
      const response = await apiClient.get(API.CAPTION_TEMPLATES_META_CATEGORIES, { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch categories', error);
      return { success: false, data: [] };
    }
  },

  getTags: async (params = {}) => {
    try {
      const response = await apiClient.get(API.CAPTION_TEMPLATES_META_TAGS, { params });
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch tags', error);
      return { success: false, data: [] };
    }
  },

  createCategory: async (data) => {
    try {
      const response = await apiClient.post(API.CAPTION_TEMPLATES_CATEGORIES, data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to create category', error);
      throw error;
    }
  },

  getCategoriesWithDetails: async () => {
    try {
      const response = await apiClient.get(API.CAPTION_TEMPLATES_CATEGORIES);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to fetch categories with details', error);
      return { success: false, data: [] };
    }
  },

  updateCategory: async (id, data) => {
    try {
      const response = await apiClient.patch(API.CAPTION_TEMPLATE_CATEGORY(id), data);
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to update category', error);
      throw error;
    }
  },

  deleteCategory: async (id) => {
    try {
      const response = await apiClient.delete(API.CAPTION_TEMPLATE_CATEGORY(id));
      return normalizeResponse(response);
    } catch (error) {
      logError('Failed to delete category', error);
      throw error;
    }
  }
};

export default captionTemplateService;
