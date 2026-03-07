import { toast } from "react-hot-toast";

import captionTemplateService from "../services/captionTemplateService";
import { mediaLibraryService } from "../services/mediaLibraryService";
import { postsQueueManager } from "../services/postsQueueManager";
import { postsService } from "../services/postsService";
import { logError, logInfo } from "./logger";

import { validateMediaDurations } from "./mediaProcessor";
import { buildMultipartPostPayload } from "./payloadBuilder";
import { PostStateManager } from "./postStateManager";
import { validatePost, getFinalPlatformData } from "./postValidation";
import { StoryActionHandler } from "./storyActionHandler";
import { USAGE_RECORD_DELAY_MS } from "../constants/handlerConstants";
import { getAllPlatformIds, PLATFORM_CONFIG } from "../constants/platformConfig";

const SUPPORTED_PLATFORMS = getAllPlatformIds();
const FACEBOOK_PROVIDERS = PLATFORM_CONFIG.facebook.providerAliases;

const toISOString = (value) => {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string') return value;
    return new Date(value).toISOString();
};

const isFacebookAccount = (acc) => FACEBOOK_PROVIDERS.includes(acc.provider);

const PostActionHandler = {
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

            const scheduleTimeISO = scheduleTime ? toISOString(scheduleTime) : null;

            const accountsList = selectedAccounts || [];
            const platforms = accountsList.map(acc => acc.id);

            const hasFacebook = accountsList.some(isFacebookAccount);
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
            SUPPORTED_PLATFORMS.forEach(platform => {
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

    handleStandardPost: (state, actions) => {
        const { setPostingState, onClose, onPostCreated } = actions;

        const { formData, bulkRequest } = buildMultipartPostPayload(state);
        const itemInfo = bulkRequest.posts?.[0] || bulkRequest.reels?.[0] || bulkRequest.stories?.[0] || {};

        const postPayload = {
            ...bulkRequest,
            ...itemInfo,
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
            if (!queueItem) return;
            if (queueItem.status !== 'success' && queueItem.status !== 'failed') return;

            setPostingState(false);
            if (queueItem.status === 'success' && onPostCreated) {
                onPostCreated();
                PostActionHandler.recordUsageForPost(state, queueItem);
            }
            unsubscribe();
        });
    },

    recordUsageForPost: async (state, queueItem) => {
        try {
            const postId = queueItem.result?.id || queueItem.id;
            const postType = state.isReel ? 'reel' : (state.isStory ? 'story' : 'post');
            const platform = state.lockedPlatform || state.selectedAccounts?.[0]?.provider || 'facebook';

            const usedMediaIds = (state.originalData?.media || [])
                .filter(media => media.id && !media.isLocal)
                .map(media => media.id);

            const usedCaptionIds = state.selectedCaptionTemplates || [];

            setTimeout(async () => {
                try {
                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, postType, platform);
                    }
                    for (const captionId of usedCaptionIds) {
                        await captionTemplateService.recordUsage(captionId);
                    }
                    logInfo('PostAction', `Recorded usage for ${usedMediaIds.length} media assets and ${usedCaptionIds.length} caption templates`);
                } catch (error) {
                    logInfo('Failed to record usage', error);
                }
            }, USAGE_RECORD_DELAY_MS);
        } catch (error) {
            logInfo('Error in recordUsageForPost', error);
        }
    },
};

export { PostActionHandler };
