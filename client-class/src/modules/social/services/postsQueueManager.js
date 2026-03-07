/**
 * PostsQueueManager — Slim facade.
 *
 * All heavy logic is delegated to focused modules under ./queue/:
 *   QueueStorage      – localStorage persistence
 *   QueueItemFactory   – item creation & dedup
 *   QueueProcessor     – API calls (post/story/delete/edit)
 *   TaskTracker        – socket/polling progress, final-result handling
 *   QueueRetrySync     – retry + history sync
 *
 * This file holds only the queue array, pub/sub, and thin delegation methods
 * so that existing consumers (import { postsQueueManager } from '…') keep working.
 */
import { postsService } from './postsService';
import { logInfo } from '../utils/logger';

import { loadFromStorage, saveToStorage } from './queue/QueueStorage';
import {
    findRecentDuplicate,
    createPostItem,
    createStoryItem,
    createDeleteItem,
    createEditItem,
} from './queue/QueueItemFactory';
import {
    processPost as _processPost,
    processStory as _processStory,
    processDelete as _processDelete,
    processEdit as _processEdit,
    parseErrorMessage,
} from './queue/QueueProcessor';
import {
    pollTaskStatus as _pollTaskStatus,
    handleSyncResponse as _handleSyncResponse,
} from './queue/TaskTracker';
import {
    retryFailedPlatforms as _retryFailedPlatforms,
    retryItem as _retryItem,
    syncHistory as _syncHistory,
    clearCompleted as _clearCompleted,
} from './queue/QueueRetrySync';

class PostsQueueManager {
    constructor() {
        this.queue = [];
        this.subscribers = [];
        this.pollTimer = null;
        this._handledFinalResults = new Set();
        this._activeUpdates = new Set();
        loadFromStorage(this);

        // Re-poll any items that were processing with a taskId
        this.queue.forEach(item => {
            if (item.status === 'processing' && item.taskId) {
                this.pollTaskStatus(item.id, item.taskId);
            }
        });
    }

    // ── Pub/Sub ──

    subscribe(callback) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(sub => sub !== callback);
        };
    }

    notify() {
        this.subscribers.forEach(cb => cb(this.getQueue()));
        saveToStorage(this);
    }

    getQueue() {
        const sortedItems = [...this.queue].sort((a, b) =>
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
        return {
            items: sortedItems,
            activeCount: this.queue.filter(q => q.status === 'pending' || q.status === 'processing').length,
            successCount: this.queue.filter(q => q.status === 'success').length,
            failedCount: this.queue.filter(q => q.status === 'failed').length,
            totalCount: this.queue.length,
        };
    }

    updateQueueItem(queueId, updates) {
        this.queue = this.queue.map(item =>
            item.id === queueId ? { ...item, ...updates, updatedAt: new Date() } : item
        );
        this.notify();
    }

    async removeFromQueue(queueId) {
        const item = this.queue.find(q => q.id === queueId);
        if (item?.taskId) await postsService.deleteTask(item.taskId);
        this.queue = this.queue.filter(q => q.id !== queueId);
        this.notify();
    }

    clearAll() {
        this.queue = [];
        this.notify();
    }

    // ── Add items (delegates to QueueItemFactory) ──

    addToQueue(payload) {
        const dup = findRecentDuplicate(this, 'post');
        if (dup) {
            logInfo('[PostsQueue] PREVENTED DUPLICATE - returning existing ID', dup.id);
            return dup.id;
        }
        const item = createPostItem(payload);
        this.queue.unshift(item);
        this.notify();
        this.processPost(item.id, payload);
        return item.id;
    }

    addStoryToQueue(payload) {
        const dup = findRecentDuplicate(this, 'story');
        if (dup) {
            logInfo('[PostsQueue] Prevented duplicate story');
            return dup.id;
        }
        const item = createStoryItem(payload);
        this.queue.unshift(item);
        this.notify();
        this.processStory(item.id, payload);
        return item.id;
    }

    addDeleteToQueue(postId, postTitle) {
        const item = createDeleteItem(postId, postTitle);
        this.queue.unshift(item);
        this.notify();
        this.processDelete(item.id, postId);
        return item.id;
    }

    addEditToQueue(postId, payload) {
        const item = createEditItem(postId, payload);
        this.queue.unshift(item);
        this.notify();
        this.processEdit(item.id, postId, payload);
        return item.id;
    }

    // ── Processing (delegates to QueueProcessor) ──

    processPost(queueId, payload) { _processPost(this, queueId, payload); }
    processStory(queueId, payload) { _processStory(this, queueId, payload); }
    processDelete(queueId, postId) { _processDelete(this, queueId, postId); }
    processEdit(queueId, postId, payload) { _processEdit(this, queueId, postId, payload); }

    // ── Task tracking (delegates to TaskTracker) ──

    pollTaskStatus(queueId, taskId) { _pollTaskStatus(this, queueId, taskId); }
    handleSyncResponse(queueId, response) { _handleSyncResponse(this, queueId, response); }

    // ── Retry & Sync (delegates to QueueRetrySync) ──

    retryFailedPlatforms(queueId, failedPlatforms) { _retryFailedPlatforms(this, queueId, failedPlatforms); }
    retryPost(queueId) { _retryItem(this, queueId); }
    retryItem(queueId) { _retryItem(this, queueId); }
    syncHistory() { return _syncHistory(this); }
    clearCompleted() { return _clearCompleted(this); }
}

export const postsQueueManager = new PostsQueueManager();
