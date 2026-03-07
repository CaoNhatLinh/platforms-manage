import { logError } from '../utils/logger';

// Pagination defaults
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const DEFAULT_BULK_LIMIT = 1000;
export const DEFAULT_SCHEDULED_LIMIT = 100;
export const DEFAULT_ALL_LIMIT = 200;
export const DEFAULT_COMMENTS_LIMIT = 50;

// Sort constants
export const SORT_FIELD_CREATED = 'createdAt';
export const SORT_FIELD_SCHEDULED = 'scheduledTime';
export const SORT_DESC = 'desc';
export const SORT_ASC = 'asc';

// Status constants
export const POST_STATUS_DRAFT = 'draft';
export const POST_STATUS_PAUSED = 'paused';
export const POST_STATUS_SCHEDULED = 'scheduled';
export const DEFAULT_SCHEDULED_STATUSES = 'scheduled,paused,failed,published';
export const APPROVAL_STATUS_DRAFT = 'DRAFT';

// API endpoints
import { API as ENDPOINTS } from '../api';

// keep export for backward compatibility; other modules can import ENDPOINTS
export { ENDPOINTS };


export const handleServiceError = (error, context = 'PostsService') => {
    logError(context, error);
    throw error;
};

export const extractResponse = (response) => ({
    success: response.data.success,
    data: response.data.data,
    message: response.data.message
});

export const transformPost = (post) => ({
    ...post,
    scheduledTime: post.scheduledTime ? new Date(post.scheduledTime) : null,
    createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
    updatedAt: post.updatedAt ? new Date(post.updatedAt) : new Date(),
    mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : [])
});

export const getMultipartConfig = () => ({
    headers: { 'Content-Type': 'multipart/form-data' }
});
