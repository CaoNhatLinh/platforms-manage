import { toast } from 'react-hot-toast';

import { PLATFORM_CONFIG } from '../constants/platformConfig';
import captionTemplateService from '../services/captionTemplateService';
import { mediaLibraryService } from '../services/mediaLibraryService';
import { postsQueueManager } from '../services/postsQueueManager';
import { logInfo } from './logger';

import { extractMediaEditMetadata, validateMediaDurations } from './mediaProcessor';

import { COMPLETED_STATUSES, PLATFORM_SUFFIX_PATTERN, USAGE_RECORD_DELAY_MS } from '../constants/handlerConstants';

const DEFAULT_REEL_TITLE = 'Bulk Reels';

const TIKTOK_ERROR_MAP = {
    'url_ownership_unverified': 'Video upload failed - domain not verified',
    'access_token_invalid': 'Please reconnect your TikTok account',
    'spam_risk_too_many_posts': 'Too many posts. Please wait before posting again',
    'video_file_too_large': 'Video exceeds TikTok\'s 287MB limit',
    'invalid_video_duration': 'Video duration must be between 3s and 10 minutes',
};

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

class ReelActionHandler {
    static async handleBulkPublish({ reels, selectedAccountIds, onPostCreated, onClose, reelsByTab, socialAccounts }) {
        let finalReelsToProcess = [];
        const formData = new FormData();
        let fileIndex = 0;

        if (reelsByTab && socialAccounts) {
            const baseIdMap = new Map();
            const platformAccountMap = {};
            Object.keys(PLATFORM_CONFIG).forEach(platform => {
                if (!PLATFORM_CONFIG[platform].supportsReel) return;

                platformAccountMap[platform] = (socialAccounts || []).filter(acc =>
                    selectedAccountIds.some(id => String(id) === String(acc.id)) &&
                    (acc.provider === platform || acc.provider.startsWith(`${platform}_`))
                );
            });

            const sourceTabs = ['original', ...Object.keys(platformAccountMap).filter(p => platformAccountMap[p].length > 0)];

            sourceTabs.forEach(tabKey => {
                const reels = reelsByTab[tabKey] || [];
                reels.forEach(item => {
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
                        const originalTabItem = (reelsByTab.original || []).find(o => stripPlatformSuffix(o.id) === stripPlatformSuffix(entry.baseItem.id));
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

                    const convertedEditData = pItem.editData ? extractMediaEditMetadata({ editData: pItem.editData }) : null;

                    const override = {
                        platform,
                        title: pItem.title,
                        content: pItem.caption || pItem.description || '',
                        isDraft: pStatus === 'draft',
                        editData: convertedEditData,
                        platformSpecific: platform === 'tiktok' ? { tiktok: pItem.tiktokOptions } : undefined
                    };

                    if (pScheduleTimes && pScheduleTimes.length > 0) {
                        override.scheduleTimes = pScheduleTimes.map(t => toISOString(t));
                    } else if (pStatus === 'schedule' && pScheduledAt) {
                        override.scheduledTime = new Date(pScheduledAt).toISOString();
                    }

                    platformOverrides.push(override);
                });

                let currentFileIndex = null;
                if (baseItem.file) {
                    currentFileIndex = fileIndex;
                    formData.append('files', baseItem.file, baseItem.file.name || `reel-${fileIndex}`);
                    fileIndex++;
                }

                const reelItem = {
                    clientId: generateClientId('reel'),
                    accountIds: uniqueAccountIds,
                    title: baseItem.title,
                    content: { text: baseItem.caption || baseItem.description || '' },
                    media: {
                        uploadIndex: currentFileIndex,
                        url: baseItem.file ? undefined : baseItem.url,
                        type: 'video',
                        editData: baseItem.editData ? extractMediaEditMetadata({ editData: baseItem.editData }) : null
                    },
                    isDraft: baseItem.status === 'draft',
                    platformOverrides,
                    platformSpecific: { type: 'reel' }
                };

                finalReelsToProcess.push(reelItem);
            });
        } else {
            finalReelsToProcess = reels.map(reel => {
                let currentFileIndex = null;
                if (reel.isLocal && reel.file) {
                    currentFileIndex = fileIndex;
                    formData.append('files', reel.file, reel.file.name);
                    fileIndex++;
                }
                const reelStatus = reel.status || reel.scheduleOption || 'publish';
                const reelScheduledAt = reel.scheduledAt || reel.scheduledTime;
                const reelScheduleTimes = reel.scheduleTimes;

                const reelItem = {
                    clientId: generateClientId('reel'),
                    accountIds: selectedAccountIds,
                    title: reel.title,
                    content: { text: reel.caption || reel.description || '' },
                    uploadIndex: currentFileIndex,
                    videoUrl: reel.isLocal ? undefined : reel.url,
                    isDraft: reelStatus === 'draft',
                    editData: reel.editData || null,
                    platformSpecific: {
                        tiktok: reel.tiktokOptions,
                        type: 'reel'
                    }
                };

                if (reelScheduleTimes && reelScheduleTimes.length > 0) {
                    reelItem.scheduleTimes = reelScheduleTimes.map(t => toISOString(t));
                } else if (reelStatus === 'schedule' && reelScheduledAt) {
                    reelItem.scheduledTime = new Date(reelScheduledAt).toISOString();
                }

                return reelItem;
            });
        }
        if (finalReelsToProcess.length === 0) {
            toast.error('No videos found for selected platforms. Please add videos to the Original tab or specific platform tabs.');
            return;
        }

        const hasIncompleteUploads = finalReelsToProcess.some(r => r.uploadIndex === null && !r.videoUrl);
        if (hasIncompleteUploads) {
            logInfo('[ReelHandler] Some items have no source URL or uploadIndex');
        }
        const hasInvalidReels = finalReelsToProcess.some(r => !r.title);
        if (hasInvalidReels) {
            toast.error('All videos must have a title');
            return;
        }
        if (!validateMediaDurations(reels, 'reel')) {
            return;
        }

        const usedMediaIds = [
            ...collectLibraryAssetIds(reels),
            ...(reelsByTab ? Object.values(reelsByTab).flatMap(collectLibraryAssetIds) : []),
        ];
        const usedCaptionIds = [];

        let queuePayload;
        if (fileIndex > 0) {
            formData.append('data', JSON.stringify({ reels: finalReelsToProcess }));
            queuePayload = {
                formData,
                isReel: true,
                type: 'reel',
                title: finalReelsToProcess[0]?.title || DEFAULT_REEL_TITLE,
                scheduledTime: finalReelsToProcess[0]?.scheduledTime,
                usedMediaIds,
                usedCaptionIds,
            };
        } else {
            queuePayload = {
                reels: finalReelsToProcess,
                isReel: true,
                type: 'reel',
                title: finalReelsToProcess[0]?.title || DEFAULT_REEL_TITLE,
                scheduledTime: finalReelsToProcess[0]?.scheduledTime,
                usedMediaIds,
                usedCaptionIds,
            };
        }

        const queueId = postsQueueManager.addToQueue(queuePayload);
        ReelActionHandler.subscribeToQueue(queueId, onPostCreated);

        toast.success('Reels added to queue! Check progress in header.');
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
                ReelActionHandler.recordUsageForReel(queueItem);
            }
            unsubscribe();
        });
    }

    static getTikTokFriendlyError(errorMessage, errorCode) {
        if (!errorMessage) return 'Unknown error';

        if (errorCode && TIKTOK_ERROR_MAP[errorCode]) {
            return TIKTOK_ERROR_MAP[errorCode];
        }

        for (const [key, value] of Object.entries(TIKTOK_ERROR_MAP)) {
            if (errorMessage.toLowerCase().includes(key.toLowerCase())) {
                return value;
            }
        }

        return errorMessage || 'Unknown error';
    }

    static recordUsageForReel(queueItem) {
        try {
            const { usedMediaIds = [], usedCaptionIds = [] } = queueItem.data || {};

            if (usedMediaIds.length === 0 && usedCaptionIds.length === 0) {
                return;
            }

            setTimeout(async () => {
                try {
                    const postId = queueItem.result?.id || queueItem.id;
                    const platform = 'tiktok';

                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, 'reel', platform);
                    }
                    for (const captionId of usedCaptionIds) {
                        await captionTemplateService.recordUsage(captionId);
                    }
                    logInfo('ReelAction', `Recorded usage for ${usedMediaIds.length} media assets and ${usedCaptionIds.length} caption templates in reel`);
                } catch (error) {
                    logInfo('Failed to record reel usage', error);
                }
            }, USAGE_RECORD_DELAY_MS);
        } catch (error) {
            logInfo('Error in recordUsageForReel', error);
        }
    }
}

export { ReelActionHandler };
