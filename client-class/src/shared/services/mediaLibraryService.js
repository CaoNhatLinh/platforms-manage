/**
 * Media Library Service
 * 
 * API client for Media Library operations (assets, folders, caption templates)
 */

import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

const handleError = (error, operation) => {
    logError(`[MediaLibraryService.${operation}]`, error);
    throw error;
};


export const mediaLibraryService = {
    /**
     * Create a new media asset
     */
    createAsset: async (assetData) => {
        try {
            const config = (assetData instanceof FormData)
                ? { headers: { 'Content-Type': 'multipart/form-data' } }
                : {};

            const response = await apiClient.post('/api/media-library/assets', assetData, config);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'createAsset');
        }
    },

    /**
     * Get asset by ID
     */
    getAsset: async (assetId) => {
        try {
            const response = await apiClient.get(`/api/media-library/assets/${assetId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getAsset');
        }
    },

    /**
     * List assets with filters
     * @param {Object} options - Filter options
     * @param {string} options.folderId - Folder ID or 'root'
     * @param {string} options.type - 'image', 'video', 'gif' (comma separated)
     * @param {string} options.tagIds - Tag IDs (comma separated) - Changed from tags
     * @param {string} options.hashtags - Hashtags (comma separated) - New field
     * @param {string} options.search - Search query
     * @param {string} options.sortBy - Sort field
     * @param {string} options.sortDir - 'asc' or 'desc'
     * @param {number} options.page - Page number
     * @param {number} options.pageSize - Items per page
     */
    listAssets: async (options = {}) => {
        try {
            const params = new URLSearchParams();

            if (options.folderId !== undefined) params.append('folderId', options.folderId);
            if (options.type) params.append('type', options.type);
            if (options.tagIds) params.append('tagIds', options.tagIds); // Changed from tags
            if (options.hashtags) params.append('hashtags', options.hashtags); // New field
            if (options.search) params.append('search', options.search);
            if (options.sortBy) params.append('sortBy', options.sortBy);
            if (options.sortDir) params.append('sortOrder', options.sortDir);
            if (options.page) params.append('page', options.page);
            if (options.pageSize) params.append('limit', options.pageSize);
            if (options.includeArchived) params.append('includeArchived', 'true');
            if (options.groupId) params.append('groupId', options.groupId);

            const response = await apiClient.get(`/api/media-library/assets?${params.toString()}`);
            return {
                success: response.data.success,
                data: response.data.data, // items array
                meta: response.data.meta, // pagination info
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'listAssets');
        }
    },

    /**
     * Update asset metadata
     */
    updateAsset: async (assetId, data) => {
        try {
            const response = await apiClient.patch(`/api/media-library/assets/${assetId}`, data);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'updateAsset');
        }
    },

    /**
     * Archive asset (soft delete)
     */
    archiveAsset: async (assetId) => {
        try {
            const response = await apiClient.post(`/api/media-library/assets/${assetId}/archive`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'archiveAsset');
        }
    },

    /**
     * Restore asset from archive
     */
    restoreAsset: async (assetId) => {
        try {
            const response = await apiClient.post(`/api/media-library/assets/${assetId}/restore`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'restoreAsset');
        }
    },

    /**
     * Delete asset permanently
     */
    deleteAsset: async (assetId) => {
        try {
            const response = await apiClient.delete(`/api/media-library/assets/${assetId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'deleteAsset');
        }
    },

    /**
     * Batch move assets
     */
    batchMoveAssets: async (assetIds, folderId) => {
        try {
            const response = await apiClient.post('/api/media-library/assets/batch/move', {
                assetIds,
                folderId
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'batchMoveAssets');
        }
    },

    /**
     * Batch add tags
     */
    batchAddTags: async (assetIds, tags) => {
        try {
            const response = await apiClient.post('/api/media-library/assets/batch/tags', {
                assetIds,
                tags
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'batchAddTags');
        }
    },

    /**
     * Batch delete assets
     */
    batchDeleteAssets: async (assetIds, permanent = false) => {
        try {
            const response = await apiClient.post('/api/media-library/assets/batch/delete', {
                assetIds,
                permanent
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'batchDeleteAssets');
        }
    },

    /**
     * Record usage of asset
     */
    recordUsage: async (assetId, postId, postType, platform) => {
        try {
            const response = await apiClient.post(`/api/media-library/assets/${assetId}/usage`, {
                postId,
                postType,
                platform
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'recordUsage');
        }
    },

    /**
     * Get all tags
     */
    getTags: async (params = {}) => {
        try {
            const response = await apiClient.get('/api/media-library/tags', { params });
            return {
                success: response.data.success,
                data: response.data.data,
                meta: response.data.meta,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getTags');
        }
    },

    /**
     * Create a new tag
     */
    createTag: async (name, color) => {
        try {
            const response = await apiClient.post('/api/media-library/tags', { name, color });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'createTag');
        }
    },

    /**
     * Delete a tag
     */
    deleteTag: async (tagId) => {
        try {
            const response = await apiClient.delete(`/api/media-library/tags/${tagId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'deleteTag');
        }
    },

    /**
     * Update a tag
     */
    updateTag: async (tagId, name, color) => {
        try {
            const response = await apiClient.put(`/api/media-library/tags/${tagId}`, { name, color });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'updateTag');
        }
    },

    /**
     * Search tags (autocomplete)
     */
    searchTags: async (query, limit = 10) => {
        try {
            const response = await apiClient.get('/api/media-library/tags/search', {
                params: { q: query, limit }
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'searchTags');
        }
    },

    /**
     * Create folder
     */
    createFolder: async (data) => {
        try {
            const response = await apiClient.post('/api/media-library/folders', data);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'createFolder');
        }
    },

    /**
     * Get folder tree
     */
    getFolderTree: async () => {
        try {
            const response = await apiClient.get('/api/media-library/folders/tree');
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getFolderTree');
        }
    },

    /**
     * Get folder path (breadcrumb)
     */
    getFolderPath: async (folderId) => {
        try {
            const response = await apiClient.get(`/api/media-library/folders/${folderId}/path`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getFolderPath');
        }
    },

    /**
     * Rename folder
     */
    renameFolder: async (folderId, name) => {
        try {
            const response = await apiClient.patch(`/api/media-library/folders/${folderId}`, { name });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'renameFolder');
        }
    },

    /**
     * Delete folder
     */
    deleteFolder: async (folderId, moveAssetsTo) => {
        try {
            const params = moveAssetsTo !== undefined ? `?moveAssetsTo=${moveAssetsTo}` : '';
            const response = await apiClient.delete(`/api/media-library/folders/${folderId}${params}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'deleteFolder');
        }
    },

    /**
     * Move folder
     * @param {string} folderId - Folder to move
     * @param {string|null} parentId - Target parent ID (null for root)
     * @param {string|null} newOrder - (Optional) Fractional index order
     * @param {string} referenceId - (Optional) Folder to insert before/after
     * @param {'before'|'after'} position - (Optional) Position relative to referenceId
     */
    moveFolder: async (folderId, parentId, newOrder = null, referenceId = null, position = null) => {
        try {
            const payload = {
                targetParentId: parentId || 'root'
            };
            
            // Priority: referenceId + position > newOrder
            if (referenceId && position) {
                payload.referenceId = referenceId;
                payload.position = position;
            } else if (newOrder !== null && newOrder !== undefined) {
                payload.newOrder = newOrder;
            }
            
            const response = await apiClient.patch(`/api/media-library/folders/${folderId}/move`, payload);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'moveFolder');
        }
    }
};


export const captionTemplateService = {
    /**
     * Create caption template
     */
    create: async (data) => {
        try {
            const response = await apiClient.post('/api/caption-templates', data);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'createTemplate');
        }
    },

    /**
     * List templates
     */
    list: async (options = {}) => {
        try {
            const params = new URLSearchParams();

            if (options.category) params.append('category', options.category);
            if (options.tags) params.append('tags', options.tags);
            if (options.search) params.append('search', options.search);
            if (options.isFavorite !== undefined) params.append('isFavorite', options.isFavorite);
            if (options.sortBy) params.append('sortBy', options.sortBy);
            if (options.sortDir) params.append('sortDir', options.sortDir);

            const response = await apiClient.get(`/api/caption-templates?${params.toString()}`);
            return {
                success: response.data.success,
                data: response.data.data,
                meta: response.data.meta,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'listTemplates');
        }
    },

    /**
     * Get template by ID
     */
    getById: async (templateId) => {
        try {
            const response = await apiClient.get(`/api/caption-templates/${templateId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getTemplate');
        }
    },

    /**
     * Update template
     */
    update: async (templateId, data) => {
        try {
            const response = await apiClient.patch(`/api/caption-templates/${templateId}`, data);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'updateTemplate');
        }
    },

    /**
     * Delete template
     */
    delete: async (templateId) => {
        try {
            const response = await apiClient.delete(`/api/caption-templates/${templateId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'deleteTemplate');
        }
    },

    /**
     * Toggle favorite
     */
    toggleFavorite: async (templateId) => {
        try {
            const response = await apiClient.post(`/api/caption-templates/${templateId}/favorite`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'toggleFavorite');
        }
    },

    /**
     * Record usage
     */
    recordUsage: async (templateId) => {
        try {
            const response = await apiClient.post(`/api/caption-templates/${templateId}/usage`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'recordUsage');
        }
    },

    /**
     * Duplicate template
     */
    duplicate: async (templateId) => {
        try {
            const response = await apiClient.post(`/api/caption-templates/${templateId}/duplicate`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'duplicateTemplate');
        }
    },

    /**
     * Get all categories
     */
    getCategories: async () => {
        try {
            const response = await apiClient.get('/api/caption-templates/meta/categories');
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getCategories');
        }
    },

    /**
     * Get all tags
     */
    getTags: async () => {
        try {
            const response = await apiClient.get('/api/caption-templates/meta/tags');
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleError(error, 'getTags');
        }
    }
};

export default { mediaLibraryService, captionTemplateService };
