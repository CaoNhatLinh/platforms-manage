import { apiPath, appendPath, withQuery } from './apiPath';

const NOTIFICATIONS = apiPath('notifications');
const MEDIA_LIBRARY = apiPath('media-library');
const MEDIA_LIBRARY_ASSETS = appendPath(MEDIA_LIBRARY, 'assets');
const MEDIA_LIBRARY_TAGS = appendPath(MEDIA_LIBRARY, 'tags');
const MEDIA_LIBRARY_FOLDERS = appendPath(MEDIA_LIBRARY, 'folders');
const CAPTION_TEMPLATES = apiPath('caption-templates');
const CAPTION_TEMPLATES_CATEGORIES = appendPath(CAPTION_TEMPLATES, 'categories');
const HASHTAGS = apiPath('hashtags');

export const contentApi = {
    PLACEHOLDER_PRESETS: apiPath('placeholder-presets'),

    NOTIFICATIONS,
    NOTIFICATIONS_UNREAD: appendPath(NOTIFICATIONS, 'unread'),
    NOTIFICATION: (id) => appendPath(NOTIFICATIONS, id),
    NOTIFICATION_READ: (id) => appendPath(NOTIFICATIONS, id, 'read'),
    NOTIFICATIONS_READ_ALL: appendPath(NOTIFICATIONS, 'read-all'),

    MEDIA_LIBRARY_ASSETS,
    MEDIA_LIBRARY_ASSET: (id) => appendPath(MEDIA_LIBRARY_ASSETS, id),
    MEDIA_LIBRARY_ASSETS_QUERY: (query) => withQuery(MEDIA_LIBRARY_ASSETS, query),
    MEDIA_LIBRARY_ASSET_ARCHIVE: (id) => appendPath(MEDIA_LIBRARY_ASSETS, id, 'archive'),
    MEDIA_LIBRARY_ASSET_RESTORE: (id) => appendPath(MEDIA_LIBRARY_ASSETS, id, 'restore'),
    MEDIA_LIBRARY_ASSETS_BATCH_MOVE: appendPath(MEDIA_LIBRARY_ASSETS, 'batch', 'move'),
    MEDIA_LIBRARY_ASSETS_BATCH_TAGS: appendPath(MEDIA_LIBRARY_ASSETS, 'batch', 'tags'),
    MEDIA_LIBRARY_ASSETS_BATCH_DELETE: appendPath(MEDIA_LIBRARY_ASSETS, 'batch', 'delete'),
    MEDIA_LIBRARY_ASSET_USAGE: (id) => appendPath(MEDIA_LIBRARY_ASSETS, id, 'usage'),
    MEDIA_LIBRARY_TAGS,
    MEDIA_LIBRARY_TAG: (id) => appendPath(MEDIA_LIBRARY_TAGS, id),
    MEDIA_LIBRARY_TAGS_SEARCH: appendPath(MEDIA_LIBRARY_TAGS, 'search'),
    MEDIA_LIBRARY_FOLDERS,
    MEDIA_LIBRARY_FOLDERS_TREE: appendPath(MEDIA_LIBRARY_FOLDERS, 'tree'),
    MEDIA_LIBRARY_FOLDER_PATH: (id) => appendPath(MEDIA_LIBRARY_FOLDERS, id, 'path'),
    MEDIA_LIBRARY_FOLDER_RENAME: (id) => appendPath(MEDIA_LIBRARY_FOLDERS, id),
    MEDIA_LIBRARY_FOLDER_DELETE: (id, params) => `${appendPath(MEDIA_LIBRARY_FOLDERS, id)}${params || ''}`,
    MEDIA_LIBRARY_FOLDER_MOVE: (id) => appendPath(MEDIA_LIBRARY_FOLDERS, id, 'move'),

    CAPTION_TEMPLATES,
    CAPTION_TEMPLATE: (id) => appendPath(CAPTION_TEMPLATES, id),
    CAPTION_TEMPLATE_FAVORITE: (id) => appendPath(CAPTION_TEMPLATES, id, 'favorite'),
    CAPTION_TEMPLATE_USAGE: (id) => appendPath(CAPTION_TEMPLATES, id, 'usage'),
    CAPTION_TEMPLATE_DUPLICATE: (id) => appendPath(CAPTION_TEMPLATES, id, 'duplicate'),
    CAPTION_TEMPLATES_META_CATEGORIES: appendPath(CAPTION_TEMPLATES, 'meta', 'categories'),
    CAPTION_TEMPLATES_META_TAGS: appendPath(CAPTION_TEMPLATES, 'meta', 'tags'),
    CAPTION_TEMPLATES_CATEGORIES,
    CAPTION_TEMPLATE_CATEGORY: (id) => appendPath(CAPTION_TEMPLATES_CATEGORIES, id),

    HASHTAGS,
    HASHTAG: (id) => appendPath(HASHTAGS, id),
};
