import { postsService } from '@/shared/services/postsService';
import { socketService } from '@/shared/services/socketService';
import { logInfo, logError } from '@/shared/utils/logger';

import { toast } from 'react-hot-toast';

const STORAGE_KEY = 'postsQueue';

class PostsQueueManager {
    constructor() {
        this.queue = [];
        this.subscribers = [];
        this.pollTimer = null;
        this._handledFinalResults = new Set(); // Track handled final results to prevent duplicates
        this._activeUpdates = new Set(); // Track active progress updates to prevent flickering
        this.loadFromStorage();
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                this.queue = parsed;

                // Nếu có các task đang xử lý, tự động resume polling/socket
                this.queue = parsed.map(item => {
                    if (item.status === 'processing') {
                        if (item.taskId) {
                            // Async Task: Resume polling
                            this.pollTaskStatus(item.id, item.taskId);
                            return item;
                        } else {
                            // Sync Task (Delete/Edit): Mark as failed if interrupted
                            return {
                                ...item,
                                status: 'failed',
                                progress: 0,
                                error: 'Interrupted (Browser reload or network issue)'
                            };
                        }
                    }
                    return item;
                });
            }
        } catch (e) {
            logInfo('[PostsQueue] Failed to load from storage', e);
        }
    }

    saveToStorage() {
        try {
            // Keep only relevant items and strip heavy/unserializable data
            const toSave = this.queue
                .map(item => ({
                    id: item.id,
                    taskId: item.taskId, // Quan trọng để resume polling
                    type: item.type,
                    status: item.status,
                    progress: item.progress,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt,
                    error: item.error,
                    // Keep essential payload but avoid duplicate heavy data
                    payload: {
                        ...item.payload,
                        formData: null // Ensure never serializing FormData
                    },
                    // Preserve platform results for retry logic
                    platformResults: item.platformResults,
                    // Strip heavy result details if successful, keep only meta
                    resultMeta: item.status === 'success' ? { success: true } : item.result
                }));

            // Limit storage to last 50 items to prevent QuotaExceededError
            const limitedSave = toSave.slice(-50);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(limitedSave));
        } catch (e) {
            logInfo('[PostsQueue] Failed to save to storage', e);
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
        // Sort: mới nhất ở đầu, cũ nhất ở cuối
        const sortedItems = [...this.queue].sort((a, b) => {
            const dateA = new Date(a.createdAt || 0);
            const dateB = new Date(b.createdAt || 0);
            return dateB - dateA;
        });

        return {
            items: sortedItems,
            activeCount: this.queue.filter(q => q.status === 'pending' || q.status === 'processing').length,
            successCount: this.queue.filter(q => q.status === 'success').length,
            failedCount: this.queue.filter(q => q.status === 'failed').length,
            totalCount: this.queue.length
        };
    }
    addToQueue(payload) {

        const now = Date.now();
        const recentDuplicate = this.queue.find(item => {
            if (item.type !== 'post') return false;
            const timeDiff = now - new Date(item.createdAt).getTime();
            return timeDiff < 1000;
        });

        if (recentDuplicate) {
            logInfo('[PostsQueue] PREVENTED DUPLICATE - returning existing ID', recentDuplicate.id);
            return recentDuplicate.id;
        }

        let storagePayload = { ...payload };
        if (payload.formData) {
            storagePayload = {
                ...payload,
                formData: null,
                _note: "Contains files, cannot persist in storage fully."
            };
        }

        const queueItem = {
            id: Date.now() + Math.random(),
            type: 'post',
            payload: storagePayload,
            _memoryPayload: payload,
            status: 'pending',
            progress: 0,
            taskType: 'create',
            itemType: payload.isReel ? 'reel' : 'feed',
            createdAt: new Date(),
            error: null,
            result: null
        };
        // Insert at beginning for immediate visibility (will be sorted anyway by getQueue)
        this.queue.unshift(queueItem);
        this.notify();
        this.processPost(queueItem.id, payload);
        return queueItem.id;
    }
    addStoryToQueue(payload) {
        const now = Date.now();
        const recentDuplicate = this.queue.find(item => {
            if (item.type !== 'story') return false;
            const timeDiff = now - new Date(item.createdAt).getTime();
            return timeDiff < 1000;
        });

        if (recentDuplicate) {
            logInfo('[PostsQueue] Prevented duplicate story (likely from React StrictMode)');
            return recentDuplicate.id;
        }


        let storagePayload = { ...payload };
        if (payload.formData) {
            storagePayload = {
                ...payload,
                formData: null,
                _note: "Contains files, cannot persist in storage fully."
            };
        }

        const queueItem = {
            id: Date.now() + Math.random(),
            type: 'story',
            payload: storagePayload, // Stored version
            _memoryPayload: payload,
            status: 'pending',
            progress: 0,
            taskType: 'create',
            itemType: 'stories',
            createdAt: new Date(),
            error: null,
            result: null
        };
        // Insert at beginning for immediate visibility (will be sorted anyway by getQueue)
        this.queue.unshift(queueItem);
        this.notify();
        this.processStory(queueItem.id, payload);
        return queueItem.id;
    }
    async processStory(queueId, payload) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 0
            });

            // Access correct payload data
            let dataToSend = payload;
            if (payload.formData && payload.formData instanceof FormData) {
                dataToSend = payload.formData;
            } else if (payload.formData === null) {
                const memoryItem = this.queue.find(q => q.id === queueId);
                if (memoryItem?._memoryPayload?.formData) {
                    dataToSend = memoryItem._memoryPayload.formData;
                }
            }

            const response = await postsService.createPost(dataToSend);

            // Support Async V2 Polling for Stories with robust taskId detection
            const taskId = this.findTaskId(response);

            if (taskId) {
                this.pollTaskStatus(queueId, taskId);
            } else if (response.success) {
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
            logError('PostsQueue', 'Story Error: ' + error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: error.response?.data?.message || error.message || 'Failed to publish story'
            });
            toast.error('Story failed: ' + (error.response?.data?.message || (error.message !== 'Story failed' ? error.message : 'Unknown error')));
        }
    }
    async processPost(queueId, payload) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 0 // Waiting for server update
            });

            let dataToSend = payload;
            if (payload.formData && payload.formData instanceof FormData) {
                dataToSend = payload.formData;
            } else if (payload.formData === null) {
                const memoryItem = this.queue.find(q => q.id === queueId);
                if (memoryItem?._memoryPayload?.formData) {
                    dataToSend = memoryItem._memoryPayload.formData;
                }
            }

            // Call API to create post - Now will receive taskId immediately
            const createResponse = await postsService.createPost(dataToSend);

            // Sử dụng helper tìm taskId linh hoạt
            const taskId = this.findTaskId(createResponse);

            if (taskId) {
                // BẮT ĐẦU POLLING/SOCKET THỰC TẾ
                this.pollTaskStatus(queueId, taskId);
            } else {
                // FALLBACK cho các API cũ (Sync) hoặc nếu Server không trả taskId
                this.handleSyncResponse(queueId, createResponse);
            }
        } catch (error) {
            logError('PostsQueue', 'Error starting post: ' + error);
            const errorMessage = this.parseErrorMessage(error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: errorMessage
            });
            toast.error('Post failed: ' + errorMessage);
        }
    }

    /**
     * Theo dõi trạng thái realtime qua Socket hoặc Polling fallback
     * Socket là kênh chính, Polling chỉ bật khi Socket không phản hồi
     */
    async pollTaskStatus(queueId, taskId) {
        // Lưu taskId để xử lý cleanup
        this.updateQueueItem(queueId, { taskId });

        // Clean up any previous final result handling for this task
        this._handledFinalResults = this._handledFinalResults || new Set();
        Array.from(this._handledFinalResults).forEach(key => {
            if (key.includes(`_${taskId}`)) {
                this._handledFinalResults.delete(key);
            }
        });

        // Clean up any active updates for this queue item
        this._activeUpdates = this._activeUpdates || new Set();
        Array.from(this._activeUpdates).forEach(key => {
            if (key.includes(`_${queueId}`)) {
                this._activeUpdates.delete(key);
            }
        });

        // 1. Kết nối Socket Realtime
        const userId = localStorage.getItem('fb_user_id') || 'guest';
        socketService.connect(userId);

        // Cờ đánh dấu Socket đã nhận được dữ liệu
        let socketResponded = false;
        let fallbackTimer = null;

        const cleanupSocket = socketService.onTaskProgress(taskId, (task) => {
            socketResponded = true;
            logInfo('PostsQueue', `SOCKET EVENT: ${taskId} Status: ${task.status} Progress: ${Math.floor((task.processedItems || 0) / (task.totalItems || 1) * 100)}%`);
            // Hủy polling fallback nếu Socket hoạt động
            if (this.pollTimer) {
                clearTimeout(this.pollTimer);
                this.pollTimer = null;
            }
            if (fallbackTimer) {
                clearTimeout(fallbackTimer);
                fallbackTimer = null;
            }
            this.calculateAndUpdateProgress(queueId, task, cleanupSocket);
        });

        // 2. Polling Fallback - CHỈ bật nếu Socket không phản hồi sau 2 giây (giảm từ 10s để test)
        const SOCKET_TIMEOUT = 2000; // DEBUG: Giảm từ 10000 xuống 2000ms
        const POLL_INTERVAL = 15000; // Tần suất thấp hơn vì chỉ là fallback
        let pollCount = 0;
        const MAX_POLLS = 50;

        const poll = async () => {
            // Nếu Socket đã hoạt động, không cần polling nữa
            if (socketResponded) {
                logInfo('PostsQueue', 'Socket is active, stopping polling fallback');
                return;
            }

            try {
                const task = await postsService.getTaskStatus(taskId);
                if (!task) return;

                logInfo('PostsQueue', `POLLING EVENT: ${taskId} Status: ${task.status} Progress: ${Math.floor((task.processedItems || 0) / (task.totalItems || 1) * 100)}%`);
                this.calculateAndUpdateProgress(queueId, task, cleanupSocket);

                if (['COMPLETED', 'FAILED', 'PARTIAL'].includes(task.status)) {
                    return;
                }

                if (pollCount < MAX_POLLS && !socketResponded) {
                    pollCount++;
                    this.pollTimer = setTimeout(poll, POLL_INTERVAL);
                }
            } catch (err) {
                logInfo('[PostsQueue] Polling error', err);
                if (!socketResponded) {
                    this.pollTimer = setTimeout(poll, POLL_INTERVAL * 2);
                }
            }
        };

        // Chờ 10 giây, nếu Socket không phản hồi thì mới bật Polling
        fallbackTimer = setTimeout(() => {
            if (!socketResponded) {
                logInfo('[PostsQueue] Socket timeout, enabling polling fallback');
                poll();
            }
        }, SOCKET_TIMEOUT);

  
    }

    calculateAndUpdateProgress(queueId, task, cleanupSocket) {
        const updateKey = `update_${queueId}`;
        if (this._activeUpdates.has(updateKey)) {
            logInfo('PostsQueue', 'Skipping concurrent update for: ' + queueId);
            return;
        }

        this._activeUpdates.add(updateKey);

        try {
            const currentItem = this.queue.find(q => q.id === queueId);
            const currentProgress = currentItem?.progress || 0;
            const currentStatus = currentItem?.status;

            const isFinalStatus = ['COMPLETED', 'FAILED', 'PARTIAL'].includes(task.status);
            let targetProgress = 0; // Default to 0
            if (task.totalItems > 0) {
                const processedCount = task.processedItems || 0;
                const calculatedProgress = Math.floor((processedCount / task.totalItems) * 100);
                if (isFinalStatus) {
                    targetProgress = calculatedProgress; // Allow 100% for final status
                } else {
                    targetProgress = Math.min(99, Math.max(0, calculatedProgress)); // Cap at 99% for running tasks
                }
            }
            if (['COMPLETED', 'FAILED', 'PARTIAL'].includes(task.status)) {
                targetProgress = 100; // Ensure final status always shows 100%
                if (cleanupSocket) cleanupSocket();
                if (this.pollTimer) clearTimeout(this.pollTimer);
            } else {
                targetProgress = Math.max(targetProgress, currentProgress);
            }
            if (isFinalStatus && currentStatus !== task.status?.toLowerCase()) {
                this.updateProgressDisplay(queueId, targetProgress, task);
            } else if (!isFinalStatus) {
                this.animateProgress(queueId, currentProgress, targetProgress, task);
            }
        } finally {
            this._activeUpdates.delete(updateKey);
        }
    }

    /**
     * Animate progress from current to target smoothly
     */
    animateProgress(queueId, fromProgress, toProgress, task) {
        if (fromProgress >= toProgress) {
            this.updateProgressDisplay(queueId, toProgress, task);
            return;
        }

        const duration = 1000; 
        const steps = 20; 
        const increment = (toProgress - fromProgress) / steps;
        const stepDuration = duration / steps;

        let currentStep = 0;
        const animate = () => {
            currentStep++;
            const newProgress = Math.min(toProgress, fromProgress + (increment * currentStep));

            this.updateProgressDisplay(queueId, Math.floor(newProgress), task);

            if (currentStep < steps && newProgress < toProgress) {
                setTimeout(animate, stepDuration);
            } else {
                this.updateProgressDisplay(queueId, toProgress, task);
            }
        };

        animate();
    }

    /**
     * Update progress display and status text
     */
    updateProgressDisplay(queueId, progress, task) {
        let statusText = 'Processing...';
        const results = task.results || [];
        const activeResults = results.filter(r => !['completed', 'failed'].includes(r.status));
        if (task.message) {
            statusText = task.message;
        } else if (activeResults.length > 0) {
            const messages = activeResults.reduce((acc, r) => {
                if (r.message) acc.push(r.message);
                return acc;
            }, []);
            if (messages.length > 0) {
                statusText = messages[0]; // Use first available message
            } else {
                const platforms = [...new Set(activeResults.map(r => r.platform))];
                let platformDisplay = platforms.length > 2
                    ? `${platforms.slice(0, 2).join(', ')}...`
                    : platforms.join(' & ');

                const isUploading = activeResults.some(r => r.status?.startsWith('media_uploading') || r.status?.startsWith('media_preparing'));
                const isPublishing = activeResults.some(r => r.status === 'platform_publishing');

                if (isUploading && isPublishing) {
                    statusText = `Processing on ${platformDisplay}...`;
                } else if (isUploading) {
                    statusText = `Uploading/Preparing for ${platformDisplay}...`;
                } else if (isPublishing) {
                    statusText = `Publishing to ${platformDisplay}...`;
                } else {
                    statusText = `Queueing for ${platformDisplay}...`;
                }
            }
        } else if (progress < 20) {
            statusText = 'Initializing task...';
        } else if (progress < 95) {
            const processedCount = task.processedItems || 0;
            statusText = `Processed ${processedCount}/${task.totalItems} items...`;
        } else {
            statusText = task.status === 'COMPLETED' ? 'Success!' : 'Finishing up...';
        }

        this.updateQueueItem(queueId, {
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

        // CRITICAL FIX: Prevent duplicate final result handling during animation
        // Only handle final result when progress reaches 100% AND task is actually completed
        const isFinalStatus = ['COMPLETED', 'FAILED', 'PARTIAL'].includes(task.status);
        if (progress === 100 && isFinalStatus) {
            // Use a flag to prevent multiple calls during animation
            const finalResultKey = `final_result_${queueId}_${task.id}`;
            if (!this._handledFinalResults?.has(finalResultKey)) {
                this._handledFinalResults = this._handledFinalResults || new Set();
                this._handledFinalResults.add(finalResultKey);
                this.handleFinalTaskResult(queueId, task);
            }
        }
    }

    /**
     * Helper để tìm taskId trong response (hỗ trợ nhiều kiểu bọc data)
     */
    findTaskId(response) {
        if (!response) return null;
        if (response.taskId) return response.taskId;
        if (response.data?.taskId) return response.data.taskId;
        if (response.data?.data?.taskId) return response.data.data.taskId;
        return null;
    }

    handleFinalTaskResult(queueId, task) {
        const platformResults = task.results || [];
        const successResults = platformResults.filter(r => r.success);
        const failedResults = platformResults.filter(r => !r.success);

        let status = 'success';
        if (task.status === 'FAILED' || (failedResults.length > 0 && successResults.length === 0)) {
            status = 'failed';
        } else if (failedResults.length > 0) {
            status = 'partial';
        }

        this.updateQueueItem(queueId, {
            status,
            progress: 100,
            platformResults,
            result: task
        });

        // Determine Action Verb (Published vs Scheduled)
        const item = this.queue.find(q => q.id === queueId);

        // Robust Scheduled Check: Deep scan payload for any scheduledTime
        const checkIsScheduled = (payload) => {
            if (!payload) return false;
            // 1. Top level
            if (payload.scheduledTime || payload.scheduledAt) return true;

            // 2. Arrays (posts/reels/stories)
            const collectionTypes = ['posts', 'reels', 'stories'];
            for (const type of collectionTypes) {
                if (Array.isArray(payload[type])) {
                    const hasSchedule = payload[type].some(p => {
                        // Check item level
                        if (p.scheduledTime || p.scheduledAt) return true;
                        // Check scheduleTimes array
                        if (p.scheduleTimes && p.scheduleTimes.length > 0) return true;
                        // Check Platform Overrides
                        if (Array.isArray(p.platformOverrides)) {
                            return p.platformOverrides.some(po => po.scheduledTime || po.scheduledAt);
                        }
                        return false;
                    });
                    if (hasSchedule) return true;
                }
            }
            return false;
        };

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

    handleSyncResponse(queueId, response) {
        // Logics cũ để xử lý phản hồi đồng bộ
        const platformResults = response?.data?.results || response?.results || [];

        if (platformResults.length > 0) {
            const successResults = platformResults.filter(r => r.success);
            const failedResults = platformResults.filter(r => !r.success);

            let status = 'success';
            if (failedResults.length > 0 && successResults.length === 0) status = 'failed';
            else if (failedResults.length > 0) status = 'partial';

            this.updateQueueItem(queueId, {
                status,
                progress: 100,
                platformResults,
                result: response
            });

            if (status !== 'failed') {
                window.dispatchEvent(new CustomEvent('postsUpdated'));
            }
        } else {
            // Nếu không có kết quả platform mà cũng không có taskId, có thể là lỗi hoặc logic không đồng bộ
            const isActuallySuccess = response?.success === true;

            this.updateQueueItem(queueId, {
                status: isActuallySuccess ? 'success' : 'failed',
                progress: 100,
                result: response,
                error: isActuallySuccess ? null : 'No results returned from server'
            });

            if (isActuallySuccess) {
                window.dispatchEvent(new CustomEvent('postsUpdated'));
            }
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

    async removeFromQueue(queueId) {
        const item = this.queue.find(q => q.id === queueId);
        if (item && item.taskId) {
            // Xóa luôn ở Server nếu có taskId
            await postsService.deleteTask(item.taskId);
        }
        this.queue = this.queue.filter(item => item.id !== queueId);
        this.notify();
    }

    async retryFailedPlatforms(queueId, failedPlatforms) {
        try {
            const item = this.queue.find(q => String(q.id) === String(queueId));
            if (!item) throw new Error('Item not found');

            this.updateQueueItem(queueId, {
                status: 'processing',
                progress: 0
            });

            // Determine correct server-side TYPE and DB ID
            let serverType = 'post';
            if (item.type === 'story') serverType = 'story';
            else if (item.itemType === 'reel' || item.payload.isReel) serverType = 'reel';

            // Find DB ID from previous results
            const successOrFailedResult = item.platformResults?.find(r => r.dbPostId);
            const dbPostId = successOrFailedResult?.dbPostId;

            if (!dbPostId) {
                // Fallback for Legacy/Active Session items:
                // If we don't have a DB ID (e.g. old item or sync error), but we have the memory payload,
                // we can treat this as a NEW creation request.
                if (item._memoryPayload) {
                    logInfo('[PostsQueueManager] Retry: No dbPostId found, falling back to creating new post using memory payload');

                    // We need to re-process it as if it's a new item.
                    // IMPORTANT: This won't be a "Retry" in terms of API, but a "Create".
                    // Ideally we should filter the accountIds to ONLY the failed ones, but `_memoryPayload` structure varies.
                    // For simplicity and safety, we rely on the user to Edit -> Post if they want partial.
                    // Or here, we just throw, but give a better message.

                    // Actually, user asked to "Fix".
                    // If I just call `retryItem` logic which calls `processPost`?
                    // `processPost` uses `_memoryPayload`.
                    // BUT `retryFailedPlatforms` is specific.

                    // Let's defer to manual retry via Edit.
                    throw new Error('This item is from an older version or session. Please click "Edit" and post again.');
                }

                throw new Error('Cannot retry (missing persistence ID). Please recreate the post.');
            }

            // Call V2 retry endpoint with postId and type
            const retryResponse = await postsService.retryPost({
                postId: dbPostId,
                failedAccountIds: failedPlatforms,
                type: serverType
            });

            const taskId = retryResponse?.data?.taskId || retryResponse?.taskId;

            if (taskId) {
                this.pollTaskStatus(queueId, taskId);
            } else {
                this.handleSyncResponse(queueId, retryResponse);
            }
        } catch (error) {
            logError('PostsQueue', 'Retry Error: ' + error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                progress: 0,
                error: error.response?.data?.message || error.message || 'Retry failed'
            });
            toast.error('Retry failed: ' + (error.response?.data?.message || error.message));
        }
    }

    retryPost(queueId) {
        // Legacy alias
        this.retryItem(queueId);
    }

    retryItem(queueId) {
        const item = this.queue.find(q => String(q.id) === String(queueId));
        if (!item || (item.status !== 'failed' && item.status !== 'error' && item.status !== 'partial')) {
            logInfo('[PostsQueue] Cannot retry - item not found or not in retryable state');
            return;
        }

        // Use _memoryPayload if available, fallback to payload
        const payloadToUse = item._memoryPayload || item.payload;

        if (!payloadToUse) {
            logError('PostsQueue', 'No payload available for retry');
            toast.error('Cannot retry: Data no longer available. Please create a new post.');
            return;
        }

        // 1. Prioritize Server-Side Retry (using PostID)
        // Check if we have a valid database ID from previous attempt
        const dbPostId = item.platformResults?.find(r => r.dbPostId)?.dbPostId ||
            item.result?.data?.results?.find(r => r.dbPostId)?.dbPostId ||
            item.result?.dbPostId;

        if (dbPostId) {
            logInfo('PostsQueue', 'Retrying via Server PostID: ' + dbPostId);

            // Determine which accounts to retry
            let failedPlatforms = [];
            if (item.platformResults && Array.isArray(item.platformResults)) {
                failedPlatforms = item.platformResults
                    .filter(r => !r.success)
                    .map(r => r.accountId);
            }

            // If no specific failures recorded (e.g. global crash), retry ALL original accounts
            if (failedPlatforms.length === 0) {
                failedPlatforms = payloadToUse.socialAccountIds || payloadToUse.targetAccountIds || [];
            }

            if (failedPlatforms.length > 0) {
                this.retryFailedPlatforms(queueId, failedPlatforms);
                return;
            }
        }

        // 2. Fallback: Client-Side Full Retry (Re-create new post)
        // Occurs if:
        // - No dbPostId (failed before saving)
        // - Legacy item
        logInfo('[PostsQueue] No persistence ID found, falling back to full re-creation');

        this.updateQueueItem(queueId, {
            status: 'pending',
            progress: 0,
            error: null
        });

        if (item.type === 'story') {
            this.processStory(queueId, payloadToUse);
        } else if (item.type === 'delete') {
            this.processDelete(queueId, item.payload.postId);
        } else if (item.type === 'edit') {
            this.processEdit(queueId, item.payload.postId, payloadToUse);
        } else {
            this.processPost(queueId, payloadToUse);
        }
    }

    async clearCompleted() {
        // Gọi API xóa hết lịch sử ở Server
        await postsService.clearHistory();

        this.queue = this.queue.filter(item =>
            item.status !== 'success' &&
            item.status !== 'failed' &&
            item.status !== 'partial' &&
            item.status !== 'error'
        );
        this.notify();
    }

    async syncHistory() {
        try {
            const response = await postsService.getTaskHistory();
            const history = response?.data || [];
            if (!Array.isArray(history)) return;

            let hasChanges = false;
            const currentQueue = [...this.queue];

            // Map for quick lookup of current items
            // We'll index by BOTH ID and TaskID to catch all duplicates
            const idMap = new Map();
            const taskIdMap = new Map();

            currentQueue.forEach(item => {
                idMap.set(item.id, item);
                if (item.taskId) taskIdMap.set(item.taskId, item);
            });

            const mergedQueue = [...currentQueue];

            history.forEach(serverTask => {
                // 1. Try to match existing item
                let existing = idMap.get(serverTask.id);
                if (!existing) {
                    existing = taskIdMap.get(serverTask.id);
                }

                // Convert Server Task to Queue Model
                const queueItemModel = {
                    id: serverTask.id, // Prefer Server ID
                    type: serverTask.type,
                    taskType: serverTask.type,
                    itemType: serverTask.itemType,
                    status: serverTask.status === 'PENDING' || serverTask.status === 'PROCESSING' ? 'processing' :
                        (serverTask.status === 'COMPLETED' ? 'success' : 'failed'),
                    statusText: serverTask.status === 'COMPLETED' ? 'Success' : 'Processing...',
                    progress: serverTask.status === 'COMPLETED' ? 100 : (serverTask.processedItems / serverTask.totalItems * 100),
                    createdAt: new Date(serverTask.createdAt),
                    updatedAt: new Date(serverTask.updatedAt),
                    error: serverTask.error,
                    result: null,
                    platformResults: serverTask.results,
                    taskId: serverTask.id, // Ensure taskId is set to Server ID
                    payload: serverTask.originalPayload || {},
                    _memoryPayload: existing?._memoryPayload || serverTask.originalPayload || {} // Preserve memory payload if available
                };

                // Refine Status Logic
                if (serverTask.status === 'FAILED') queueItemModel.status = 'failed';
                if (serverTask.failureCount > 0 && serverTask.successCount > 0) queueItemModel.status = 'partial';


                if (existing) {
                    // Item Exists - Merge & Update
                    // CRITICAL: If ID changed (Temp -> Server), we must replace in the array
                    if (existing.id !== serverTask.id) {
                        // Remove old temp item
                        const idx = mergedQueue.findIndex(q => q.id === existing.id);
                        if (idx !== -1) {
                            // Replace with Server-ID Item (preserving extra client props if needed)
                            mergedQueue[idx] = { ...existing, ...queueItemModel, id: serverTask.id };
                            hasChanges = true;
                        }
                    } else {
                        // ID match - Just update properties
                        const idx = mergedQueue.findIndex(q => q.id === existing.id);
                        if (idx !== -1) {
                            if (JSON.stringify(mergedQueue[idx].platformResults) !== JSON.stringify(queueItemModel.platformResults) ||
                                mergedQueue[idx].status !== queueItemModel.status) {
                                mergedQueue[idx] = { ...existing, ...queueItemModel };
                                hasChanges = true;
                            }
                        }
                    }
                } else {
                    // New History Item - Add to Queue
                    mergedQueue.push(queueItemModel);
                    hasChanges = true;
                }
            });

            if (hasChanges) {
                // Remove any "ghost" items that might have been duplicates in local state? 
                // (Optional, but let's trust the merge for now)

                // Re-sort
                mergedQueue.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

                this.queue = mergedQueue;
                this.notify();
            }

        } catch (error) {
            logInfo('[PostsQueueManager] History sync failed', error);
        }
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
            statusText: 'Waiting...',
            progress: 0,
            taskType: 'delete',
            itemType: 'schedule',
            createdAt: new Date(),
            error: null,
            result: null
        };
        // Insert at beginning for immediate visibility (will be sorted anyway by getQueue)
        this.queue.unshift(queueItem);
        this.notify();
        this.processDelete(queueItem.id, postId);
        return queueItem.id;
    }

    addEditToQueue(postId, payload) {
        const queueItem = {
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
        // Insert at beginning for immediate visibility (will be sorted anyway by getQueue)
        this.queue.unshift(queueItem);
        this.notify();
        this.processEdit(queueItem.id, postId, payload);
        return queueItem.id;
    }

    async processEdit(queueId, postId, payload) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                statusText: 'Updating...',
                progress: 30
            });

            // Check if full update (with formData) or simple reschedule
            if (payload.formData) {
                // Full update - send FormData with files, mediaUrls, platformSpecific
                const response = await postsService.updateScheduledPostFull(
                    postId,
                    payload.formData
                );

                this.updateQueueItem(queueId, {
                    status: 'success',
                    statusText: 'Updated!',
                    progress: 100,
                    result: response
                });
            } else {
                // Simple reschedule (legacy compatibility)
                const response = await postsService.updateSchedule(postId, payload.scheduledAt);

                this.updateQueueItem(queueId, {
                    status: 'success',
                    statusText: 'Updated!',
                    progress: 100,
                    result: response
                });
            }
        } catch (error) {
            logError('PostsQueue', 'Edit Error: ' + error);
            const errorMessage = this.parseErrorMessage(error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                statusText: 'Edit failed',
                progress: 0,
                error: errorMessage
            });
            toast.error('Edit failed: ' + errorMessage);
        }
    }

    async processDelete(queueId, postId) {
        try {
            this.updateQueueItem(queueId, {
                status: 'processing',
                statusText: 'Deleting...',
                progress: 30
            });

            this.updateQueueItem(queueId, { progress: 60 });

            await postsService.deleteScheduledPost(postId);

            this.updateQueueItem(queueId, {
                status: 'success',
                statusText: 'Deleted!',
                progress: 100
            });
            toast.success('Post deleted successfully!');
        } catch (error) {
            logError('PostsQueue', 'Delete Error: ' + error);
            const errorMessage = this.parseErrorMessage(error);
            this.updateQueueItem(queueId, {
                status: 'failed',
                statusText: 'Delete failed',
                progress: 0,
                error: errorMessage
            });
            toast.error('Delete failed: ' + errorMessage);
        }
    }

    parseErrorMessage(error) {
        let msg = error.response?.data?.message || error.message || 'Unknown error';

        // Try to parse if it's a JSON string (common with Facebook Graph errors passing through)
        if (typeof msg === 'string' && (msg.startsWith('{') || msg.startsWith('['))) {
            try {
                const parsed = JSON.parse(msg);
                if (parsed.MESSAGE) return parsed.MESSAGE; // Graph API format
                if (parsed.message) return parsed.message;
                if (parsed.error?.message) return parsed.error.message;
            } catch {
                // Not valid JSON, keep original
            }
        }
        return msg;
    }
}


export const postsQueueManager = new PostsQueueManager();
