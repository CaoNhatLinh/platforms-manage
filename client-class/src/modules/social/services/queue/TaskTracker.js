/**
 * TaskTracker
 * Responsibility: Polling task status (socket + HTTP fallback),
 * progress animation, final-result handling.
 */
import { toast } from 'react-hot-toast';

import { postsService } from '../postsService';
import { socketService } from '../socketService';
import { logInfo } from '../../utils/logger';

const SOCKET_TIMEOUT_MS = 2000;
const POLL_INTERVAL_MS = 15000;
const MAX_POLL_ATTEMPTS = 50;
const ANIMATION_DURATION_MS = 1000;
const ANIMATION_STEPS = 20;
const FINAL_STATUSES = ['COMPLETED', 'FAILED', 'PARTIAL'];
const COLLECTION_TYPES = ['posts', 'reels', 'stories'];

// ── Poll / Socket bridge ──

export function pollTaskStatus(manager, queueId, taskId) {
    manager.updateQueueItem(queueId, { taskId });

    manager._handledFinalResults = manager._handledFinalResults || new Set();
    Array.from(manager._handledFinalResults).forEach(key => {
        if (key.includes(`_${taskId}`)) manager._handledFinalResults.delete(key);
    });

    manager._activeUpdates = manager._activeUpdates || new Set();
    Array.from(manager._activeUpdates).forEach(key => {
        if (key.includes(`_${queueId}`)) manager._activeUpdates.delete(key);
    });

    const userId = localStorage.getItem('fb_user_id') || 'guest';
    socketService.connect(userId);

    let socketResponded = false;
    let fallbackTimer = null;

    const cleanupSocket = socketService.onTaskProgress(taskId, (task) => {
        socketResponded = true;
        logInfo('PostsQueue', `SOCKET EVENT: ${taskId} Status: ${task.status} Progress: ${Math.floor((task.processedItems || 0) / (task.totalItems || 1) * 100)}%`);

        if (manager.pollTimer) {
            clearTimeout(manager.pollTimer);
            manager.pollTimer = null;
        }
        if (fallbackTimer) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
        }

        calculateAndUpdateProgress(manager, queueId, task, cleanupSocket);
    });

    let pollCount = 0;

    const poll = async () => {
        if (socketResponded) {
            logInfo('PostsQueue', 'Socket is active, stopping polling fallback');
            return;
        }

        try {
            const response = await postsService.getTaskStatus(taskId);
            const task = response?.data;
            if (!task) return;

            logInfo('PostsQueue', `POLLING EVENT: ${taskId} Status: ${task.status} Progress: ${Math.floor((task.processedItems || 0) / (task.totalItems || 1) * 100)}%`);
            calculateAndUpdateProgress(manager, queueId, task, cleanupSocket);

            if (FINAL_STATUSES.includes(task.status)) return;

            if (pollCount < MAX_POLL_ATTEMPTS && !socketResponded) {
                pollCount++;
                manager.pollTimer = setTimeout(poll, POLL_INTERVAL_MS);
            }
        } catch (err) {
            logInfo('[PostsQueue] Polling error', err);
            if (!socketResponded) {
                manager.pollTimer = setTimeout(poll, POLL_INTERVAL_MS * 2);
            }
        }
    };

    fallbackTimer = setTimeout(() => {
        if (!socketResponded) {
            logInfo('[PostsQueue] Socket timeout, enabling polling fallback');
            poll();
        }
    }, SOCKET_TIMEOUT_MS);
}

// ── Progress calculation ──

export function calculateAndUpdateProgress(manager, queueId, task, cleanupSocket) {
    const updateKey = `update_${queueId}`;
    if (manager._activeUpdates.has(updateKey)) {
        logInfo('PostsQueue', 'Skipping concurrent update for: ' + queueId);
        return;
    }

    manager._activeUpdates.add(updateKey);

    try {
        const currentItem = manager.queue.find(q => q.id === queueId);
        const currentProgress = currentItem?.progress || 0;
        const currentStatus = currentItem?.status;
        const isFinalStatus = FINAL_STATUSES.includes(task.status);

        let targetProgress = 0;
        if (task.totalItems > 0) {
            const processedCount = task.processedItems || 0;
            targetProgress = Math.max(0, Math.floor((processedCount / task.totalItems) * 100));
        }

        if (isFinalStatus) {
            targetProgress = 100;
            if (cleanupSocket) cleanupSocket();
            if (manager.pollTimer) clearTimeout(manager.pollTimer);
        } else {
            targetProgress = Math.max(targetProgress, currentProgress);
        }

        if (isFinalStatus && currentStatus !== task.status?.toLowerCase()) {
            updateProgressDisplay(manager, queueId, targetProgress, task);
        } else if (!isFinalStatus) {
            animateProgress(manager, queueId, currentProgress, targetProgress, task);
        }
    } finally {
        manager._activeUpdates.delete(updateKey);
    }
}

// ── Animation ──

export function animateProgress(manager, queueId, fromProgress, toProgress, task) {
    if (fromProgress >= toProgress) {
        updateProgressDisplay(manager, queueId, toProgress, task);
        return;
    }

    const increment = (toProgress - fromProgress) / ANIMATION_STEPS;
    const stepDuration = ANIMATION_DURATION_MS / ANIMATION_STEPS;
    let currentStep = 0;

    const animate = () => {
        currentStep++;
        const newProgress = Math.min(toProgress, fromProgress + (increment * currentStep));
        updateProgressDisplay(manager, queueId, Math.floor(newProgress), task);

        if (currentStep < ANIMATION_STEPS && newProgress < toProgress) {
            setTimeout(animate, stepDuration);
        } else {
            updateProgressDisplay(manager, queueId, toProgress, task);
        }
    };

    animate();
}

// ── Status text builder ──

export function buildStatusText(progress, task) {
    if (task.message) return task.message;

    const results = task.results || [];
    const activeResults = results.filter(r => !['completed', 'failed'].includes(r.status));

    if (activeResults.length > 0) {
        const messages = activeResults.reduce((acc, r) => {
            if (r.message) acc.push(r.message);
            return acc;
        }, []);

        if (messages.length > 0) return messages[0];

        const platforms = [...new Set(activeResults.map(r => r.platform))];
        const platformDisplay = platforms.length > 2
            ? `${platforms.slice(0, 2).join(', ')}...`
            : platforms.join(' & ');

        const isUploading = activeResults.some(r =>
            r.status?.startsWith('media_uploading') || r.status?.startsWith('media_preparing')
        );
        const isPublishing = activeResults.some(r => r.status === 'platform_publishing');

        if (isUploading && isPublishing) return `Processing on ${platformDisplay}...`;
        if (isUploading) return `Uploading/Preparing for ${platformDisplay}...`;
        if (isPublishing) return `Publishing to ${platformDisplay}...`;
        return `Processing for ${platformDisplay}...`;
    }

    const processedCount = task.processedItems || 0;
    const totalItems = task.totalItems || 1;

    switch (task.status) {
        case 'PENDING':
            return 'Waiting to start...';
        case 'PROCESSING':
        case 'processing':
            return `Processed ${processedCount}/${totalItems} items...`;
        case 'COMPLETED':
            return 'Success!';
        case 'FAILED':
            return 'Failed: ' + (task.error || 'Server error');
        case 'PARTIAL':
            return `Partial: ${task.successCount} successful, ${task.failureCount} failed`;
        default:
            return `Processing ${processedCount}/${totalItems} items...`;
    }
}

// ── Progress display update ──

export function updateProgressDisplay(manager, queueId, progress, task) {
    const statusText = buildStatusText(progress, task);

    manager.updateQueueItem(queueId, {
        status: task.status?.toLowerCase() || 'processing',
        progress,
        statusText,
        taskId: task.id,
        taskType: task.type,
        itemType: task.itemType,
        successCount: task.successCount,
        failureCount: task.failureCount,
        processedItems: task.processedItems,
        results: task.results
    });

    const isFinalStatus = FINAL_STATUSES.includes(task.status);
    if (progress !== 100 || !isFinalStatus) return;

    const finalResultKey = `final_result_${queueId}_${task.id}`;
    manager._handledFinalResults = manager._handledFinalResults || new Set();
    if (manager._handledFinalResults.has(finalResultKey)) return;

    manager._handledFinalResults.add(finalResultKey);
    handleFinalTaskResult(manager, queueId, task);
}

// ── Final result ──

export function handleFinalTaskResult(manager, queueId, task) {
    const platformResults = task.results || [];
    const successResults = platformResults.filter(r => r.success);
    const failedResults = platformResults.filter(r => !r.success);

    let status = 'success';
    if (task.status === 'FAILED' || (failedResults.length > 0 && successResults.length === 0)) {
        status = 'failed';
    } else if (failedResults.length > 0) {
        status = 'partial';
    }

    manager.updateQueueItem(queueId, {
        status,
        progress: 100,
        platformResults,
        result: task
    });

    const item = manager.queue.find(q => q.id === queueId);
    const isScheduled = checkIsScheduled(item?.payload) || checkIsScheduled(item?._memoryPayload);
    const actionVerb = isScheduled ? 'Scheduled' : 'Published';

    if (status === 'success') {
        toast.success(`${actionVerb} successfully!`);
        window.dispatchEvent(new CustomEvent('postsUpdated', { detail: { type: task.itemType } }));
    } else if (status === 'partial') {
        toast.success(`${actionVerb} with ${failedResults.length} errors.`);
        window.dispatchEvent(new CustomEvent('postsUpdated', { detail: { type: task.itemType, partial: true } }));
    } else {
        toast.error(`${actionVerb} failed`);
    }
}

// ── Sync (non-task) response ──

export function handleSyncResponse(manager, queueId, response) {
    const platformResults = response?.data?.results || response?.results || [];

    if (platformResults.length > 0) {
        const successResults = platformResults.filter(r => r.success);
        const failedResults = platformResults.filter(r => !r.success);

        let status = 'success';
        if (failedResults.length > 0 && successResults.length === 0) status = 'failed';
        else if (failedResults.length > 0) status = 'partial';

        manager.updateQueueItem(queueId, {
            status,
            progress: 100,
            platformResults,
            result: response
        });

        if (status !== 'failed') {
            window.dispatchEvent(new CustomEvent('postsUpdated'));
        }
        return;
    }

    const isActuallySuccess = response?.success === true;
    manager.updateQueueItem(queueId, {
        status: isActuallySuccess ? 'success' : 'failed',
        progress: 100,
        result: response,
        error: isActuallySuccess ? null : 'No results returned from server'
    });

    if (isActuallySuccess) {
        window.dispatchEvent(new CustomEvent('postsUpdated'));
    }
}

// ── Utility helpers ──

export function findTaskId(response) {
    if (!response) return null;
    return response.taskId || response.data?.taskId || response.data?.data?.taskId || null;
}

export function checkIsScheduled(payload) {
    if (!payload) return false;
    if (payload.scheduledTime || payload.scheduledAt) return true;

    for (const type of COLLECTION_TYPES) {
        if (!Array.isArray(payload[type])) continue;

        const hasSchedule = payload[type].some(p => {
            if (p.scheduledTime || p.scheduledAt) return true;
            if (p.scheduleTimes && p.scheduleTimes.length > 0) return true;
            if (Array.isArray(p.platformOverrides)) {
                return p.platformOverrides.some(po => po.scheduledTime || po.scheduledAt);
            }
            return false;
        });

        if (hasSchedule) return true;
    }

    return false;
}
