import { toast } from 'react-hot-toast';
import { postsQueueManager } from '@/shared/services/postsQueueManager';
import { logInfo } from '@/shared/utils/logger';
import { validateMediaDurations, extractMediaEditMetadata } from '../utils/mediaProcessor';
import { PLATFORM_CONFIG } from '@/shared/constants/platformConfig';
import { mediaLibraryService } from '@/shared/services/mediaLibraryService';
import { captionTemplateService } from '@/shared/services';

export class ReelActionHandler {
    /**
     * Handles the bulk publishing of reels.
     * @param {Object} params - The parameters for publishing.
     * @param {Array} params.reels - List of reels to publish.
     * @param {Array} params.selectedAccountIds - Selected social account IDs.
     * @param {Function} params.onPostCreated - Callback on success.
     * @param {Function} params.onClose - Callback to close modal.
     * @returns {Promise<void>}
     */
    static async handleBulkPublish({ reels, selectedAccountIds, onPostCreated, onClose, reelsByTab, socialAccounts }) {
        let finalReelsToProcess = [];
        const formData = new FormData();
        let fileIndex = 0;

        // Check if we have platform-specific reels (excluding 'original')

        if (reelsByTab && socialAccounts) {
            const baseIdMap = new Map();

            // 1. Identify active platforms and their selected accounts
            const platformAccountMap = {};
            Object.keys(PLATFORM_CONFIG).forEach(platform => {
                if (!PLATFORM_CONFIG[platform].supportsReel) return;

                platformAccountMap[platform] = (socialAccounts || []).filter(acc =>
                    selectedAccountIds.some(id => String(id) === String(acc.id)) &&
                    (acc.provider === platform || acc.provider.startsWith(`${platform}_`))
                );
            });

            // 2. Build baseIdMap from UNION of all relevant tabs (Platforms with accounts + Original)
            const sourceTabs = ['original', ...Object.keys(platformAccountMap).filter(p => platformAccountMap[p].length > 0)];

            sourceTabs.forEach(tabKey => {
                const reels = reelsByTab[tabKey] || [];
                reels.forEach(item => {
                    const baseId = String(item.id).replace(/(_fb|_ig|_tk)$/, '');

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

            // 3. Fallback: If accounts are selected for a platform but THAT platform tab was empty/stale, 
            // assign accounts to the items from 'original' tab.
            Object.keys(platformAccountMap).forEach(platform => {
                const accounts = platformAccountMap[platform];
                if (accounts.length > 0 && accounts.some(acc => !Array.from(baseIdMap.values()).some(entry => entry.accountIds.includes(acc.id)))) {
                    baseIdMap.forEach(entry => {
                        const originalTabItem = (reelsByTab.original || []).find(o => String(o.id).replace(/(_fb|_ig|_tk)$/, '') === String(entry.baseItem.id).replace(/(_fb|_ig|_tk)$/, ''));
                        if (originalTabItem) {
                            entry.accountIds.push(...accounts.map(a => a.id));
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
                        override.scheduleTimes = pScheduleTimes.map(t =>
                            t instanceof Date ? t.toISOString() : new Date(t).toISOString()
                        );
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
                    clientId: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `reel-${Date.now()}-${Math.random()}`,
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
            // Fallback: Legacy/Simple logic for single array of reels
            finalReelsToProcess = reels.map(reel => {
                let currentFileIndex = null;
                if (reel.isLocal && reel.file) {
                    currentFileIndex = fileIndex;
                    formData.append('files', reel.file, reel.file.name);
                    fileIndex++;
                }
                // ✅ FIX: Use correct field names (status, scheduledAt, caption)
                const reelStatus = reel.status || reel.scheduleOption || 'publish';
                const reelScheduledAt = reel.scheduledAt || reel.scheduledTime;
                const reelScheduleTimes = reel.scheduleTimes;

                const reelItem = {
                    clientId: self.crypto?.randomUUID?.() || `reel-${Date.now()}-${Math.random()}`,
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

                // Support scheduleTimes array for group schedule
                if (reelScheduleTimes && reelScheduleTimes.length > 0) {
                    reelItem.scheduleTimes = reelScheduleTimes.map(t =>
                        t instanceof Date ? t.toISOString() : new Date(t).toISOString()
                    );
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

        // 1. Validation (on flattened list for safety)
        const hasIncompleteUploads = finalReelsToProcess.some(r => r.uploadIndex === null && !r.videoUrl);
        if (hasIncompleteUploads) {
            logInfo('[ReelHandler] Some items have no source URL or uploadIndex');
        }
        const hasInvalidReels = finalReelsToProcess.some(r => !r.title);
        if (hasInvalidReels) {
            toast.error('All videos must have a title');
            return;
        }
        // Duration validation (using original reels array for duration check if possible, or mapping back)
        if (!validateMediaDurations(reels, 'reel')) {
            return;
        }

        // Collect library assets for usage tracking
        const usedMediaIds = [];
        const usedCaptionIds = [];

        // Collect from original reels data
        if (reels && Array.isArray(reels)) {
            reels.forEach(reel => {
                // Check if this reel uses library assets
                if (reel.id && !reel.isLocal && reel.file) {
                    // This is a library asset
                    usedMediaIds.push(reel.id);
                }
                // Reels typically don't use caption templates
            });
        }

        // Collect from reelsByTab if available
        if (reelsByTab) {
            Object.values(reelsByTab).forEach(tabReels => {
                if (Array.isArray(tabReels)) {
                    tabReels.forEach(reel => {
                        if (reel.id && !reel.isLocal && reel.file) {
                            usedMediaIds.push(reel.id);
                        }
                    });
                }
            });
        }

        // 2. Submission via Queue Manager (to enable progress tracking/webhooks-like behavior)
        let queuePayload;
        if (fileIndex > 0) {
            formData.append('data', JSON.stringify({ reels: finalReelsToProcess }));
            queuePayload = {
                formData,
                isReel: true,
                type: 'reel',
                title: finalReelsToProcess[0]?.title || 'Bulk Reels',
                scheduledTime: finalReelsToProcess[0]?.scheduledTime,
                usedMediaIds, // For usage tracking
                usedCaptionIds // For usage tracking
            };
        } else {
            queuePayload = {
                reels: finalReelsToProcess,
                isReel: true,
                type: 'reel',
                title: finalReelsToProcess[0]?.title || 'Bulk Reels',
                scheduledTime: finalReelsToProcess[0]?.scheduledTime,
                usedMediaIds, // For usage tracking
                usedCaptionIds // For usage tracking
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
            if (queueItem && ['success', 'failed', 'partial'].includes(queueItem.status)) {
                if (queueItem.status !== 'failed' && onPostCreated) {
                    onPostCreated();
                }
                // Record usage for reels
                if (queueItem.status === 'success') {
                    ReelActionHandler.recordUsageForReel(queueItem);
                }
                unsubscribe();
            }
        });
    }

    static getTikTokFriendlyError(errorMessage, errorCode) {
        if (!errorMessage) return 'Unknown error';

        const tiktokErrors = {
            'url_ownership_unverified': 'Video upload failed - domain not verified',
            'access_token_invalid': 'Please reconnect your TikTok account',
            'spam_risk_too_many_posts': 'Too many posts. Please wait before posting again',
            'video_file_too_large': 'Video exceeds TikTok\'s 287MB limit',
            'invalid_video_duration': 'Video duration must be between 3s and 10 minutes'
        };

        if (errorCode && tiktokErrors[errorCode]) {
            return tiktokErrors[errorCode];
        }

        for (const [key, value] of Object.entries(tiktokErrors)) {
            if (errorMessage.toLowerCase().includes(key.toLowerCase())) {
                return value;
            }
        }

        return errorMessage || 'Unknown error';
    }

    /**
     * Record usage for media assets and caption templates used in reels
     */
    static recordUsageForReel(queueItem) {
        try {
            // Get usage data from queue item data (stored during submission)
            const { usedMediaIds = [], usedCaptionIds = [] } = queueItem.data || {};

            if (usedMediaIds.length === 0 && usedCaptionIds.length === 0) {
                return; // No library assets used
            }

            // Record usage asynchronously (don't block UI)
            setTimeout(async () => {
                try {
                    const postId = queueItem.result?.id || queueItem.id;
                    const platform = 'tiktok'; // Reels are primarily for TikTok

                    // Record media usage
                    for (const mediaId of usedMediaIds) {
                        await mediaLibraryService.recordUsage(mediaId, postId, 'reel', platform);
                    }

                    // Record caption usage
                    for (const captionId of usedCaptionIds) {
                        await captionTemplateService.recordUsage(captionId);
                    }

                    logInfo('ReelAction', `Recorded usage for ${usedMediaIds.length} media assets and ${usedCaptionIds.length} caption templates in reel`);
                } catch (error) {
                    logInfo('Failed to record reel usage', error);
                }
            }, 1000);

        } catch (error) {
            logInfo('Error in recordUsageForReel', error);
        }
    }
}
