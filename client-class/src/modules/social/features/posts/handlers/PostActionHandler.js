
import { toast } from "react-hot-toast";
import { postsService } from "@/shared/services/postsService";
import { logError, logInfo } from '@/shared/utils/logger';
import { postsQueueManager } from "@/shared/services/postsQueueManager";
import { validatePost, getFinalPlatformData } from "../utils/postValidation";
import { validateMediaDurations } from "../utils/mediaProcessor";
import { buildMultipartPostPayload } from "../utils/payloadBuilder";
import { PostStateManager } from "../utils/postStateManager";
import { StoryActionHandler } from "./StoryActionHandler";
import { mediaLibraryService } from "@/shared/services/mediaLibraryService";
import { captionTemplateService } from "@/shared/services";

export const PostActionHandler = {
    /**
     * Main entry point for handling post submission
     */
    handlePost: async (state, actions) => {
        const {
            isReel,
            isStory,
            isEditMode,
            isPublished,
            editingPostId
        } = state;
        const {
            setPostingState,
            reelEditorRef
        } = actions;

        if ((isReel || isStory) && reelEditorRef.current?.handleBulkPublish) {
            const success = reelEditorRef.current.handleBulkPublish();
            if (success) {
                setPostingState(false);
                return;
            }
        }

        const validation = validatePost(state);
        if (!validation.valid) {
            toast.error(validation.error);
            setPostingState(false);
            return;
        }

        const contentType = isStory ? 'story' : (isReel ? 'reel' : 'post');
        if (!validateMediaDurations(state.originalData.media, contentType)) {
            setPostingState(false);
            return;
        }

        if (isEditMode && isPublished && editingPostId) {
            await PostActionHandler.handleEditPublishedPost(state, actions);
            return;
        }

        if (isEditMode && !isPublished && editingPostId) {
            await PostActionHandler.handleEditScheduledPost(state, actions);
            return;
        }

        if (isStory) {
            StoryActionHandler.handlePost(state, actions);
            return;
        }

        PostActionHandler.handleStandardPost(state, actions);
    },

    handleEditPublishedPost: async (state, actions) => {
        const { editingPostId } = state;
        const { setPostingState, onClose, onPostCreated } = actions;

        const platform = state.lockedPlatform || 'facebook';

        try {
            const platformData = getFinalPlatformData(state, platform);
            const newMessage = platformData.text || '';

            await postsService.updatePublishedPost(editingPostId, { message: newMessage });
            toast.success('Post updated successfully!');
            if (onPostCreated) onPostCreated();
            onClose();
        } catch (error) {
            logError('Error updating post', error);
            toast.error('Failed to update post: ' + (error.message || 'Unknown error'));
        } finally {
            setPostingState(false);
        }
    },

    handleEditScheduledPost: (state, actions) => {
        const { editingPostId, scheduleTime, selectedAccounts } = state;
        const { setPostingState, onClose, onPostCreated } = actions;

        try {
            setPostingState(true);

            const currentData = PostStateManager.getCurrentData(state);

            let scheduleTimeISO = null;
            if (scheduleTime) {
                scheduleTimeISO = scheduleTime instanceof Date
                    ? scheduleTime.toISOString()
                    : (typeof scheduleTime === 'string' ? scheduleTime : new Date(scheduleTime).toISOString());
            }

            const accountsList = selectedAccounts || [];
            const platforms = accountsList.map(acc => acc.id);

            const hasFacebook = accountsList.some(acc =>
                acc.provider === 'facebook_page' || acc.provider === 'facebook'
            );
            const updateMode = hasFacebook ? 'native' : 'local';

            const formData = new FormData();
            const mediaUrls = [];

            if (currentData?.media && currentData.media.length > 0) {
                currentData.media.forEach((mediaItem) => {
                    if (mediaItem.file && mediaItem.isLocal) {
                        formData.append('files', mediaItem.file);
                    } else if (mediaItem.url && !mediaItem.isLocal) {
                        mediaUrls.push(mediaItem.url);
                    }
                });
            }

            formData.append('content', currentData?.text || '');
            if (scheduleTimeISO) {
                formData.append('scheduledTime', scheduleTimeISO);
            }
            formData.append('platforms', JSON.stringify(platforms));
            formData.append('updateMode', updateMode);

            if (mediaUrls.length > 0) {
                formData.append('mediaUrls', JSON.stringify(mediaUrls));
            }

            const platformSpecific = {};
            ['facebook', 'instagram', 'google', 'tiktok'].forEach(platform => {
                const platformData = state[`${platform}Data`];
                if (platformData && Object.keys(platformData).length > 0) {
                    platformSpecific[platform] = platformData;
                }
            });

            if (Object.keys(platformSpecific).length > 0) {
                formData.append('platformSpecific', JSON.stringify(platformSpecific));
            }

            const updatePayload = {
                formData,
                content: currentData?.text || '',
                scheduledAt: scheduleTimeISO,
                platforms,
                isEdit: true
            };

            const queueId = postsQueueManager.addEditToQueue(editingPostId, updatePayload);
            PostActionHandler.subscribeToQueue(queueId, setPostingState, onPostCreated, state);
            toast.success('Update task started in background');
            onClose();
        } catch (error) {
            logError('Error starting update task', error);
            toast.error('Failed to start update: ' + error.message);
            setPostingState(false);
        }
    },
    },



    handleStandardPost: (state, actions) => {
        const { setPostingState, onClose, onPostCreated } = actions;

        const { formData, bulkRequest } = buildMultipartPostPayload(state);
        const itemInfo = bulkRequest.posts?.[0] || bulkRequest.reels?.[0] || bulkRequest.stories?.[0] || {};

        const postPayload = {
            ...bulkRequest, // This includes 'posts', 'reels', or 'stories' arrays
            ...itemInfo,    // This includes id, scheduledTime (at top level for queue display)
            isReel: state.isReel,
            isStory: state.isStory,
            formData,
        };

        const queueId = postsQueueManager.addToQueue(postPayload);

        PostActionHandler.subscribeToQueue(queueId, setPostingState, onPostCreated, state);

        toast.success(state.scheduleTime
            ? "Post scheduled and added to queue!"
            : "Post added to queue! Check header for status."
        );
        onClose();
    },

    subscribeToQueue: (queueId, setPostingState, onPostCreated, state) => {
        const unsubscribe = postsQueueManager.subscribe((queue) => {
            const queueItem = queue.items.find(item => item.id === queueId);
            if (queueItem && (queueItem.status === 'success' || queueItem.status === 'failed')) {
                setPostingState(false);
                if (queueItem.status === 'success' && onPostCreated) {
                    onPostCreated();

                    // Record usage for media assets and caption templates
                    PostActionHandler.recordUsageForPost(state, queueItem);
                }
                unsubscribe();
            }
        });
    },

    /**
     * Record usage for media assets and caption templates used in a post
     */
    recordUsageForPost: async (state, queueItem) => {
        try {
            // Get post ID from queue item
            const postId = queueItem.result?.id || queueItem.id;
            const postType = state.isReel ? 'reel' : (state.isStory ? 'story' : 'post');
            const platform = state.lockedPlatform || state.selectedAccounts?.[0]?.provider || 'facebook';

            // Collect media assets from library (not uploaded files)
            const usedMediaIds = [];
            if (state.originalData?.media) {
                state.originalData.media.forEach(media => {
                    if (media.id && !media.isLocal) { // Only record library assets
                        usedMediaIds.push(media.id);
                    }
                });
            }

            // Collect caption template IDs
            const usedCaptionIds = state.selectedCaptionTemplates || [];

            // Record usage asynchronously (don't block UI)
            setTimeout(async () => {
                try {
                    // Record media usage
                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, postType, platform);
                    }

                    // Record caption usage
                    for (const captionId of usedCaptionIds) {
                        await captionTemplateService.recordUsage(captionId);
                    }

                    logInfo('PostAction', `Recorded usage for ${usedMediaIds.length} media assets and ${usedCaptionIds.length} caption templates`);
                } catch (error) {
                    logInfo('Failed to record usage', error);
                    // Non-critical error, don't show to user
                }
            }, 1000); // Delay to ensure post is fully processed

        } catch (error) {
            logInfo('Error in recordUsageForPost', error);
        }
    }
};
