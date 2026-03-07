import { toast } from 'react-hot-toast';

import { PLATFORM_CONFIG } from '../constants/platformConfig';
import { mediaLibraryService } from '../services/mediaLibraryService';
import { postsQueueManager } from '../services/postsQueueManager';
import { logInfo } from './logger';

import { extractMediaEditMetadata } from './mediaProcessor';

import { COMPLETED_STATUSES, PLATFORM_SUFFIX_PATTERN, USAGE_RECORD_DELAY_MS } from '../constants/handlerConstants';

const generateClientId = (prefix) =>
    (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `${prefix}-${Date.now()}-${Math.random()}`;

const stripPlatformSuffix = (id) => String(id).replace(PLATFORM_SUFFIX_PATTERN, '');

const toISOString = (value) =>
    value instanceof Date ? value.toISOString() : new Date(value).toISOString();

const collectLibraryAssetIds = (items) => {
    if (!Array.isArray(items)) return [];
    return items
        .filter(item => item.id && !item.isLocal && item.file)
        .map(item => item.id);
};

class StoryActionHandler {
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

        const hasPlatformSpecificMedia = mediaByTab && Object.keys(mediaByTab).some(platform => 
            platform !== 'original' && (mediaByTab[platform] || []).length > 0
        );

        if (hasPlatformSpecificMedia && socialAccounts) {
            const baseIdMap = new Map();
            const platformAccountMap = {};
            Object.keys(PLATFORM_CONFIG).forEach(platform => {
                if (!PLATFORM_CONFIG[platform].supportsStory) return;

                platformAccountMap[platform] = (socialAccounts || []).filter(acc =>
                    selectedAccountIds.some(id => String(id) === String(acc.id)) &&
                    (acc.provider === platform || acc.provider.startsWith(`${platform}_`))
                );
            });

            const sourceTabs = ['original', ...Object.keys(platformAccountMap).filter(p => platformAccountMap[p].length > 0)];

            sourceTabs.forEach(tabKey => {
                const mediaItems = mediaByTab[tabKey] || [];
                mediaItems.forEach(item => {
                    const baseId = stripPlatformSuffix(item.id);

                    if (!baseIdMap.has(baseId)) {
                        baseIdMap.set(baseId, {
                            baseItem: item,
                            platformData: {},
                            accountIds: []
                        });
                    }

                    const entry = baseIdMap.get(baseId);

                    if (tabKey !== 'original') {
                        entry.platformData[tabKey] = item;
                        const platformAccounts = platformAccountMap[tabKey] || [];
                        entry.accountIds.push(...platformAccounts.map(a => a.id));
                    }
                });
            });

            Object.keys(platformAccountMap).forEach(platform => {
                const accounts = platformAccountMap[platform];
                if (accounts.length > 0 && accounts.some(acc => !Array.from(baseIdMap.values()).some(entry => entry.accountIds.includes(acc.id)))) {
                    baseIdMap.forEach(entry => {
                        const originalTabItem = (mediaByTab.original || []).find(o => stripPlatformSuffix(o.id) === stripPlatformSuffix(entry.baseItem.id));
                        if (originalTabItem) {
                            entry.accountIds.push(...accounts.map(a => a.id));
                            if (!entry.platformData[platform]) {
                                entry.platformData[platform] = originalTabItem;
                            }
                        }
                    });
                }
            });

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
                        override.scheduleTimes = pScheduleTimes.map(t => toISOString(t));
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
                    clientId: generateClientId('story'),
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
                    clientId: generateClientId('story'),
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

                if (itemScheduleTimes && itemScheduleTimes.length > 0) {
                    storyItem.scheduleTimes = itemScheduleTimes.map(t => toISOString(t));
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

        const hasIncomplete = finalStoriesToProcess.some(s =>
            s.media.every(m => m.uploadIndex === null && !m.url)
        );
        if (hasIncomplete) {
            logInfo('[StoryHandler] Some items have no source URL or uploadIndex');
        }

        const usedMediaIds = [
            ...collectLibraryAssetIds(media),
            ...(mediaByTab ? Object.values(mediaByTab).flatMap(collectLibraryAssetIds) : []),
        ];

        let queuePayload;
        if (fileIndex > 0) {
            formData.append('data', JSON.stringify({ stories: finalStoriesToProcess }));
            queuePayload = {
                formData,
                isStory: true,
                type: 'story',
                title: 'Bulk Stories',
                scheduledTime: finalStoriesToProcess[0]?.scheduledTime,
                usedMediaIds,
            };
        } else {
            queuePayload = {
                stories: finalStoriesToProcess,
                isStory: true,
                type: 'story',
                title: 'Bulk Stories',
                scheduledTime: finalStoriesToProcess[0]?.scheduledTime,
                usedMediaIds,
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
            if (!queueItem || !COMPLETED_STATUSES.includes(queueItem.status)) return;

            if (queueItem.status !== 'failed' && onPostCreated) {
                onPostCreated();
            }
            if (queueItem.status === 'success') {
                StoryActionHandler.recordUsageForStory(queueItem);
            }
            unsubscribe();
        });
    }

    static handlePost(state, actions) {
        const { onClose, onPostCreated } = actions;
        const {
            selectedAccountIds,
            originalData,
            scheduleTimes,
            socialAccounts
        } = state;

        const mediaByTab = state.mediaByTab || state.storyComposerState?.mediaByTab;
        const storyCaption = state.storyCaption || state.storyComposerState?.storyCaption || '';

        if (mediaByTab) {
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

    static recordUsageForStory(queueItem) {
        try {
            const { usedMediaIds = [] } = queueItem.data || {};

            if (usedMediaIds.length === 0) {
                return;
            }

            setTimeout(async () => {
                try {
                    const postId = queueItem.result?.id || queueItem.id;
                    const platform = 'instagram';

                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, 'story', platform);
                    }
                    logInfo('StoryAction', `Recorded usage for ${usedMediaIds.length} media assets in story`);
                } catch (error) {
                    logInfo('Failed to record story usage', error);
                }
            }, USAGE_RECORD_DELAY_MS);
        } catch (error) {
            logInfo('Error in recordUsageForStory', error);
        }
    }
}

export { StoryActionHandler };
export default StoryActionHandler;
