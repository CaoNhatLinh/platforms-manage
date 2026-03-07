/**
 * QueueStorage
 * Responsibility: localStorage persistence for the post queue.
 */
import { logInfo } from '../../utils/logger';

const STORAGE_KEY = 'postsQueue';
const MAX_STORAGE_ITEMS = 50;

export function loadFromStorage(manager) {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;

        const parsed = JSON.parse(saved);
        manager.queue = parsed.map(item => {
            if (item.status !== 'processing') return item;

            if (item.taskId) {
                // Will be polled by TaskTracker after manager finishes init
                return item;
            }

            return {
                ...item,
                status: 'failed',
                progress: 0,
                error: 'Interrupted (Browser reload or network issue)'
            };
        });
    } catch (e) {
        logInfo('[PostsQueue] Failed to load from storage', e);
    }
}

export function saveToStorage(manager) {
    try {
        const toSave = manager.queue
            .map(item => ({
                id: item.id,
                taskId: item.taskId,
                type: item.type,
                status: item.status,
                progress: item.progress,
                createdAt: item.createdAt,
                updatedAt: item.updatedAt,
                error: item.error,
                payload: {
                    ...item.payload,
                    formData: null
                },
                platformResults: item.platformResults,
                resultMeta: item.status === 'success' ? { success: true } : item.result
            }))
            .slice(-MAX_STORAGE_ITEMS);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
        logInfo('[PostsQueue] Failed to save to storage', e);
    }
}
