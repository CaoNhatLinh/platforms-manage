import { io } from 'socket.io-client';

import { logError, logInfo } from '../utils/logger';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const RECONNECTION_ATTEMPTS = 5;
const CONNECTION_TIMEOUT_MS = 10000;

class SocketService {
    constructor() {
        this.socket = null;
        this.userId = null;
        this.listeners = new Map();
        this.pendingJoins = [];
    }

    connect(userId) {
        if (this.socket?.connected && this.userId === userId) {
            logInfo('Socket', 'Already connected');
            return;
        }

        if (this.socket) {
            this.socket.disconnect();
        }

        this.userId = userId;
        logInfo('Socket', `Connecting to: ${SOCKET_URL}, userId: ${userId}`);

        this.socket = io(SOCKET_URL, {
            query: { userId },
            transports: ['websocket', 'polling'],
            reconnectionAttempts: RECONNECTION_ATTEMPTS,
            timeout: CONNECTION_TIMEOUT_MS
        });

        this.socket.on('connect', () => {
            logInfo('Socket', 'Connected successfully');
            this.pendingJoins.forEach(taskId => {
                logInfo('Socket', `Joining pending task: ${taskId}`);
                this.socket.emit('join_task', taskId);
            });
            this.pendingJoins = [];
        });

        this.socket.on('connect_error', (error) => {
            logError('Socket', `Connection error: ${error.message}`);
        });

        this.socket.on('disconnect', (reason) => {
            logInfo('Socket', `Disconnected: ${reason}`);
        });

        this.socket.on('task_progress', (data) => {
            const progress = Math.floor(
                (data?.processedItems || 0) / (data?.totalItems || 1) * 100
            );
            logInfo('Socket', `Task progress: ${data?.id} Status: ${data?.status} Progress: ${progress}%`);
        });
    }

    joinTask(taskId) {
        if (!this.socket) {
            logInfo('Socket', 'Cannot join task, socket not initialized');
            return;
        }

        if (this.socket.connected) {
            logInfo('Socket', `Joining task room: ${taskId}`);
            this.socket.emit('join_task', taskId);
        } else {
            logInfo('Socket', `Socket not ready, queueing join for: ${taskId}`);
            if (!this.pendingJoins.includes(taskId)) {
                this.pendingJoins.push(taskId);
            }
        }
    }

    leaveTask(taskId) {
        if (!this.socket) return;
        this.socket.emit('leave_task', taskId);
        this.listeners.delete(`task_progress:${taskId}`);
        this.pendingJoins = this.pendingJoins.filter(id => id !== taskId);
    }

    onTaskProgress(taskId, callback) {
        this.joinTask(taskId);

        const internalCallback = (data) => {
            if (data.id !== taskId) return;
            logInfo('Socket', `Task progress update: ${taskId} Status: ${data.status}`);
            callback(data);
        };

        if (this.socket) {
            this.socket.on('task_progress', internalCallback);
            this.listeners.set(`task_progress:${taskId}`, internalCallback);
        }

        return () => {
            if (this.socket) {
                this.socket.off('task_progress', internalCallback);
            }
            this.leaveTask(taskId);
        };
    }

    onScheduledPostUpdate(callback) {
        if (!this.socket) {
            logInfo('Socket', 'Cannot listen for scheduled updates, socket not initialized');
            return () => {};
        }

        const handler = (data) => {
            logInfo('Socket', `Scheduled post update: ${JSON.stringify(data)}`);
            callback(data);
        };

        this.socket.on('scheduled_post_update', handler);

        return () => {
            if (this.socket) {
                this.socket.off('scheduled_post_update', handler);
            }
        };
    }

    onApprovalSubmitted(callback) {
        return this.on('approval:submitted', callback);
    }

    onApprovalReviewed(callback) {
        return this.on('approval:reviewed', callback);
    }

    onApprovalNewComment(callback) {
        return this.on('approval:new_comment', callback);
    }

    onApprovalResubmitted(callback) {
        return this.on('approval:resubmitted', callback);
    }

    onMention(callback) {
        return this.on('notification:mention', callback);
    }

    onApprovalCommentUpdated(callback) {
        return this.on('approval:comment_updated', callback);
    }

    onApprovalCommentDeleted(callback) {
        return this.on('approval:comment_deleted', callback);
    }

    onDeadlineReminder(callback) {
        return this.on('notification:deadline_reminder', callback);
    }

    onDeadlineExpired(callback) {
        return this.on('notification:deadline_expired', callback);
    }

    on(event, callback) {
        if (!this.socket) {
            logInfo('Socket', `Cannot listen for ${event}, socket not initialized`);
            return () => {};
        }

        this.socket.on(event, callback);

        return () => {
            if (this.socket) {
                this.socket.off(event, callback);
            }
        };
    }

    off(event, callback) {
        if (!this.socket) return;
        this.socket.off(event, callback);
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.pendingJoins = [];
        this.listeners.clear();
    }
}

export const socketService = new SocketService();
