
import { formatForDatetimeInput } from '@/shared/utils/dateUtils';

export class PostStateManager {
    static createInitialState() {
        return {
            selectedAccountIds: [],
            selectedFacebook: [],
            selectedInstagram: [],
            selectedGoogle: [],
            selectedTiktok: [],
            scheduleTime: '',
            scheduleTimes: [], // Multi-schedule array
            isPosting: false,
            isUploading: false,
            isReel: false,
            reelTitle: '',
            soundSync: {
                enabled: false,
                trackId: null
            },
            activeTab: 'original',
            originalData: {
                text: '',
                link: '',
                media: [],
                firstComment: '',
                firstCommentMedia: []
            },
            facebookData: {
                text: '',
                link: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                isModified: false
            },
            instagramData: {
                text: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                isModified: false
            },
            googleData: {
                text: '',
                link: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                topicType: 'STANDARD',
                cta: {
                    enabled: false,
                    actionType: 'LEARN_MORE',
                    url: ''
                },
                event: {
                    title: '',
                    startDate: '',
                    endDate: '',
                    startTime: '',
                    endTime: ''
                },
                offer: {
                    title: '',
                    couponCode: '',
                    redeemUrl: '',
                    termsConditions: '',
                    startDate: '',
                    endDate: ''
                },
                isModified: false
            },
            tiktokData: {
                text: '',
                title: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                privacyLevel: 'SELF_ONLY',
                disableComment: false,
                disableDuet: false,
                disableStitch: false,
                isModified: false
            }
        };
    }
    static getPlatformKey(platform) {
        if (!platform) return null;
        // Map platform/tab name to state key
        if (platform.startsWith('facebook')) return 'facebookData';
        if (platform.startsWith('instagram')) return 'instagramData';
        if (platform.startsWith('google')) return 'googleData';
        if (platform.startsWith('tiktok')) return 'tiktokData';

        const map = {
            'facebook': 'facebookData',
            'instagram': 'instagramData',
            'google': 'googleData',
            'tiktok': 'tiktokData'
        };
        return map[platform];
    }

    static getDataForPlatform(state, platform) {
        if (platform === 'original') return state.originalData;
        const key = this.getPlatformKey(platform);
        if (!key) return state.originalData;

        const platformData = state[key];

        // If not modified, use original data directly
        if (!platformData?.isModified) return state.originalData;

        // Clone platform data to avoid mutation
        const finalData = { ...platformData };

        // Fallback logic for fields that can be inherited
        if (!finalData.text && state.originalData.text) finalData.text = state.originalData.text;

        // Critical Fix: Explicit fallback for firstComment
        if (!finalData.firstComment) {
            finalData.firstComment = state.originalData.firstComment;
        }

        // Fallback for firstCommentMedia
        if ((!finalData.firstCommentMedia || finalData.firstCommentMedia.length === 0) &&
            state.originalData.firstCommentMedia &&
            state.originalData.firstCommentMedia.length > 0) {
            finalData.firstCommentMedia = state.originalData.firstCommentMedia;
        }

        return finalData;
    }

    static getCurrentData(state) {
        return this.getDataForPlatform(state, state.activeTab);
    }

    static getFinalData(state, platform) {
        return this.getDataForPlatform(state, platform);
    }

    static updateDataField(prevState, field, value) {
        const { activeTab } = prevState;
        const newState = {};

        if (activeTab === 'original') {
            newState.originalData = {
                ...prevState.originalData,
                [field]: value
            };
            return newState;
        }

        const key = this.getPlatformKey(activeTab);
        if (key && prevState[key]) {
            const baseData = prevState[key].isModified
                ? prevState[key]
                : prevState.originalData;

            newState[key] = {
                ...baseData,
                [field]: value,
                isModified: true
            };
        }

        return newState;
    }
    static getSelectionKey(platform) {
        const map = {
            'facebook': 'selectedFacebook',
            'instagram': 'selectedInstagram',
            'google': 'selectedGoogle',
            'tiktok': 'selectedTiktok'
        };
        return map[platform];
    }

    static resetPlatformData(state, platform) {
        if (!platform || platform === 'original') return state;

        const key = this.getPlatformKey(platform);
        if (!key || !state[key]) return state;

        // Reset về initial state của platform và set isModified = false
        // Khi isModified = false, logic getFinalData sẽ fallback về originalData
        return {
            ...state,
            [key]: {
                ...PostStateManager.createInitialState()[key], // Reset cấu trúc data
                isModified: false
            }
        };
    }

    static toggleAccount(prevState, accountId, platform = null) {
        const { selectedAccountIds } = prevState; // Need to check other parts of state if needed, but for now we assume we know the account being toggled
        const newState = {};

        // To make toggle resilient, we need to know NOT JUST the ID passed, 
        // but the associated OTHER ID (if any)
        // Since toggleAccount in Composer finds the account object, maybe we should pass the whole object?
        // For now, let's keep it simple: if accountId matches EITHER id OR providerId of any currently selected account, we remove it.
        // But we need the account list to know which providerId belongs to which id.

        // Let's assume the caller (Composer) can pass the associated account object or we find it.
        // Actually, let's just make the check resilient against the ID being passed.
        const isCurrentlySelected = selectedAccountIds.includes(accountId);

        if (isCurrentlySelected) {
            newState.selectedAccountIds = selectedAccountIds.filter(id => id !== accountId);
        } else {
            // Check if ANY selected ID matches the providerId or id of the account we are trying to add
            // This is harder without the full account list here.
            // Let's rely on the fact that AccountSelector and handleAccountToggle now use providerId consistently.
            newState.selectedAccountIds = [...selectedAccountIds, accountId];
        }

        // Toggle platform specific list if platform is provided
        if (platform) {
            const key = this.getSelectionKey(platform);
            if (key) {
                const list = prevState[key] || [];
                newState[key] = list.includes(accountId)
                    ? list.filter(id => id !== accountId)
                    : [...list, accountId];
            }
        }

        return newState;
    }
    static loadDraftToState(draft) {
        // Xử lý media từ nhiều field khác nhau
        const getMediaArray = () => {
            // Ưu tiên media array có đầy đủ thông tin
            if (draft.media && Array.isArray(draft.media) && draft.media.length > 0) {
                return draft.media.map(m => ({
                    id: m.url || m.id,
                    url: m.url,
                    thumbnailUrl: m.thumbnailUrl,
                    type: m.type || (m.url?.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image'),
                    file: null
                }));
            }
            // Fallback to mediaUrls array
            if (draft.mediaUrls && Array.isArray(draft.mediaUrls)) {
                return draft.mediaUrls.map(url => ({
                    id: url,
                    url: url,
                    type: url.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image',
                    file: null
                }));
            }
            // Single mediaUrl
            if (draft.mediaUrl) {
                return [{
                    id: draft.mediaUrl,
                    url: draft.mediaUrl,
                    thumbnailUrl: draft.thumbnailUrl,
                    type: draft.mediaType || (draft.mediaUrl.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image'),
                    file: null
                }];
            }
            return [];
        };

        // Xử lý account ID từ nhiều field khác nhau
        const getAccountIds = () => {
            if (draft.socialAccountIds && Array.isArray(draft.socialAccountIds) && draft.socialAccountIds.length > 0) {
                return draft.socialAccountIds;
            }
            if (draft.account && (draft.account.id || draft.account._id)) {
                return [draft.account.id || draft.account._id];
            }
            if (draft.accountId) return [draft.accountId];
            if (draft.socialAccountId) return [draft.socialAccountId];
            return [];
        };

        const resolveToString = (val) => {
            if (!val) return '';
            if (typeof val === 'string') return val;
            return val.text || val.message || val.caption || '';
        };

        const newState = {
            draftId: draft.id || draft._id,
            selectedAccountIds: getAccountIds(),
            scheduleTime: draft.scheduledTime
                ? formatForDatetimeInput(draft.scheduledTime)
                : '',
            activeTab: 'original',
            // Lấy content từ nhiều field khác nhau
            originalData: {
                text: resolveToString(draft.content || draft.message || draft.caption),
                link: draft.link || draft.sharedLink || '',
                media: getMediaArray(),
                firstComment: draft.firstComment || '', // Nếu draft có firstComment thì load lên
                firstCommentMedia: [] // TODO: Parse firstCommentMedia from draft if available
            },
            facebookData: {
                text: '',
                link: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                isModified: false
            },
            instagramData: {
                text: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                isModified: false
            },
            googleData: {
                text: '',
                link: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                topicType: 'STANDARD',
                cta: { enabled: false, actionType: 'LEARN_MORE', url: '' },
                event: { title: '', startDate: '', endDate: '', startTime: '', endTime: '' },
                offer: { title: '', couponCode: '', redeemUrl: '', termsConditions: '' },
                isModified: false
            },
            tiktokData: {
                text: '',
                title: '',
                media: [],
                firstComment: '',
                firstCommentMedia: [],
                privacyLevel: 'SELF_ONLY',
                disableComment: false,
                disableDuet: false,
                disableStitch: false,
                isModified: false
            },
            // Lưu thêm thông tin về post type
            isReel: draft.isReel || false,
            isStory: draft.isStory || draft.media_product_type === 'STORY' || false,
            reelTitle: draft.reelTitle || draft.title || '' // NEW: Map reelTitle
        };
        // Support for platformOverrides array (used in queue/batch payloads)
        if (Array.isArray(draft.platformOverrides)) {
            draft.platformOverrides.forEach(override => {
                const platform = override.platform;
                const stateKey = this.getPlatformKey(platform);
                if (stateKey && newState[stateKey]) {
                    const options = override.options || {};
                    const rootText = newState.originalData.text;
                    const rootTitle = draft.reelTitle || draft.title || '';

                    // Resolve media for this platform
                    let platformMedia = [];
                    if (Array.isArray(override.mediaIndices) && draft.mediaUrls) {
                        // Performance: Combine map + filter into single reduce iteration
                        platformMedia = override.mediaIndices.reduce((acc, idx) => {
                            const url = draft.mediaUrls[idx];
                            if (url) acc.push(url);
                            return acc;
                        }, []);
                    } else if (Array.isArray(override.media)) {
                        platformMedia = override.media;
                    } else {
                        // Fallback to global media
                        platformMedia = newState.originalData.media;
                    }

                    // Base update
                    const updatedPlatformData = {
                        ...newState[stateKey],
                        // Ưu tiên content từ override trước, sau đó mới đến các trường khác
                        text: resolveToString(override.content || override.message || override.text || rootText),
                        link: override.link || newState.originalData.link || '',
                        // Restore edited media
                        media: platformMedia.map(m => {
                            const url = typeof m === 'string' ? m : m.url;
                            const type = typeof m === 'object' ? (m.type || (url?.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image')) : (url?.match(/\.(mp4|mov|avi|webm)$/i) ? 'video' : 'image');
                            return {
                                id: url,
                                url: url,
                                type: type,
                                file: null,
                                editData: m.editData || override.editData // RESTORE VOLUME, TRIM, CROP
                            };
                        }),
                        // Check if actually modified compared to root
                        isModified: Boolean(override.content || override.message || override.text || override.link || override.mediaIndices || override.options || (override.title && override.title !== rootTitle))
                    };

                    // Platform specific option mapping
                    if (platform === 'google' || platform === 'google_business') {
                        Object.assign(updatedPlatformData, {
                            topicType: options.topicType || 'STANDARD',
                            cta: options.cta || { enabled: false, actionType: 'LEARN_MORE', url: '' },
                            event: options.event || { title: '', startDate: '', endDate: '', startTime: '', endTime: '' },
                            offer: options.offer || { title: '', couponCode: '', redeemUrl: '', termsConditions: '' }
                        });
                    } else if (platform === 'tiktok' || platform === 'tiktok_business' || platform === 'tiktok_personal') {
                        Object.assign(updatedPlatformData, {
                            privacyLevel: options.privacyLevel || 'SELF_ONLY',
                            disableComment: options.disableComment || false,
                            disableDuet: options.disableDuet || false,
                            disableStitch: options.disableStitch || false,
                            autoAddMusic: options.autoAddMusic || true,
                            uploadAsDraft: options.uploadAsDraft || false,
                            title: resolveToString(override.title || rootTitle)
                        });
                    }

                    newState[stateKey] = updatedPlatformData;
                }
            });
        }

        if (draft.platformSpecific) {
            if (draft.platformSpecific.facebook) {
                newState.facebookData = {
                    ...newState.facebookData,
                    text: draft.platformSpecific.facebook.message || '',
                    link: draft.platformSpecific.facebook.link || '',
                    media: (draft.platformSpecific.facebook.mediaUrls || []).map(url => ({
                        id: url,
                        url: url,
                        type: url.match(/\.(mp4|mov|avi)$/i) ? 'video' : 'image',
                        file: null
                    })),
                    isModified: true
                };
            }
            if (draft.platformSpecific.instagram) {
                newState.instagramData = {
                    ...newState.instagramData,
                    text: draft.platformSpecific.instagram.message || '',
                    media: (draft.platformSpecific.instagram.mediaUrls || []).map(url => ({
                        id: url,
                        url: url,
                        type: url.match(/\.(mp4|mov|avi)$/i) ? 'video' : 'image',
                        file: null
                    })),
                    isModified: true
                };
            }
            if (draft.platformSpecific.google) {
                newState.googleData = {
                    ...newState.googleData,
                    text: draft.platformSpecific.google.message || '',
                    link: draft.platformSpecific.google.link || '',
                    media: (draft.platformSpecific.google.mediaUrls || []).map(url => ({
                        id: url,
                        url: url,
                        type: url.match(/\.(mp4|mov|avi)$/i) ? 'video' : 'image',
                        file: null
                    })),
                    topicType: draft.platformSpecific.google.topicType || 'STANDARD',
                    cta: draft.platformSpecific.google.cta || { enabled: false, actionType: 'LEARN_MORE', url: '' },
                    event: draft.platformSpecific.google.event || { title: '', startDate: '', endDate: '', startTime: '', endTime: '' },
                    offer: draft.platformSpecific.google.offer || { title: '', couponCode: '', redeemUrl: '', termsConditions: '' },
                    isModified: true
                };
            }
            if (draft.platformSpecific.tiktok) {
                newState.tiktokData = {
                    ...newState.tiktokData,
                    text: resolveToString(draft.platformSpecific.tiktok.message),
                    title: resolveToString(draft.platformSpecific.tiktok.title),
                    media: (draft.platformSpecific.tiktok.mediaUrls || []).map(url => ({
                        id: url,
                        url: url,
                        type: 'video',
                        file: null
                    })),
                    privacyLevel: draft.platformSpecific.tiktok.privacyLevel || 'SELF_ONLY',
                    disableComment: draft.platformSpecific.tiktok.disableComment || false,
                    disableDuet: draft.platformSpecific.tiktok.disableDuet || false,
                    disableStitch: draft.platformSpecific.tiktok.disableStitch || false,
                    isModified: true
                };
            }
        }
        return newState;
    }
    static categorizeAccounts(accountIds, allAccounts) {
        const result = {
            selectedFacebook: [],
            selectedInstagram: [],
            selectedGoogle: [],
            selectedTiktok: []
        };

        const providerMap = {
            'facebook_page': 'selectedFacebook',
            'instagram_business': 'selectedInstagram',
            'google_business': 'selectedGoogle',
            'tiktok_business': 'selectedTiktok'
        };

        accountIds.forEach(id => {
            const account = allAccounts.find(a => a.id === id || a.providerId === id);
            if (account && providerMap[account.provider]) {
                result[providerMap[account.provider]].push(id);
            }
        });

        return result;
    }
}
