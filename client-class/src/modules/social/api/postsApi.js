import { apiPath, appendPath } from './apiPath';

const POSTS = apiPath('posts');

export const postsApi = {
    POSTS,
    POSTS_DRAFTS: appendPath(POSTS, 'drafts'),
    POSTS_BULK_APPROVAL: appendPath(POSTS, 'bulk', 'approval'),
    POSTS_BULK_RETRY: appendPath(POSTS, 'bulk', 'retry'),
    POSTS_BULK_RESCHEDULE: appendPath(POSTS, 'bulk', 'reschedule'),
    POSTS_SYNC_STORIES: appendPath(POSTS, 'sync-stories'),
};
