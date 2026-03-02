import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

const handleServiceError = (error, context = 'PostsService') => {
    logError(context, error);
    throw error;
};

export const postsService = {
    getTaskHistory: async () => {
        try {
            const response = await apiClient.get('/api/bulk/history');
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('PostsService.getTaskHistory', error);
            return { success: false, data: [], message: error.message };
        }
    },

    createPost: async (postData) => {
        try {
            const config = (postData instanceof FormData) ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
            const response = await apiClient.post('/api/bulk/create', postData, config);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'createPost');
        }
    },

    getPosts: async (options = {}) => {
        try {
            const {
                accountId,
                accountIds,
                page = 1,
                limit = 20,
                startDate,
                endDate,
                sortBy = 'createdAt',
                sortOrder = 'desc',
                transform = true,
                getAll = false,
                status,
                cursor, // Accept cursor parameter
                // New options
                includeStats = true,
                platform,
                search,
                approvalStatus
            } = options;

            const params = {
                page,
                limit: getAll ? 1000 : limit,
                sortBy,
                sortOrder,
                ...(accountId && { accountId }),
                ...(accountIds && { accountIds }),
                ...(startDate && { startDate }),
                ...(endDate && { endDate }),
                ...(status && { status }),
                ...(cursor && { cursor }), // Pass cursor to API
                // New params
                includeStats: String(includeStats),
                ...(platform && { platform }),
                ...(search && { search }),
                ...(approvalStatus && { approvalStatus })
            };

            const response = await apiClient.get('/api/posts', { params });
            let posts = response.data.data || [];

            if (transform) {
                posts = posts.map(post => ({
                    ...post,
                    scheduledTime: post.scheduledTime ? new Date(post.scheduledTime) : null,
                    createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
                    updatedAt: post.updatedAt ? new Date(post.updatedAt) : new Date(),
                    mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : [])
                }));
            }

            return {
                success: response.data.success,
                data: posts,
                meta: response.data.meta || {},
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getPosts');
        }
    },

    getPostById: async (postId) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getPostById');
        }
    },

    getPostFirstComment: async (postId) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}/first-comment`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getPostFirstComment');
        }
    },

    
    getScheduledPosts: async (options = {}) => {
        try {
            const {
                page = 1,
                limit = 100,
                status = 'scheduled,paused,failed,published' // Get multiple statuses
            } = options;

            const params = {
                page,
                limit,
                status,
                sortBy: 'scheduledTime',
                sortOrder: 'asc'
            };

            const response = await apiClient.get('/api/posts', { params });
            let posts = response.data.data || [];

            // Transform dates
            posts = posts.map(post => ({
                ...post,
                scheduledTime: post.scheduledTime ? new Date(post.scheduledTime) : null,
                createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
                updatedAt: post.updatedAt ? new Date(post.updatedAt) : new Date(),
                mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : [])
            }));

            return {
                success: response.data.success,
                data: {
                    posts,
                    meta: response.data.meta || {}
                },
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getScheduledPosts');
        }
    },

    
    getAllPosts: async (options = {}) => {
        try {
            const {
                page = 1,
                limit = 200,
            } = options;

            const params = {
                page,
                limit,
                sortBy: 'createdAt',
                sortOrder: 'desc'
            };

            const response = await apiClient.get('/api/posts', { params });
            let posts = response.data.data || [];

            // Transform dates and normalize
            posts = posts.map(post => ({
                ...post,
                scheduledTime: post.scheduledTime ? new Date(post.scheduledTime) : null,
                createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
                updatedAt: post.updatedAt ? new Date(post.updatedAt) : new Date(),
                mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : []),
                // Normalize approval status
                approvalStatus: post.approvalStatus || 'DRAFT',
            }));

            return {
                success: response.data.success,
                data: {
                    posts,
                    meta: response.data.meta || {}
                },
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getAllPosts');
        }
    },

    
    bulkUpdateApproval: async (postIds, approvalStatus) => {
        try {
            const response = await apiClient.post('/api/posts/bulk/approval', {
                postIds,
                approvalStatus
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'bulkUpdateApproval');
        }
    },

    
    bulkRetry: async (postIds) => {
        try {
            const response = await apiClient.post('/api/posts/bulk/retry', { postIds });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'bulkRetry');
        }
    },

    getPostEngagement: async (postId) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}/engagement`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (_error) {
            return { success: false, data: { totalReactions: 0, totalComments: 0, totalShares: 0 }, message: 'Failed to load engagement' };
        }
    },

    getPostComments: async (postId, limit = 50) => {
        try {
            const response = await apiClient.get(`/api/posts/${postId}/comments`, {
                params: { limit }
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (_error) {
            return { success: false, data: [], message: 'Failed to load comments' };
        }
    },

    updateScheduledPost: async (postId, updateData) => {
        try {
            const response = await apiClient.put(`/api/posts/scheduled/${postId}`, updateData);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'updateScheduledPost');
        }
    },

    updateScheduledPostFull: async (postId, formData) => {
        try {
            const config = { headers: { 'Content-Type': 'multipart/form-data' } };
            const response = await apiClient.put(`/api/posts/scheduled/${postId}`, formData, config);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'updateScheduledPostFull');
        }
    },

    deleteScheduledPost: async (postId) => {
        try {
            const response = await apiClient.delete(`/api/posts/scheduled/${postId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'deleteScheduledPost');
        }
    },

    updatePostSchedule: async (postId, scheduledTime) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}/schedule`, { scheduledTime: scheduledTime });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'updatePostSchedule');
        }
    },

    // Alias for compatibility with older code or different components
    updateSchedule: async (postId, scheduledTime) => {
        return postsService.updatePostSchedule(postId, scheduledTime);
    },

    bulkImportReels: async (payload) => {
        try {
            const config = (payload instanceof FormData)
                ? { headers: { 'Content-Type': 'multipart/form-data' } }
                : {};
            const response = await apiClient.post('/api/bulk/create', payload, config);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'bulkImportReels');
        }
    },

    updatePublishedPost: async (postId, updates) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}`, updates);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'updatePublishedPost');
        }
    },

    updateFacebookPost: async (postId, updates) => {
        return postsService.updatePublishedPost(postId, updates);
    },

    deletePublishedPost: async (postId) => {
        try {
            const response = await apiClient.delete(`/api/posts/${postId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'deletePublishedPost');
        }
    },

    getDrafts: async (type = null) => {
        try {
            const params = type ? { type } : {};
            const response = await apiClient.get('/api/posts/drafts', { params });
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
                // ✅ Upload with files via bulk/create endpoint (handles media upload)
                const response = await apiClient.post('/api/bulk/create', draftData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                // Return first post from bulk result
                return response.data?.data?.details?.[0] || response.data?.data;
            }
            // ✅ Plain JSON draft also goes through bulk/create (converts flat format to bulk format)
            const bulkPayload = postsService._convertDraftToBulkFormat(draftData);
            const response = await apiClient.post('/api/bulk/create', bulkPayload);
            return response.data?.data?.details?.[0] || response.data?.data;
        } catch (error) {
            handleServiceError(error, 'createDraft');
        }
    },

    // Helper: Convert flat draft format to bulk API format
    _convertDraftToBulkFormat: (draftData) => {
        const type = draftData.type || (draftData.isReel ? 'reel' : (draftData.isStory ? 'story' : 'post'));
        
        // SaaS Best Practice:
        // - Save Draft: isDraft=true, requireApproval=false → status=DRAFT, approvalStatus=NONE
        // - Submit for Approval: isDraft=false, requireApproval=true → status=SCHEDULED, approvalStatus=PENDING
        const isSubmitForApproval = draftData.submitForApproval || false;
        
        const itemPayload = {
            clientId: `draft_${Date.now()}`,
            isDraft: !isSubmitForApproval, // When submitting for approval, it's NOT a draft anymore
            scheduledTime: draftData.scheduleTime || null,
            accountIds: draftData.socialAccountIds, // ✅ FIX: Use accountIds instead of platforms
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
    },

    updateDraft: async (draftId, draftData, isMultipart = false) => {
        try {
            if (isMultipart && draftData instanceof FormData) {
                // ✅ For update with files, append postId to data and use bulk/create
                // Parse existing data and add editingPostId
                const existingData = JSON.parse(draftData.get('data') || '{}');
                existingData.editingPostId = draftId;
                draftData.set('data', JSON.stringify(existingData));

                const response = await apiClient.post('/api/bulk/create', draftData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                return response.data?.data?.details?.[0] || response.data?.data;
            }
            // ✅ Plain JSON update also through bulk/create with editingPostId
            const bulkPayload = postsService._convertDraftToBulkFormat(draftData);
            // Add editingPostId to indicate update
            const key = Object.keys(bulkPayload)[0]; // 'posts', 'reels', or 'stories'
            if (bulkPayload[key]?.[0]) {
                bulkPayload[key][0].editingPostId = draftId;
            }
            const response = await apiClient.post('/api/bulk/create', bulkPayload);
            return response.data?.data?.details?.[0] || response.data?.data;
        } catch (error) {
            handleServiceError(error, 'updateDraft');
        }
    },

    deleteDraft: async (draftId) => {
        try {
            const response = await apiClient.delete(`/api/posts/${draftId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'deleteDraft');
        }
    },

    retryPost: async (retryData) => {
        try {
            const response = await apiClient.post('/api/bulk/retry', retryData);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'retryPost');
        }
    },

    getTaskStatus: async (taskId) => {
        try {
            const response = await apiClient.get(`/api/bulk/task/${taskId}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'getTaskStatus');
        }
    },

    deleteTask: async (taskId) => {
        try {
            await apiClient.delete(`/api/bulk/task/${taskId}`);
            return true;
        } catch (error) {
            logError('Failed to delete task', error);
            return false;
        }
    },

    clearHistory: async () => {
        try {
            await apiClient.delete('/api/bulk/history/clear');
            return true;
        } catch (error) {
            logError('Failed to clear history', error);
            return false;
        }
    },


    
    publishNow: async (postId) => {
        try {
            const response = await apiClient.post(`/api/posts/${postId}/publish-now`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'publishNow');
        }
    },

    
    moveToDraft: async (postId) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}`, {
                status: 'draft',
                scheduledTime: null
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'moveToDraft');
        }
    },

    
    pausePost: async (postId) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}`, { status: 'paused' });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'pausePost');
        }
    },

    
    resumePost: async (postId) => {
        try {
            const response = await apiClient.patch(`/api/posts/${postId}`, { status: 'scheduled' });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'resumePost');
        }
    },

    
    bulkReschedule: async (postIds, scheduledTime) => {
        try {
            const response = await apiClient.post('/api/posts/bulk/reschedule', {
                postIds,
                scheduledTime: scheduledTime instanceof Date ? scheduledTime.toISOString() : scheduledTime
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'bulkReschedule');
        }
    },

    
    duplicatePost: async (postId) => {
        try {
            const response = await apiClient.post(`/api/posts/${postId}/duplicate`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'duplicatePost');
        }
    },

    
    async syncStories() {
        try {
            const response = await apiClient.post('/api/posts/sync-stories');
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'syncStories');
        }
    },

    
    async deletePost(postId) {
        try {
            const response = await apiClient.delete(`/api/posts/${postId}`);
            return {
                success: response.data.success,
                message: response.data.message
            };
        } catch (error) {
            handleServiceError(error, 'deletePost');
        }
    }
};
