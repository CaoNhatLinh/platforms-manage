import { apiClient } from './authService';
import { API } from '../api';
import { toQueryString, withQuery } from '../utils/urlUtils';
import { createServiceErrorHandler } from './_shared/serviceUtils';

const DEFAULT_SEARCH_LIMIT = 10;

const normalizeResponse = (response) => ({
    success: response.data.success,
    data: response.data.data,
    message: response.data.message
});

const normalizeResponseWithMeta = (response) => ({
    ...normalizeResponse(response),
    meta: response.data.meta
});

const handleError = createServiceErrorHandler('MediaLibraryService');

export const mediaLibraryService = {
    createAsset: async (assetData) => {
        try {
            const config = (assetData instanceof FormData)
                ? { headers: { 'Content-Type': 'multipart/form-data' } }
                : {};

            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSETS, assetData, config);
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'createAsset');
        }
    },

    getAsset: async (assetId) => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_ASSET(assetId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'getAsset');
        }
    },

    listAssets: async (options = {}) => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_ASSETS_QUERY(toQueryString({
                folderId: options.folderId,
                type: options.type,
                tagIds: options.tagIds,
                hashtags: options.hashtags,
                search: options.search,
                sortBy: options.sortBy,
                sortOrder: options.sortDir,
                page: options.page,
                limit: options.pageSize,
                includeArchived: options.includeArchived ? true : undefined,
                groupId: options.groupId,
            })));
            return normalizeResponseWithMeta(response);
        } catch (error) {
            handleError(error, 'listAssets');
        }
    },

    updateAsset: async (assetId, data) => {
        try {
            const response = await apiClient.patch(API.MEDIA_LIBRARY_ASSET(assetId), data);
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'updateAsset');
        }
    },

    archiveAsset: async (assetId) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSET_ARCHIVE(assetId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'archiveAsset');
        }
    },

    restoreAsset: async (assetId) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSET_RESTORE(assetId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'restoreAsset');
        }
    },

    deleteAsset: async (assetId) => {
        try {
            const response = await apiClient.delete(API.MEDIA_LIBRARY_ASSET(assetId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'deleteAsset');
        }
    },

    batchMoveAssets: async (assetIds, folderId) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSETS_BATCH_MOVE, {
                assetIds,
                folderId
            });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'batchMoveAssets');
        }
    },

    batchAddTags: async (assetIds, tags) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSETS_BATCH_TAGS, {
                assetIds,
                tags
            });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'batchAddTags');
        }
    },

    batchDeleteAssets: async (assetIds, permanent = false) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSETS_BATCH_DELETE, {
                assetIds,
                permanent
            });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'batchDeleteAssets');
        }
    },

    recordUsage: async (assetId, postId, postType, platform) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_ASSET_USAGE(assetId), {
                postId,
                postType,
                platform
            });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'recordUsage');
        }
    },

    getTags: async (params = {}) => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_TAGS, { params });
            return normalizeResponseWithMeta(response);
        } catch (error) {
            handleError(error, 'getTags');
        }
    },

    createTag: async (name, color) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_TAGS, { name, color });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'createTag');
        }
    },

    deleteTag: async (tagId) => {
        try {
            const response = await apiClient.delete(API.MEDIA_LIBRARY_TAG(tagId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'deleteTag');
        }
    },

    updateTag: async (tagId, name, color) => {
        try {
            const response = await apiClient.put(API.MEDIA_LIBRARY_TAG(tagId), { name, color });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'updateTag');
        }
    },

    searchTags: async (query, limit = DEFAULT_SEARCH_LIMIT) => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_TAGS_SEARCH, {
                params: { q: query, limit }
            });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'searchTags');
        }
    },

    createFolder: async (data) => {
        try {
            const response = await apiClient.post(API.MEDIA_LIBRARY_FOLDERS, data);
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'createFolder');
        }
    },

    getFolderTree: async () => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_FOLDERS_TREE);
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'getFolderTree');
        }
    },

    getFolderPath: async (folderId) => {
        try {
            const response = await apiClient.get(API.MEDIA_LIBRARY_FOLDER_PATH(folderId));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'getFolderPath');
        }
    },

    renameFolder: async (folderId, name) => {
        try {
            const response = await apiClient.patch(API.MEDIA_LIBRARY_FOLDER_RENAME(folderId), { name });
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'renameFolder');
        }
    },

    deleteFolder: async (folderId, moveAssetsTo) => {
        try {
            const params = withQuery('', { moveAssetsTo }).replace(/^\?/, '');
            const suffix = params ? `?${params}` : '';
            const response = await apiClient.delete(API.MEDIA_LIBRARY_FOLDER_DELETE(folderId, suffix));
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'deleteFolder');
        }
    },

    moveFolder: async (folderId, parentId, newOrder = null, referenceId = null, position = null) => {
        try {
            const payload = {
                targetParentId: parentId || 'root'
            };

            if (referenceId && position) {
                payload.referenceId = referenceId;
                payload.position = position;
            } else if (newOrder !== null && newOrder !== undefined) {
                payload.newOrder = newOrder;
            }
            
            const response = await apiClient.patch(API.MEDIA_LIBRARY_FOLDER_MOVE(folderId), payload);
            return normalizeResponse(response);
        } catch (error) {
            handleError(error, 'moveFolder');
        }
    }
};

export default mediaLibraryService;
