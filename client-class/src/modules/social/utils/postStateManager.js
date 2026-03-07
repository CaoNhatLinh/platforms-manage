import { formatForDatetimeInput } from './dateUtils';
import { PLATFORM_SELECTION_KEYS, PROVIDER_TO_SELECTION_KEY } from '../constants/platformConfig';

const VIDEO_EXT_REGEX = /\.(mp4|mov|avi|webm)$/i;
const VIDEO_EXT_REGEX_COMPAT = /\.(mp4|mov|avi)$/i;

class PostStateManager {
    static createInitialState() {
        return {
            selectedAccountIds: [],
            selectedFacebook: [],
            selectedInstagram: [],
            selectedGoogle: [],
            selectedTiktok: [],
            scheduleTime: '',
            scheduleTimes: [],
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
        if (platform.startsWith('facebook')) return 'facebookData';
        if (platform.startsWith('instagram')) return 'instagramData';
        if (platform.startsWith('google')) return 'googleData';
        if (platform.startsWith('tiktok')) return 'tiktokData';

        return null;
    }

    static getDataForPlatform(state, platform) {
        if (platform === 'original') return state.originalData;
        const key = this.getPlatformKey(platform);
        if (!key) return state.originalData;

        const platformData = state[key];

        if (!platformData?.isModified) return state.originalData;

        const finalData = { ...platformData };

        if (!finalData.text && state.originalData.text) finalData.text = state.originalData.text;

        if (!finalData.firstComment) {
            finalData.firstComment = state.originalData.firstComment;
        }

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
        return PLATFORM_SELECTION_KEYS[platform];
    }

    static resetPlatformData(state, platform) {
        if (!platform || platform === 'original') return state;

        const key = this.getPlatformKey(platform);
        if (!key || !state[key]) return state;

        return {
            ...state,
            [key]: {
                ...PostStateManager.createInitialState()[key],
                isModified: false
            }
        };
    }

    static toggleAccount(prevState, accountId, platform = null) {
        const { selectedAccountIds } = prevState;
        const newState = {};

        const isCurrentlySelected = selectedAccountIds.includes(accountId);

        if (isCurrentlySelected) {
            newState.selectedAccountIds = selectedAccountIds.filter(id => id !== accountId);
        } else {
            newState.selectedAccountIds = [...selectedAccountIds, accountId];
        }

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
        const getMediaArray = () => {
            if (draft.media && Array.isArray(draft.media) && draft.media.length > 0) {
                return draft.media.map(m => ({
                    id: m.url || m.id,
                    url: m.url,
                    thumbnailUrl: m.thumbnailUrl,
                    type: m.type || (m.url?.match(VIDEO_EXT_REGEX) ? 'video' : 'image'),
                    file: null
                }));
            }
            if (draft.mediaUrls && Array.isArray(draft.mediaUrls)) {
                return draft.mediaUrls.map(url => ({
                    id: url,
                    url: url,
                    type: url.match(VIDEO_EXT_REGEX) ? 'video' : 'image',
                    file: null
                }));
            }
            if (draft.mediaUrl) {
                return [{
                    id: draft.mediaUrl,
                    url: draft.mediaUrl,
                    thumbnailUrl: draft.thumbnailUrl,
                    type: draft.mediaType || (draft.mediaUrl.match(VIDEO_EXT_REGEX) ? 'video' : 'image'),
                    file: null
                }];
            }
            return [];
        };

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
            originalData: {
                text: resolveToString(draft.content || draft.message || draft.caption),
                link: draft.link || draft.sharedLink || '',
                media: getMediaArray(),
                firstComment: draft.firstComment || '',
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
            isReel: draft.isReel || false,
            isStory: draft.isStory || draft.media_product_type === 'STORY' || false,
            reelTitle: draft.reelTitle || draft.title || ''
        };

        if (Array.isArray(draft.platformOverrides)) {
            draft.platformOverrides.forEach(override => {
                const platform = override.platform;
                const stateKey = this.getPlatformKey(platform);
                if (stateKey && newState[stateKey]) {
                    const options = override.options || {};
                    const rootText = newState.originalData.text;
                    const rootTitle = draft.reelTitle || draft.title || '';

                    let platformMedia = [];
                    if (Array.isArray(override.mediaIndices) && draft.mediaUrls) {
                        platformMedia = override.mediaIndices.reduce((acc, idx) => {
                            const url = draft.mediaUrls[idx];
                            if (url) acc.push(url);
                            return acc;
                        }, []);
                    } else if (Array.isArray(override.media)) {
                        platformMedia = override.media;
                    } else {
                        platformMedia = newState.originalData.media;
                    }

                    const updatedPlatformData = {
                        ...newState[stateKey],
                        text: resolveToString(override.content || override.message || override.text || rootText),
                        link: override.link || newState.originalData.link || '',
                        media: platformMedia.map(m => {
                            const url = typeof m === 'string' ? m : m.url;
                            const type = typeof m === 'object' ? (m.type || (url?.match(VIDEO_EXT_REGEX) ? 'video' : 'image')) : (url?.match(VIDEO_EXT_REGEX) ? 'video' : 'image');
                            return {
                                id: url,
                                url: url,
                                type: type,
                                file: null,
                                editData: m.editData || override.editData
                            };
                        }),
                        firstComment: override.firstComment || newState.originalData.firstComment || '',
                        isModified: Boolean(override.content || override.message || override.text || override.link || override.mediaIndices || override.options || override.firstComment || (override.title && override.title !== rootTitle))
                    };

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
                        type: url.match(VIDEO_EXT_REGEX_COMPAT) ? 'video' : 'image',
                        file: null
                    })),
                    firstComment: draft.platformSpecific.facebook.firstComment || '',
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
                        type: url.match(VIDEO_EXT_REGEX_COMPAT) ? 'video' : 'image',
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
                        type: url.match(VIDEO_EXT_REGEX_COMPAT) ? 'video' : 'image',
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
        const result = Object.fromEntries(
            Object.values(PLATFORM_SELECTION_KEYS).map(key => [key, []])
        );

        accountIds.forEach(id => {
            const account = allAccounts.find(a => a.id === id || a.providerId === id);
            const selKey = account && PROVIDER_TO_SELECTION_KEY[account.provider];
            if (selKey) {
                result[selKey].push(id);
            }
        });

        return result;
    }
}

export { PostStateManager };
