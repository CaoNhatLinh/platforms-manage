import { postsService } from '@/services/postsService';
import { storiesService } from '@/services/storiesService';
import { toast } from 'react-hot-toast';

const STORAGE_KEY = 'postsQueue';

class PostsQueueManager {
    constructor() {
        this.queue = [];
        this.subscribers = [];
        this.loadFromStorage();
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                this.queue = parsed.filter(item =>
                    item.status === 'failed' || item.status === 'error' || item.status === 'success'
                );
            }
        } catch (e) {
            console.warn('[PostsQueue] Failed to load from storage:', e);
        }
    }

    saveToStorage() {
        try {
            const toSave = this.queue.filter(item =>
                item.status === 'failed' || item.status === 'error' || item.status === 'success'
            );
            localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        } catch (e) {
            console.warn('[PostsQueue] Failed to save to storage:', e);
        }
    }

    subscribe(callback) {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(sub => sub !== callback);
        };
    }
    notify() {
        this.subscribers.forEach(callback => {
            callback(this.getQueue());
        });
        this.saveToStorage();
    }
    getQueue() {
        return {
            items: [...this.queue],
            activeCount: this.queue.filter(q => q.status === 'pending' || q.status === 'processing').length,
            successCount: this.queue.filter(q => q.status === 'success').length,
            failedCount: this.queue.filter(q => q.status === 'failed').length,
            totalCount: this.queue.length
        };
    }
    addToQueue(payload) {
        const queueItem = {
            id: Date.now() + Math.random(),
            type: 'post',
            payload,
            status: 'pending',
            progress: 0,
            createdAt: new Date(),
            error: null,
            result: null
        };
        this.queue.push(queueItem);
        this.notify();
        this.processPost(queueItem.id, payload);
        return queueItem.id;
    }
    addStoryToQueue(payload) {
        const queueItem = {
            id: Date.now() + Math.random(),
            type: 'story',
            payload: {
                ...payload,
                isStory: true
            },
            status: 'pending',
            progress: 0,
            createdAt: new Date(),
            error: null,
            result: null
        };
        this.queue.push(queueItem);
        this.notify();
        this.processStory(queueItem.id, payload);
        return queueItem.id;
    }
    async processStory(queueId, payload) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 10
            });
            const progressInterval = setInterval(() => {
                const item = this.queue.find(q => q.id === queueId);
                if (item && item.status === 'processing' && item.progress < 90) {
                    this.updateQueueItem(queueId, {
                        progress: Math.min(item.progress + 15, 90)
                    });
                }
            }, 1500);
            const response = await storiesService.publishStories(payload);
            clearInterval(progressInterval);
            if (response.success) {
                this.updateQueueItem(queueId, {
                    status: 'success',
                    progress: 100,
                    result: response
                });
                toast.success('Story published successfully!');
            } else {
                throw new Error(response.message || 'Some stories failed');
            }
        } catch (error) {
            console.error('[PostsQueue] Story Error:', error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: error.response?.data?.message || error.message || 'Failed to publish story'
            });
            toast.error('Story failed: ' + (error.response?.data?.message || error.message));
        }
    }
    async processPost(queueId, payload) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 10
            });
            const progressInterval = setInterval(() => {
                const item = this.queue.find(q => q.id === queueId);
                if (item && item.status === 'processing' && item.progress < 90) {
                    this.updateQueueItem(queueId, {
                        progress: Math.min(item.progress + 10, 90)
                    });
                }
            }, 2000);
            const response = await postsService.createPost(payload);
            clearInterval(progressInterval);
            this.updateQueueItem(queueId, {
                status: 'success',
                progress: 100,
                result: response
            });
            toast.success('Post published successfully!');
        } catch (error) {
            console.error('[PostsQueue] Error:', error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: error.response?.data?.message || error.message || 'Failed to post'
            });
            toast.error('Post failed: ' + (error.response?.data?.message || 'Unknown error'));
        }
    }
    updateQueueItem(queueId, updates) {
        this.queue = this.queue.map(item =>
            item.id === queueId
                ? { ...item, ...updates, updatedAt: new Date() }
                : item
        );
        this.notify();
    }
    removeFromQueue(queueId) {
        this.queue = this.queue.filter(item => item.id !== queueId);
        this.notify();
    }
    retryPost(queueId) {
        const item = this.queue.find(q => q.id === queueId);
        if (item && item.status === 'failed') {
            this.updateQueueItem(queueId, {
                status: 'pending',
                progress: 0,
                error: null
            });
            this.processPost(queueId, item.payload);
        }
    }

    retryItem(queueId) {
        const item = this.queue.find(q => String(q.id) === String(queueId));
        if (!item || (item.status !== 'failed' && item.status !== 'error')) {
            return;
        }

        this.updateQueueItem(queueId, {
            status: 'pending',
            progress: 0,
            error: null
        });
        if (item.type === 'story') {
            this.processStory(queueId, item.payload);
        } else if (item.type === 'delete') {
            this.processDelete(queueId, item.payload.postId);
        } else {
            this.processPost(queueId, item.payload);
        }
    }
    clearCompleted() {
        this.queue = this.queue.filter(item =>
            item.status !== 'success' && item.status !== 'failed'
        );
        this.notify();
    }
    clearAll() {
        this.queue = [];
        this.notify();
    }
    addDeleteToQueue(postId, postTitle) {
        const queueItem = {
            id: Date.now() + Math.random(),
            type: 'delete',
            payload: {
                postId,
                message: postTitle || 'Deleting post...',
                isDelete: true
            },
            status: 'pending',
            progress: 0,
            createdAt: new Date(),
            error: null,
            result: null
        };
        this.queue.push(queueItem);
        this.notify();
        this.processDelete(queueItem.id, postId);
        return queueItem.id;
    }
    async processDelete(queueId, postId) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 30
            });
            const { postsService } = await import('@/services/postsService');

            this.updateQueueItem(queueId, { progress: 60 });

            await postsService.deleteScheduledPost(postId);

            this.updateQueueItem(queueId, {
                status: 'success',
                progress: 100
            });
            toast.success('Post deleted successfully!');
        } catch (error) {
            console.error('[PostsQueue] Delete Error:', error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: error.response?.data?.message || error.message || 'Failed to delete'
            });
            toast.error('Delete failed: ' + (error.response?.data?.message || error.message));
        }
    }
}
export const postsQueueManager = new PostsQueueManager();