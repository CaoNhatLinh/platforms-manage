import { apiPath, appendPath } from './apiPath';

const APPROVAL_BASE = apiPath('approval');
const APPROVAL_REACTIONS = appendPath(APPROVAL_BASE, 'reactions');
const APPROVAL_TEMPLATES = appendPath(APPROVAL_BASE, 'templates');
const APPROVAL_READ_RECEIPTS = appendPath(APPROVAL_BASE, 'read-receipts');
const APPROVAL_METRICS = appendPath(APPROVAL_BASE, 'metrics');

export const approvalApi = {
    APPROVAL_SUBMIT: appendPath(APPROVAL_BASE, 'submit'),
    APPROVAL_REVIEW: appendPath(APPROVAL_BASE, 'review'),
    APPROVAL_RESUBMIT: appendPath(APPROVAL_BASE, 'resubmit'),
    APPROVAL_PENDING: appendPath(APPROVAL_BASE, 'pending'),
    APPROVAL_PARTICIPANTS: appendPath(APPROVAL_BASE, 'participants'),
    APPROVAL_COMMENTS: (postId) => appendPath(APPROVAL_BASE, postId, 'comments'),
    APPROVAL_COMMENT: (commentId) => appendPath(APPROVAL_BASE, 'comments', commentId),
    APPROVAL_REACTIONS,
    APPROVAL_REACTIONS_ITEM: (commentId) => appendPath(APPROVAL_REACTIONS, commentId),
    APPROVAL_TEMPLATES,
    APPROVAL_TEMPLATE: (templateId) => appendPath(APPROVAL_TEMPLATES, templateId),
    APPROVAL_READ_RECEIPTS,
    APPROVAL_READ_RECEIPTS_UNREAD: appendPath(APPROVAL_READ_RECEIPTS, 'unread'),
    APPROVAL_DEADLINES: (postId) => appendPath(APPROVAL_BASE, 'deadlines', postId),
    APPROVAL_VERSIONS: (postId) => appendPath(APPROVAL_BASE, 'versions', postId),
    APPROVAL_METRICS_DASHBOARD: appendPath(APPROVAL_METRICS, 'dashboard'),
    APPROVAL_METRICS_TEAM: appendPath(APPROVAL_METRICS, 'team'),
    APPROVAL_METRICS_BOTTLENECKS: appendPath(APPROVAL_METRICS, 'bottlenecks'),
    APPROVAL_BULK: appendPath(APPROVAL_BASE, 'bulk'),
};
