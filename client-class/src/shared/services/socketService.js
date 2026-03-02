import { io } from 'socket.io-client';
import { logInfo, logError } from '@/shared/utils/logger';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Socket Service for Real-time Communication
 * 
 * CRITICAL: All event listeners MUST return an unsubscribe function
 * to prevent memory leaks in React components.
 * 
 * @example
 * class MyComponent extends React.Component {
 *   componentDidMount() {
 *     this.unsubscribe = socketService.onTaskProgress(taskId, (data) => {
 *       this.setState({ progress: data });
 *     });
 *   }
 *   
 *   componentWillUnmount() {
 *     if (this.unsubscribe) {
 *       this.unsubscribe();
 *     }
 *   }
 * }
 */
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
            reconnectionAttempts: 5,
            timeout: 10000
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
            logInfo('Socket', `Task progress: ${data?.id} Status: ${data?.status} Progress: ${Math.floor((data?.processedItems || 0) / (data?.totalItems || 1) * 100)}%`);
        });
    }

    joinTask(taskId) {
        if (!this.socket) {
            logInfo('Socket', `Cannot join task, socket not initialized`);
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
            if (data.id === taskId) {
                logInfo('Socket', `Task progress update: ${taskId} Status: ${data.status}`);
                callback(data);
            }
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

    /**
     * Lắng nghe sự kiện từ Cron Job khi scheduled post được đăng
     * Callback nhận object: { type, postId, platform, accountName, message, createdAt }
     */
    onScheduledPostUpdate(callback) {
        if (!this.socket) {
            logInfo('Socket', 'Cannot listen for scheduled updates, socket not initialized');
            return () => { };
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

    /**
     * Listen for approval:submitted events (post was submitted for approval)
     * @param {Function} callback - ({ postId, approvalStatus, userName, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalSubmitted(callback) {
        return this.on('approval:submitted', callback);
    }

    /**
     * Listen for approval:reviewed events (post was approved/rejected/revision_requested)
     * @param {Function} callback - ({ postId, action, approvalStatus, reviewerName, message, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalReviewed(callback) {
        return this.on('approval:reviewed', callback);
    }

    /**
     * Listen for approval:new_comment events (new comment in approval thread)
     * @param {Function} callback - ({ postId, comment, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalNewComment(callback) {
        return this.on('approval:new_comment', callback);
    }

    /**
     * Listen for approval:resubmitted events (post resubmitted after revision)
     * @param {Function} callback - ({ postId, approvalStatus, contentUpdated, userName, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalResubmitted(callback) {
        return this.on('approval:resubmitted', callback);
    }

    /**
     * Listen for notification:mention events (user was @mentioned)
     * @param {Function} callback - ({ type, postId, commentId, senderName, senderAvatar, message, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onMention(callback) {
        return this.on('notification:mention', callback);
    }

    /**
     * Listen for approval:comment_updated events (comment was edited)
     * @param {Function} callback - ({ postId, commentId, text, isEdited, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalCommentUpdated(callback) {
        return this.on('approval:comment_updated', callback);
    }

    /**
     * Listen for approval:comment_deleted events (comment was deleted)
     * @param {Function} callback - ({ postId, commentId, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onApprovalCommentDeleted(callback) {
        return this.on('approval:comment_deleted', callback);
    }

    /**
     * Listen for deadline reminder notifications
     * @param {Function} callback - ({ type, postId, deadline, hoursRemaining, urgencyLevel, message, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onDeadlineReminder(callback) {
        return this.on('notification:deadline_reminder', callback);
    }

    /**
     * Listen for deadline expired notifications
     * @param {Function} callback - ({ type, postId, deadline, hoursOverdue, escalatedAt, message, timestamp }) => void
     * @returns {Function} Unsubscribe function
     */
    onDeadlineExpired(callback) {
        return this.on('notification:deadline_expired', callback);
    }

    /**
     * Generic event listener with automatic cleanup
     * Returns unsubscribe function for React componentWillUnmount
     * 
     * @param {string} event - Event name
     * @param {Function} callback - Event handler
     * @returns {Function} - Unsubscribe function
     */
    on(event, callback) {
        if (!this.socket) {
            logInfo('Socket', `Cannot listen for ${event}, socket not initialized`);
            return () => { };
        }

        this.socket.on(event, callback);

        return () => {
            if (this.socket) {
                this.socket.off(event, callback);
            }
        };
    }

    /**
     * Remove specific event listener
     * 
     * @param {string} event - Event name
     * @param {Function} callback - Event handler to remove
     */
    off(event, callback) {
        if (this.socket) {
            this.socket.off(event, callback);
        }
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
