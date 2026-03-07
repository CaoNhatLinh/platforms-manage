import { apiClient } from './authService';
import {
    handleServiceError, extractResponse, getMultipartConfig, ENDPOINTS
} from './postServiceHelpers';

const convertDraftToBulkFormat = (draftData) => {
    const type = draftData.type || (draftData.isReel ? 'reel' : (draftData.isStory ? 'story' : 'post'));
    const isSubmitForApproval = draftData.submitForApproval || false;

    const itemPayload = {
        clientId: `draft_${Date.now()}`,
        isDraft: !isSubmitForApproval,
        scheduledTime: draftData.scheduleTime || null,
        accountIds: draftData.socialAccountIds,
        content: draftData.content,
        media: (draftData.mediaUrls || []).map((url) => ({ url, type: 'image' })),
        link: draftData.link,
        title: draftData.reelTitle || '',
        platformOverrides: draftData.platformOverrides,
        requireApproval: isSubmitForApproval
    };

    if (type === 'reel') return { reels: [itemPayload] };
    if (type === 'story') return { stories: [itemPayload] };
    return { posts: [itemPayload] };
};

export const draftService = {
    getDrafts: async (type = null) => {
        try {
            const params = type ? { type } : {};
            const response = await apiClient.get(ENDPOINTS.POSTS_DRAFTS, { params });
            return {
                success: response.data.success,
                data: response.data.data || [],
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getDrafts');
        }
    },

    createDraft: async (draftData, isMultipart = false) => {
        try {
            if (isMultipart && draftData instanceof FormData) {
                const response = await apiClient.post(ENDPOINTS.BULK_CREATE, draftData, getMultipartConfig());
                return response.data?.data?.details?.[0] || response.data?.data;
            }

            const bulkPayload = convertDraftToBulkFormat(draftData);
            const response = await apiClient.post(ENDPOINTS.BULK_CREATE, bulkPayload);
            return response.data?.data?.details?.[0] || response.data?.data;
        } catch (error) {
            handleServiceError(error, 'createDraft');
        }
    },

    /** Exposed for backward compat — prefer using createDraft/updateDraft */
    _convertDraftToBulkFormat: convertDraftToBulkFormat,

    updateDraft: async (draftId, draftData, isMultipart = false) => {
        try {
            if (isMultipart && draftData instanceof FormData) {
                const existingData = JSON.parse(draftData.get('data') || '{}');
                existingData.editingPostId = draftId;
                draftData.set('data', JSON.stringify(existingData));

                const response = await apiClient.post(ENDPOINTS.BULK_CREATE, draftData, getMultipartConfig());
                return response.data?.data?.details?.[0] || response.data?.data;
            }

            const bulkPayload = convertDraftToBulkFormat(draftData);
            const key = Object.keys(bulkPayload)[0];
            if (bulkPayload[key]?.[0]) {
                bulkPayload[key][0].editingPostId = draftId;
            }
            const response = await apiClient.post(ENDPOINTS.BULK_CREATE, bulkPayload);
            return response.data?.data?.details?.[0] || response.data?.data;
        } catch (error) {
            handleServiceError(error, 'updateDraft');
        }
    },

    deleteDraft: async (draftId) => {
        try {
            const response = await apiClient.delete(`${ENDPOINTS.POSTS}/${draftId}`);
            return extractResponse(response);
        } catch (error) {
            handleServiceError(error, 'deleteDraft');
        }
    }
};
