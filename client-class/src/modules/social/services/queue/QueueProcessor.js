/**
 * QueueProcessor
 * Responsibility: Executing post/story/delete/edit operations against the API.
 */
import { toast } from 'react-hot-toast';

import { postsService } from '../postsService';
import { logError } from '../../utils/logger';
import { resolveDataToSend } from './QueueItemFactory';
import { findTaskId, handleSyncResponse } from './TaskTracker';

export async function processPost(manager, queueId, payload) {
    try {
        manager.updateQueueItem(queueId, { status: 'processing', progress: 0 });

        const dataToSend = resolveDataToSend(manager, payload, queueId);
        const createResponse = await postsService.createPost(dataToSend);
        const taskId = findTaskId(createResponse);

        if (taskId) {
            manager.pollTaskStatus(queueId, taskId);
        } else {
            handleSyncResponse(manager, queueId, createResponse);
        }
    } catch (error) {
        logError('PostsQueue', 'Error starting post: ' + error);
        const errorMessage = parseErrorMessage(error);
        manager.updateQueueItem(queueId, {
            status: 'failed',
            progress: 0,
            error: errorMessage
        });
        toast.error('Post failed: ' + errorMessage);
    }
}

export async function processStory(manager, queueId, payload) {
    try {
        manager.updateQueueItem(queueId, { status: 'processing', progress: 0 });

        const dataToSend = resolveDataToSend(manager, payload, queueId);
        const response = await postsService.createPost(dataToSend);
        const taskId = findTaskId(response);

        if (taskId) {
            manager.pollTaskStatus(queueId, taskId);
            return;
        }

        if (response.success) {
            manager.updateQueueItem(queueId, {
                status: 'success',
                progress: 100,
                result: response
            });
            toast.success('Story published successfully!');
            return;
        }

        throw new Error(response.message || 'Some stories failed');
    } catch (error) {
        logError('PostsQueue', 'Story Error: ' + error);
        manager.updateQueueItem(queueId, {
            status: 'failed',
            progress: 0,
            error: error.response?.data?.message || error.message || 'Failed to publish story'
        });
        toast.error('Story failed: ' + (error.response?.data?.message || (error.message !== 'Story failed' ? error.message : 'Unknown error')));
    }
}

export async function processDelete(manager, queueId, postId) {
    try {
        manager.updateQueueItem(queueId, {
            status: 'processing',
            statusText: 'Deleting...',
            progress: 30
        });

        manager.updateQueueItem(queueId, { progress: 60 });

        await postsService.deleteScheduledPost(postId);

        manager.updateQueueItem(queueId, {
            status: 'success',
            statusText: 'Deleted!',
            progress: 100
        });
        toast.success('Post deleted successfully!');
    } catch (error) {
        logError('PostsQueue', 'Delete Error: ' + error);
        const errorMessage = parseErrorMessage(error);
        manager.updateQueueItem(queueId, {
            status: 'failed',
            statusText: 'Delete failed',
            progress: 0,
            error: errorMessage
        });
        toast.error('Delete failed: ' + errorMessage);
    }
}

export async function processEdit(manager, queueId, postId, payload) {
    try {
        manager.updateQueueItem(queueId, {
            status: 'processing',
            statusText: 'Updating...',
            progress: 30
        });

        if (payload.formData) {
            const response = await postsService.updateScheduledPostFull(postId, payload.formData);
            manager.updateQueueItem(queueId, {
                status: 'success',
                statusText: 'Updated!',
                progress: 100,
                result: response
            });
            return;
        }

        const response = await postsService.updateSchedule(postId, payload.scheduledAt);
        manager.updateQueueItem(queueId, {
            status: 'success',
            statusText: 'Updated!',
            progress: 100,
            result: response
        });
    } catch (error) {
        logError('PostsQueue', 'Edit Error: ' + error);
        const errorMessage = parseErrorMessage(error);
        manager.updateQueueItem(queueId, {
            status: 'failed',
            statusText: 'Edit failed',
            progress: 0,
            error: errorMessage
        });
        toast.error('Edit failed: ' + errorMessage);
    }
}

export function parseErrorMessage(error) {
    const msg = error.response?.data?.message || error.message || 'Unknown error';

    if (typeof msg !== 'string' || (!msg.startsWith('{') && !msg.startsWith('['))) {
        return msg;
    }

    try {
        const parsed = JSON.parse(msg);
        return parsed.MESSAGE || parsed.message || parsed.error?.message || msg;
    } catch {
        return msg;
    }
}
