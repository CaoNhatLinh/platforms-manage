import { apiPath } from './apiPath';

export const bulkApi = {
    BULK_CREATE: apiPath('bulk', 'create'),
    BULK_HISTORY: apiPath('bulk', 'history'),
    BULK_HISTORY_CLEAR: apiPath('bulk', 'history', 'clear'),
    BULK_RETRY: apiPath('bulk', 'retry'),
    BULK_TASK: apiPath('bulk', 'task'),
};
