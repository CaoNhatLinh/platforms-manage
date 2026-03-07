/**
 * QueueRetrySync
 * Responsibility: Retry logic for failed platforms/items, history sync with server.
 */
import { toast } from 'react-hot-toast';

import { postsService } from '../postsService';
import { logError, logInfo } from '../../utils/logger';

const COMPLETED_QUEUE_STATUSES = ['success', 'failed', 'partial', 'error'];

// ── Retry failed platforms ──

export async function retryFailedPlatforms(manager, queueId, failedPlatforms) {
    try {
        const item = manager.queue.find(q => String(q.id) === String(queueId));
        if (!item) throw new Error('Item not found');

        manager.updateQueueItem(queueId, { status: 'processing', progress: 0 });

        let serverType = 'post';
        if (item.type === 'story') serverType = 'story';
        else if (item.itemType === 'reel' || item.payload.isReel) serverType = 'reel';

        const successOrFailedResult = item.platformResults?.find(r => r.dbPostId);
        const dbPostId = successOrFailedResult?.dbPostId;

        if (!dbPostId) {
            if (item._memoryPayload) {
                logInfo('[PostsQueueManager] Retry: No dbPostId found, falling back to creating new post using memory payload');
                throw new Error('This item is from an older version or session. Please click "Edit" and post again.');
            }
            throw new Error('Cannot retry (missing persistence ID). Please recreate the post.');
        }

        const retryResponse = await postsService.retryPost({
            postId: dbPostId,
            failedAccountIds: failedPlatforms,
            type: serverType
        });

        const taskId = retryResponse?.data?.taskId || retryResponse?.taskId;

        if (taskId) {
            manager.pollTaskStatus(queueId, taskId);
        } else {
            // handleSyncResponse is on the manager via delegation
            manager.handleSyncResponse(queueId, retryResponse);
        }
    } catch (error) {
        logError('PostsQueue', 'Retry Error: ' + error);
        manager.updateQueueItem(queueId, {
            status: 'failed',
            progress: 0,
            error: error.response?.data?.message || error.message || 'Retry failed'
        });
        toast.error('Retry failed: ' + (error.response?.data?.message || error.message));
    }
}

// ── Retry an item (full re-try logic) ──

export function retryItem(manager, queueId) {
    const item = manager.queue.find(q => String(q.id) === String(queueId));
    if (!item || (item.status !== 'failed' && item.status !== 'error' && item.status !== 'partial')) {
        logInfo('[PostsQueue] Cannot retry - item not found or not in retryable state');
        return;
    }

    const payloadToUse = item._memoryPayload || item.payload;

    if (!payloadToUse) {
        logError('PostsQueue', 'No payload available for retry');
        toast.error('Cannot retry: Data no longer available. Please create a new post.');
        return;
    }

    const dbPostId = item.platformResults?.find(r => r.dbPostId)?.dbPostId ||
        item.result?.data?.results?.find(r => r.dbPostId)?.dbPostId ||
        item.result?.dbPostId;

    if (dbPostId) {
        logInfo('PostsQueue', 'Retrying via Server PostID: ' + dbPostId);

        let failedPlatforms = [];
        if (item.platformResults && Array.isArray(item.platformResults)) {
            failedPlatforms = item.platformResults
                .filter(r => !r.success)
                .map(r => r.accountId);
        }

        if (failedPlatforms.length === 0) {
            failedPlatforms = payloadToUse.socialAccountIds || payloadToUse.targetAccountIds || [];
        }

        if (failedPlatforms.length > 0) {
            retryFailedPlatforms(manager, queueId, failedPlatforms);
            return;
        }
    }

    logInfo('[PostsQueue] No persistence ID found, falling back to full re-creation');

    manager.updateQueueItem(queueId, {
        status: 'pending',
        progress: 0,
        error: null
    });

    if (item.type === 'story') {
        manager.processStory(queueId, payloadToUse);
    } else if (item.type === 'delete') {
        manager.processDelete(queueId, item.payload.postId);
    } else if (item.type === 'edit') {
        manager.processEdit(queueId, item.payload.postId, payloadToUse);
    } else {
        manager.processPost(queueId, payloadToUse);
    }
}

// ── Sync history from server ──

export async function syncHistory(manager) {
    try {
        const response = await postsService.getTaskHistory();
        const history = response?.data || [];
        if (!Array.isArray(history)) return;

        let hasChanges = false;
        const currentQueue = [...manager.queue];

        const idMap = new Map();
        const taskIdMap = new Map();

        currentQueue.forEach(item => {
            idMap.set(item.id, item);
            if (item.taskId) taskIdMap.set(item.taskId, item);
        });

        const mergedQueue = [...currentQueue];

        history.forEach(serverTask => {
            const existing = idMap.get(serverTask.id) || taskIdMap.get(serverTask.id);
            const queueItemModel = mapServerTaskToQueueItem(serverTask, existing);

            if (existing) {
                hasChanges = mergeExistingItem(mergedQueue, existing, serverTask, queueItemModel) || hasChanges;
            } else {
                mergedQueue.push(queueItemModel);
                hasChanges = true;
            }
        });

        if (hasChanges) {
            mergedQueue.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            manager.queue = mergedQueue;
            manager.notify();
        }
    } catch (error) {
        logInfo('[PostsQueueManager] History sync failed', error);
    }
}

export async function clearCompleted(manager) {
    await postsService.clearHistory();
    manager.queue = manager.queue.filter(item => !COMPLETED_QUEUE_STATUSES.includes(item.status));
    manager.notify();
}

// ── Mappers ──

export function mapServerTaskToQueueItem(serverTask, existing) {
    const statusMap = {
        PENDING: 'processing',
        PROCESSING: 'processing',
        COMPLETED: 'success',
        FAILED: 'failed'
    };

    const queueItemModel = {
        id: serverTask.id,
        type: serverTask.type,
        taskType: serverTask.type,
        itemType: serverTask.itemType,
        status: statusMap[serverTask.status] || 'failed',
        statusText: serverTask.status === 'COMPLETED' ? 'Success' : 'Processing...',
        progress: serverTask.status === 'COMPLETED' ? 100 : (serverTask.processedItems / serverTask.totalItems * 100),
        createdAt: new Date(serverTask.createdAt),
        updatedAt: new Date(serverTask.updatedAt),
        error: serverTask.error,
        result: null,
        platformResults: serverTask.results,
        taskId: serverTask.id,
        payload: serverTask.originalPayload || {},
        _memoryPayload: existing?._memoryPayload || serverTask.originalPayload || {}
    };

    if (serverTask.failureCount > 0 && serverTask.successCount > 0) {
        queueItemModel.status = 'partial';
    }

    return queueItemModel;
}

export function mergeExistingItem(mergedQueue, existing, serverTask, queueItemModel) {
    if (existing.id !== serverTask.id) {
        const idx = mergedQueue.findIndex(q => q.id === existing.id);
        if (idx !== -1) {
            mergedQueue[idx] = { ...existing, ...queueItemModel, id: serverTask.id };
            return true;
        }
        return false;
    }

    const idx = mergedQueue.findIndex(q => q.id === existing.id);
    if (idx === -1) return false;

    const resultsChanged = JSON.stringify(mergedQueue[idx].platformResults) !== JSON.stringify(queueItemModel.platformResults);
    const statusChanged = mergedQueue[idx].status !== queueItemModel.status;

    if (resultsChanged || statusChanged) {
        mergedQueue[idx] = { ...existing, ...queueItemModel };
        return true;
    }

    return false;
}
