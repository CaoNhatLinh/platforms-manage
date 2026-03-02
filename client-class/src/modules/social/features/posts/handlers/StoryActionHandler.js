import { toast } from 'react-hot-toast';
import { postsQueueManager } from '@/shared/services/postsQueueManager';
import { logInfo } from '@/shared/utils/logger';
import { extractMediaEditMetadata } from '../utils/mediaProcessor';
import { PLATFORM_CONFIG } from '@/shared/constants/platformConfig';
import { mediaLibraryService } from '@/shared/services/mediaLibraryService';

/**
 * StoryActionHandler - Handles bulk publishing of stories
 * 
 * Stories support:
 * - Multiple media items per story
 * - Per-platform customization via mediaByTab
 * - Per-item status (publish/draft/schedule)
 * - Schedule groups via scheduleTimes array
 */
export class StoryActionHandler {
    /**
     * Handles the bulk publishing of stories with mediaByTab support.
     * @param {Object} params - The parameters for publishing.
     * @param {Array} params.media - List of media items to publish as stories.
     * @param {Array} params.selectedAccountIds - Selected social account IDs.
     * @param {Function} params.onPostCreated - Callback on success.
     * @param {Function} params.onClose - Callback to close modal.
     * @param {Object} params.mediaByTab - Media organized by platform tab.
     * @param {Array} params.socialAccounts - All available social accounts.
     * @param {String} params.storyCaption - Optional caption/text overlay.
     * @returns {Promise<void>}
     */
    static async handleBulkPublish({
        media,
        selectedAccountIds,
        onPostCreated,
        onClose,
        mediaByTab,
        socialAccounts,
        storyCaption
    }) {
        let finalStoriesToProcess = [];
        const formData = new FormData();
        let fileIndex = 0;

        // Check if we have platform-specific media (excluding 'original')
        const hasPlatformSpecificMedia = mediaByTab && Object.keys(mediaByTab).some(platform => 
            platform !== 'original' && (mediaByTab[platform] || []).length > 0
        );

        if (hasPlatformSpecificMedia && socialAccounts) {
            const baseIdMap = new Map();

            // 1. Identify active platforms and their selected accounts
            const platformAccountMap = {};
            Object.keys(PLATFORM_CONFIG).forEach(platform => {
                if (!PLATFORM_CONFIG[platform].supportsStory) return;

                platformAccountMap[platform] = (socialAccounts || []).filter(acc =>
                    selectedAccountIds.some(id => String(id) === String(acc.id)) &&
                    (acc.provider === platform || acc.provider.startsWith(`${platform}_`))
                );
            });

            // 2. Build baseIdMap from UNION of all relevant tabs (Platforms with accounts + Original)
            const sourceTabs = ['original', ...Object.keys(platformAccountMap).filter(p => platformAccountMap[p].length > 0)];

            sourceTabs.forEach(tabKey => {
                const mediaItems = mediaByTab[tabKey] || [];
                mediaItems.forEach(item => {
                    const baseId = String(item.id).replace(/(_fb|_ig|_tk)$/, '');

                    if (!baseIdMap.has(baseId)) {
                        baseIdMap.set(baseId, {
                            baseItem: item, // This is the reference for the media file/URL
                            platformData: {},
                            accountIds: []
                        });
                    }

                    const entry = baseIdMap.get(baseId);

                    // If it's a platform tab, store it as primary platform data
                    if (tabKey !== 'original') {
                        entry.platformData[tabKey] = item;
                        // Add accounts for this platform to this media item
                        const platformAccounts = platformAccountMap[tabKey] || [];
                        entry.accountIds.push(...platformAccounts.map(a => a.id));
                    }
                });
            });

            // 3. Fallback: If accounts are selected for a platform but THAT platform tab was empty/stale, 
            // assign accounts to the items from 'original' tab.
            Object.keys(platformAccountMap).forEach(platform => {
                const accounts = platformAccountMap[platform];
                if (accounts.length > 0 && accounts.some(acc => !Array.from(baseIdMap.values()).some(entry => entry.accountIds.includes(acc.id)))) {
                    // This platform has accounts but NO media items assigned from its tab.
                    // Fallback: assign these accounts to all items found in 'original'
                    baseIdMap.forEach(entry => {
                        const originalTabItem = (mediaByTab.original || []).find(o => String(o.id).replace(/(_fb|_ig|_tk)$/, '') === String(entry.baseItem.id).replace(/(_fb|_ig|_tk)$/, ''));
                        if (originalTabItem) {
                            entry.accountIds.push(...accounts.map(a => a.id));
                            // Also ensure if no specific platform data exists, we have something
                            if (!entry.platformData[platform]) {
                                entry.platformData[platform] = originalTabItem;
                            }
                        }
                    });
                }
            });

            // 4. Transform into final payload format
            baseIdMap.forEach(({ baseItem, platformData, accountIds }) => {
                const platformOverrides = [];
                const uniqueAccountIds = [...new Set(accountIds)];

                if (uniqueAccountIds.length === 0) return;

                Object.keys(platformData).forEach(platform => {
                    const pItem = platformData[platform];
                    const pStatus = pItem.status || 'publish';
                    const pScheduledAt = pItem.scheduledAt;
                    const pScheduleTimes = pItem.scheduleTimes;

                    const override = {
                        platform,
                        content: pItem.caption || '',
                        isDraft: pStatus === 'draft',
                        editData: pItem.editData ? extractMediaEditMetadata({ editData: pItem.editData }) : null
                    };

                    if (pScheduleTimes && pScheduleTimes.length > 0) {
                        override.scheduleTimes = pScheduleTimes.map(t =>
                            t instanceof Date ? t.toISOString() : new Date(t).toISOString()
                        );
                    } else if (pStatus === 'schedule' && pScheduledAt) {
                        override.scheduledTime = new Date(pScheduledAt).toISOString();
                    }

                    platformOverrides.push(override);
                });

                let uploadIndex = null;
                if (baseItem.file) {
                    uploadIndex = fileIndex;
                    formData.append('files', baseItem.file, baseItem.file.name || `story-${fileIndex}`);
                    fileIndex++;
                }

                const storyItem = {
                    clientId: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `story-${Date.now()}-${Math.random()}`,
                    accountIds: uniqueAccountIds,
                    media: [{
                        uploadIndex,
                        url: baseItem.file ? undefined : baseItem.url,
                        type: baseItem.type || 'image',
                        editData: baseItem.editData ? extractMediaEditMetadata({ editData: baseItem.editData }) : null
                    }],
                    content: storyCaption || baseItem.caption || '',
                    isDraft: baseItem.status === 'draft',
                    platformOverrides: platformOverrides.length > 0 ? platformOverrides : undefined,
                    platformSpecific: { type: 'story' }
                };

                finalStoriesToProcess.push(storyItem);
            });
        } else {
            // Fallback: Legacy/Simple logic for single array of media
            finalStoriesToProcess = (media || []).map(item => {
                let uploadIndex = null;
                if (item.file) {
                    uploadIndex = fileIndex;
                    formData.append('files', item.file, item.file.name || `story-${fileIndex}`);
                    fileIndex++;
                }

                const itemStatus = item.status || 'publish';
                const itemScheduledAt = item.scheduledAt;
                const itemScheduleTimes = item.scheduleTimes;

                const storyItem = {
                    clientId: self.crypto?.randomUUID?.() || `story-${Date.now()}-${Math.random()}`,
                    accountIds: selectedAccountIds,
                    media: [{
                        uploadIndex,
                        url: item.file ? undefined : item.url,
                        type: item.type || 'image',
                        editData: item.editData ? extractMediaEditMetadata({ editData: item.editData }) : null
                    }],
                    content: storyCaption || item.caption || '',
                    isDraft: itemStatus === 'draft',
                    platformSpecific: { type: 'story' }
                };

                // Support scheduleTimes array for group schedule
                if (itemScheduleTimes && itemScheduleTimes.length > 0) {
                    storyItem.scheduleTimes = itemScheduleTimes.map(t =>
                        t instanceof Date ? t.toISOString() : new Date(t).toISOString()
                    );
                } else if (itemStatus === 'schedule' && itemScheduledAt) {
                    storyItem.scheduledTime = new Date(itemScheduledAt).toISOString();
                }

                return storyItem;
            });
        }

        if (finalStoriesToProcess.length === 0) {
            toast.error('No media found for selected platforms. Please add media to the Original tab or specific platform tabs.');
            return;
        }

        // Validation
        const hasIncomplete = finalStoriesToProcess.some(s =>
            s.media.every(m => m.uploadIndex === null && !m.url)
        );
        if (hasIncomplete) {
            logInfo('[StoryHandler] Some items have no source URL or uploadIndex');
        }

        // Collect library assets for usage tracking
        const usedMediaIds = [];

        // Collect from original media data
        if (media && Array.isArray(media)) {
            media.forEach(item => {
                // Check if this media uses library assets
                if (item.id && !item.isLocal && item.file) {
                    // This is a library asset
                    usedMediaIds.push(item.id);
                }
            });
        }

        // Collect from mediaByTab if available
        if (mediaByTab) {
            Object.values(mediaByTab).forEach(tabMedia => {
                if (Array.isArray(tabMedia)) {
                    tabMedia.forEach(item => {
                        if (item.id && !item.isLocal && item.file) {
                            usedMediaIds.push(item.id);
                        }
                    });
                }
            });
        }

        // Submit via Queue Manager
        let queuePayload;
        if (fileIndex > 0) {
            formData.append('data', JSON.stringify({ stories: finalStoriesToProcess }));
            queuePayload = {
                formData,
                isStory: true,
                type: 'story',
                title: 'Bulk Stories',
                scheduledTime: finalStoriesToProcess[0]?.scheduledTime,
                usedMediaIds // For usage tracking
            };
        } else {
            queuePayload = {
                stories: finalStoriesToProcess,
                isStory: true,
                type: 'story',
                title: 'Bulk Stories',
                scheduledTime: finalStoriesToProcess[0]?.scheduledTime,
                usedMediaIds // For usage tracking
            };
        }

        const queueId = postsQueueManager.addStoryToQueue(queuePayload);
        StoryActionHandler.subscribeToQueue(queueId, onPostCreated);

        toast.success('Stories added to queue! Check progress in header.');
        if (onClose) onClose();
    }

    static subscribeToQueue(queueId, onPostCreated) {
        const unsubscribe = postsQueueManager.subscribe((queue) => {
            const queueItem = (queue.items || []).find(item => item.id === queueId);
            if (queueItem && ['success', 'failed', 'partial'].includes(queueItem.status)) {
                if (queueItem.status !== 'failed' && onPostCreated) {
                    onPostCreated();
                }
                // Record usage for stories
                if (queueItem.status === 'success') {
                    StoryActionHandler.recordUsageForStory(queueItem);
                }
                unsubscribe();
            }
        });
    }

    // Handler for story post (called from PostActionHandler)
    static handlePost(state, actions) {
        const { onClose, onPostCreated } = actions;

        // Extract data from state
        const {
            selectedAccountIds,
            originalData,
            scheduleTimes,  // Only use scheduleTimes (array), not scheduleTime
            socialAccounts
        } = state;

        // Check if we have mediaByTab (new flow) or just media (legacy flow)
        const mediaByTab = state.mediaByTab || state.storyComposerState?.mediaByTab;
        const storyCaption = state.storyCaption || state.storyComposerState?.storyCaption || '';

        if (mediaByTab) {
            // New flow with platform tabs
            StoryActionHandler.handleBulkPublish({
                media: originalData?.media || [],
                selectedAccountIds,
                onPostCreated,
                onClose,
                mediaByTab,
                socialAccounts,
                storyCaption
            });
        } else {
            // Legacy flow - apply scheduleTimes to media items and use bulk publish
            const media = (originalData?.media || []).map(m => ({
                ...m,
                status: scheduleTimes?.length > 0 ? 'schedule' : (m.status || 'publish'),
                scheduleTimes: scheduleTimes || []
            }));

            StoryActionHandler.handleBulkPublish({
                media,
                selectedAccountIds,
                onPostCreated,
                onClose,
                storyCaption
            });
        }
    }

    /**
     * Record usage for media assets used in stories
     */
    static recordUsageForStory(queueItem) {
        try {
            // Get usage data from queue item data (stored during submission)
            const { usedMediaIds = [] } = queueItem.data || {};

            if (usedMediaIds.length === 0) {
                return; // No library assets used
            }

            // Record usage asynchronously (don't block UI)
            setTimeout(async () => {
                try {
                    const postId = queueItem.result?.id || queueItem.id;
                    const platform = 'instagram'; // Stories are primarily for Instagram

                    // Record media usage
                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, 'story', platform);
                    }

                    logInfo('StoryAction', `Recorded usage for ${usedMediaIds.length} media assets in story`);
                } catch (error) {
                    logInfo('Failed to record story usage', error);
                }
            }, 1000);

        } catch (error) {
            logInfo('Error in recordUsageForStory', error);
        }
    }
}

export default StoryActionHandler;
