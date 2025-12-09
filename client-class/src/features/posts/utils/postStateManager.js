
export class PostStateManager {
    static createInitialState() {
        return {
            selectedAccountIds: [],
            selectedFacebook: [],
            selectedInstagram: [],
            selectedGoogle: [],
            scheduleTime: '',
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
                media: []
            },
            facebookData: {
                text: '',
                link: '',
                media: [],
                isModified: false
            },
            instagramData: {
                text: '',
                media: [],
                isModified: false
            },
            googleData: {
                text: '',
                link: '',
                media: [],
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
            }
        };
    }
    static getCurrentData(state) {
        const { activeTab, originalData, facebookData, instagramData, googleData } = state;
        if (activeTab === 'original') return originalData;
        if (activeTab === 'facebook') {
            return facebookData.isModified ? facebookData : originalData;
        }
        if (activeTab === 'instagram') {
            return instagramData.isModified ? instagramData : originalData;
        }
        if (activeTab === 'google') {
            return googleData.isModified ? googleData : originalData;
        }
        return originalData;
    }
    static getFinalData(state, platform) {
        const { originalData, facebookData, instagramData, googleData } = state;
        if (platform === 'facebook') {
            return facebookData.isModified ? facebookData : originalData;
        }
        if (platform === 'instagram') {
            return instagramData.isModified ? instagramData : originalData;
        }
        if (platform === 'google') {
            return googleData.isModified ? googleData : originalData;
        }
        return originalData;
    }
    static updateDataField(prevState, field, value) {
        const { activeTab } = prevState;
        const newState = {};
        if (activeTab === 'original') {
            newState.originalData = {
                ...prevState.originalData,
                [field]: value
            };
        } else if (activeTab === 'facebook') {
            const baseData = prevState.facebookData.isModified
                ? prevState.facebookData
                : prevState.originalData;
            newState.facebookData = {
                ...baseData,
                [field]: value,
                isModified: true
            };
        } else if (activeTab === 'instagram') {
            const baseData = prevState.instagramData.isModified
                ? prevState.instagramData
                : prevState.originalData;
            newState.instagramData = {
                ...baseData,
                [field]: value,
                isModified: true
            };
        } else if (activeTab === 'google') {
            const baseData = prevState.googleData.isModified
                ? prevState.googleData
                : prevState.originalData;
            newState.googleData = {
                ...baseData,
                [field]: value,
                isModified: true
            };
        }
        return newState;
    }
    static toggleAccount(prevState, accountId, platform = null) {
        const { selectedAccountIds, selectedFacebook, selectedInstagram, selectedGoogle } = prevState;
        const newState = {};
        const isCurrentlySelected = selectedAccountIds.includes(accountId);
        newState.selectedAccountIds = isCurrentlySelected
            ? selectedAccountIds.filter(id => id !== accountId)
            : [...selectedAccountIds, accountId];
        if (platform === 'facebook') {
            newState.selectedFacebook = selectedFacebook.includes(accountId)
                ? selectedFacebook.filter(id => id !== accountId)
                : [...selectedFacebook, accountId];
        } else if (platform === 'instagram') {
            newState.selectedInstagram = selectedInstagram.includes(accountId)
                ? selectedInstagram.filter(id => id !== accountId)
                : [...selectedInstagram, accountId];
        } else if (platform === 'google') {
            newState.selectedGoogle = selectedGoogle.includes(accountId)
                ? selectedGoogle.filter(id => id !== accountId)
                : [...selectedGoogle, accountId];
        }
        return newState;
    }
    static loadDraftToState(draft) {
        const newState = {
            draftId: draft.id, 
            selectedAccountIds: [],
            scheduleTime: draft.scheduledTime
                ? new Date(draft.scheduledTime).toISOString().slice(0, 16)
                : '',
            activeTab: 'original',
            originalData: {
                text: draft.content || '',
                link: draft.link || '',
                media: (draft.mediaUrls || []).map(url => ({
                    id: url,
                    url: url,
                    type: url.match(/\.(mp4|mov|avi)$/i) ? 'video' : 'image',
                    file: null
                }))
            },
            facebookData: {
                text: '',
                link: '',
                media: [],
                isModified: false
            },
            instagramData: {
                text: '',
                media: [],
                isModified: false
            },
            googleData: {
                text: '',
                link: '',
                media: [],
                topicType: 'STANDARD',
                cta: { enabled: false, actionType: 'LEARN_MORE', url: '' },
                event: { title: '', startDate: '', endDate: '', startTime: '', endTime: '' },
                offer: { title: '', couponCode: '', redeemUrl: '', termsConditions: '' },
                isModified: false
            }
        };
        if (draft.socialAccountIds && Array.isArray(draft.socialAccountIds)) {
            newState.selectedAccountIds = draft.socialAccountIds;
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
        }
        return newState;
    }
    static categorizeAccounts(accountIds, allAccounts) {
        const result = {
            selectedFacebook: [],
            selectedInstagram: [],
            selectedGoogle: []
        };
        accountIds.forEach(id => {
            const account = allAccounts.find(a => a.id === id);
            if (account) {
                if (account.provider === 'facebook_page') {
                    result.selectedFacebook.push(id);
                } else if (account.provider === 'instagram_business') {
                    result.selectedInstagram.push(id);
                } else if (account.provider === 'google_business') {
                    result.selectedGoogle.push(id);
                }
            }
        });
        return result;
    }
}
