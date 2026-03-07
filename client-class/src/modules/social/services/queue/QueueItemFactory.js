/**
 * QueueItemFactory
 * Responsibility: Creating queue items, dedup checks, payload resolution.
 */
import { logInfo } from '../../utils/logger';

const DUPLICATE_THRESHOLD_MS = 1000;

export function findRecentDuplicate(manager, type) {
    const now = Date.now();
    return manager.queue.find(item => {
        if (item.type !== type) return false;
        const timeDiff = now - new Date(item.createdAt).getTime();
        return timeDiff < DUPLICATE_THRESHOLD_MS;
    });
}

export function createStoragePayload(payload) {
    if (!payload.formData) return { ...payload };
    return { ...payload, formData: null };
}

export function resolveDataToSend(manager, payload, queueId) {
    if (payload.formData && payload.formData instanceof FormData) {
        return payload.formData;
    }

    if (payload.formData === null) {
        const memoryItem = manager.queue.find(q => q.id === queueId);
        if (memoryItem?._memoryPayload?.formData) {
            return memoryItem._memoryPayload.formData;
        }
    }

    return payload;
}

export function createPostItem(payload) {
    return {
        id: Date.now() + Math.random(),
        type: 'post',
        payload: createStoragePayload(payload),
        _memoryPayload: payload,
        status: 'pending',
        progress: 0,
        taskType: 'create',
        itemType: payload.isReel ? 'reel' : 'feed',
        createdAt: new Date(),
        error: null,
        result: null
    };
}

export function createStoryItem(payload) {
    return {
        id: Date.now() + Math.random(),
        type: 'story',
        payload: createStoragePayload(payload),
        _memoryPayload: payload,
        status: 'pending',
        progress: 0,
        taskType: 'create',
        itemType: 'stories',
        createdAt: new Date(),
        error: null,
        result: null
    };
}

export function createDeleteItem(postId, postTitle) {
    return {
        id: Date.now() + Math.random(),
        type: 'delete',
        payload: {
            postId,
            message: postTitle || 'Deleting post...',
            isDelete: true
        },
        status: 'pending',
        statusText: 'Waiting...',
        progress: 0,
        taskType: 'delete',
        itemType: 'schedule',
        createdAt: new Date(),
        error: null,
        result: null
    };
}

export function createEditItem(postId, payload) {
    return {
        id: Date.now() + Math.random(),
        type: 'edit',
        payload: {
            ...payload,
            postId,
            message: payload.content || payload.text || 'Updating post...',
            isEdit: true
        },
        status: 'pending',
        statusText: 'Waiting...',
        progress: 0,
        taskType: 'edit',
        itemType: 'schedule',
        createdAt: new Date(),
        error: null,
        result: null
    };
}
