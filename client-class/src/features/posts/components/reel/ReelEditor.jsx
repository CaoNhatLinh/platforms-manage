import React from 'react';
import { Plus, Trash2, Video, Upload, Link as LinkIcon, ChevronDown, Calendar as CalendarIcon } from 'lucide-react';
import { postsService } from '@/common/services/postsService';
import { toast } from 'react-hot-toast';
import UrlInputModal from '../post/UrlInputModal';

const REEL_TABS = [
    { id: 'original', label: 'Original Draft' },
    { id: 'facebook', label: 'Facebook' },
    { id: 'instagram', label: 'Instagram' }
];

const normalizeFilenameToTitle = (filename) => {
    if (!filename) return '';
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
    return nameWithoutExt
        .replace(/[_-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};


const extractTitleFromUrl = (url) => {
    if (!url) return '';
    try {
        const pathname = new URL(url).pathname;
        const filename = pathname.split('/').pop() || '';
        return normalizeFilenameToTitle(filename) || 'New Video';
    } catch {

        const parts = url.split('/');
        const lastPart = parts[parts.length - 1] || '';
        return normalizeFilenameToTitle(lastPart) || 'New Video';
    }
};

class ReelEditor extends React.Component {
    constructor(props) {
        super(props);
        this.fileInputRef = React.createRef();
        this.state = {
            selectedVideoId: null,
            showUrlInput: false,
            urlInputValue: '',
            reelsByTab: {
                original: [],
                facebook: [],
                instagram: []
            },

            showGroupScheduling: false,
            groupScheduleType: 'onePerDay',
            groupFirstPostTime: this.getDefaultScheduleTime()
        };
    }


    getDefaultScheduleTime = () => {
        const now = new Date();
        now.setHours(now.getHours() + 1);

        const minutes = now.getMinutes();
        if (minutes < 30) {
            now.setMinutes(30, 0, 0);
        } else {
            now.setMinutes(0, 0, 0);
            now.setHours(now.getHours() + 1);
        }

        return now.toISOString().slice(0, 16);
    };

    // Helper: Get suffix ID for each platform
    getIdSuffix = (baseId, platform) => {
        if (platform === 'facebook') return baseId + '_fb';
        if (platform === 'instagram') return baseId + '_ig';
        return baseId;
    };

    // Helper: Get base ID from platform ID (convert to string)
    getBaseId = (platformId) => {
        return String(platformId).replace(/_fb$|_ig$/, '');
    };

    // Helper: So sánh ID (handle cả number và string)
    isSameId = (id1, id2) => {
        return String(id1) === String(id2);
    };

    // Helper: Update reel trong một tab cụ thể
    updateReelInTab = (reels, reelId, updateFn) => {
        return reels.map(r => this.isSameId(r.id, reelId) ? updateFn(r) : r);
    };

    // Update reel với sync logic: Original → sync to FB & IG
    updateReelWithSync = (reelId, updateFn, callback) => {
        const { activeTab } = this.props;

        this.setState(prev => {
            const newReelsByTab = { ...prev.reelsByTab };
            const baseId = this.getBaseId(reelId);

            if (activeTab === 'original') {
                // Đang ở Original tab → sync sang tất cả tabs
                newReelsByTab.original = this.updateReelInTab(newReelsByTab.original, baseId, updateFn);
                newReelsByTab.facebook = this.updateReelInTab(newReelsByTab.facebook, baseId + '_fb', updateFn);
                newReelsByTab.instagram = this.updateReelInTab(newReelsByTab.instagram, baseId + '_ig', updateFn);
            } else {
                // Đang ở platform tab → chỉ update tab đó
                newReelsByTab[activeTab] = this.updateReelInTab(newReelsByTab[activeTab] || [], reelId, updateFn);
            }

            return { reelsByTab: newReelsByTab };
        }, callback);
    };

    getMinScheduleTime = () => {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 15);
        return now.toISOString().slice(0, 16);
    };

    componentDidUpdate(prevProps) {
        if (prevProps.media !== this.props.media && this.props.media.length > 0) {
            const existingUrls = this.state.reelsByTab.original.map(r => r.url || r.file?.name);
            const newMedia = this.props.media.filter(m =>
                !existingUrls.includes(m.url || m.file?.name)
            );

            if (newMedia.length > 0) {
                const newReels = newMedia.map(m => ({
                    id: Date.now() + Math.random(),
                    file: m.file,
                    url: m.url,
                    thumbnailUrl: m.thumbnailUrl || '',
                    title: normalizeFilenameToTitle(m.file?.name || m.originalFilename || ''),
                    description: '',
                    progress: m.progress || 100
                }));

                this.setState(prev => ({
                    reelsByTab: {
                        original: [...prev.reelsByTab.original, ...newReels],
                        facebook: [...prev.reelsByTab.facebook, ...newReels.map(r => ({ ...r, id: r.id + '_fb' }))],
                        instagram: [...prev.reelsByTab.instagram, ...newReels.map(r => ({ ...r, id: r.id + '_ig' }))]
                    },
                    selectedVideoId: prev.selectedVideoId || newReels[0]?.id
                }));
            }
        }
    }

    handleAddVideos = () => {
        this.fileInputRef.current?.click();
    };

    handleFileSelect = async (e) => {
        const files = Array.from(e.target.files || []);
        const videoFiles = files.filter(f => f.type.startsWith('video/'));

        if (videoFiles.length === 0) return;
        const newReels = videoFiles.map(file => ({
            id: Date.now() + Math.random(),
            file,
            url: URL.createObjectURL(file),
            thumbnailUrl: '',
            title: normalizeFilenameToTitle(file.name),
            description: '',
            progress: 0
        }));
        this.setState(prev => ({
            reelsByTab: {
                original: [...prev.reelsByTab.original, ...newReels],
                facebook: [...prev.reelsByTab.facebook, ...newReels.map(r => ({ ...r, id: r.id + '_fb' }))],
                instagram: [...prev.reelsByTab.instagram, ...newReels.map(r => ({ ...r, id: r.id + '_ig' }))]
            },
            selectedVideoId: prev.selectedVideoId || newReels[0]?.id
        }));
        for (const reel of newReels) {
            await this.uploadVideo(reel);
        }
        e.target.value = '';
    };

    uploadVideo = async (reel) => {
        const { onUploadStatusChange } = this.props;

        try {
            onUploadStatusChange?.(true);

            for (let i = 0; i <= 100; i += 10) {
                await new Promise(r => setTimeout(r, 100));
                this.updateReelProgress(reel.id, i);
            }
            this.syncMediaToProps();

        } catch (error) {
            console.error('Upload failed:', error);
        } finally {
            onUploadStatusChange?.(false);
        }
    };

    updateReelProgress = (reelId, progress) => {
        this.setState(prev => ({
            reelsByTab: {
                original: prev.reelsByTab.original.map(r =>
                    r.id === reelId ? { ...r, progress } : r
                ),
                facebook: prev.reelsByTab.facebook.map(r =>
                    r.id === reelId + '_fb' ? { ...r, progress } : r
                ),
                instagram: prev.reelsByTab.instagram.map(r =>
                    r.id === reelId + '_ig' ? { ...r, progress } : r
                )
            }
        }));
    };

    syncMediaToProps = () => {
        const { setMedia, activeTab } = this.props;
        const { reelsByTab } = this.state;
        const reels = reelsByTab[activeTab] || reelsByTab.original || [];
        const mediaList = reels.map(reel => ({
            file: reel.file,
            url: reel.url,
            thumbnailUrl: reel.thumbnailUrl,
            type: 'video',
            resource_type: 'video',
            title: reel.title,
            description: reel.description
        }));
        setMedia?.(mediaList);
    };

    handleTitleChange = (reelId, title) => {
        this.updateReelWithSync(reelId, r => ({ ...r, title }), this.syncMediaToProps);
    };

    handleDescriptionChange = (reelId, description) => {
        this.updateReelWithSync(reelId, r => ({ ...r, description }), this.syncMediaToProps);
    };

    handleDeleteReel = (reelId) => {
        const { activeTab } = this.props;

        this.setState(prev => {
            const newReelsByTab = { ...prev.reelsByTab };

            if (activeTab === 'original') {
                // Delete in Original -> delete in all tabs
                const baseId = this.getBaseId(reelId);
                newReelsByTab.original = newReelsByTab.original.filter(r => r.id !== baseId && r.id !== reelId);
                newReelsByTab.facebook = newReelsByTab.facebook.filter(r => r.id !== baseId + '_fb');
                newReelsByTab.instagram = newReelsByTab.instagram.filter(r => r.id !== baseId + '_ig');
            } else {
                // Delete in platform tab -> only delete in that tab
                newReelsByTab[activeTab] = (newReelsByTab[activeTab] || []).filter(r => r.id !== reelId);
            }

            return { reelsByTab: newReelsByTab };
        }, this.syncMediaToProps);
    };

    handleScheduleOptionChange = (reelId, scheduleOption) => {
        this.updateReelWithSync(reelId, r => {
            const scheduledTime = scheduleOption === 'schedule'
                ? (r.scheduledTime || this.getDefaultScheduleTime())
                : null;
            return { ...r, scheduleOption, scheduledTime };
        }, this.syncMediaToProps);
    };

    handleScheduledTimeChange = (reelId, scheduledTime) => {
        this.updateReelWithSync(reelId, r => ({ ...r, scheduledTime }), this.syncMediaToProps);
    };


    handleApplyGroupSchedule = () => {
        const { activeTab } = this.props;
        const { groupScheduleType, groupFirstPostTime, reelsByTab } = this.state;
        const tabKey = activeTab === 'original' ? 'original' : activeTab;
        const reels = reelsByTab[tabKey] || [];

        if (reels.length === 0) return;

        // Tạo updater function dựa vào schedule type
        const createUpdatedReel = (reel, idx) => {
            if (groupScheduleType === 'draft') {
                return { ...reel, scheduleOption: 'draft', scheduledTime: null };
            }

            if (groupFirstPostTime) {
                const firstTime = new Date(groupFirstPostTime);
                let interval = 24 * 60 * 60 * 1000; // onePerDay default

                if (groupScheduleType === 'twoPerDay') {
                    interval = 12 * 60 * 60 * 1000;
                } else if (groupScheduleType === 'onePerWeek') {
                    interval = 7 * 24 * 60 * 60 * 1000;
                }

                const scheduledDate = new Date(firstTime.getTime() + (interval * idx));
                return {
                    ...reel,
                    scheduleOption: 'schedule',
                    scheduledTime: scheduledDate.toISOString().slice(0, 16)
                };
            }

            return reel;
        };

        this.setState(prev => {
            const newReelsByTab = { ...prev.reelsByTab };

            if (activeTab === 'original') {
                // Original tab → sync to all tabs
                newReelsByTab.original = newReelsByTab.original.map(createUpdatedReel);
                // Sync schedule to facebook & instagram (match by index)
                newReelsByTab.facebook = newReelsByTab.facebook.map((r, idx) => {
                    const originalReel = newReelsByTab.original[idx];
                    if (originalReel) {
                        return { ...r, scheduleOption: originalReel.scheduleOption, scheduledTime: originalReel.scheduledTime };
                    }
                    return r;
                });
                newReelsByTab.instagram = newReelsByTab.instagram.map((r, idx) => {
                    const originalReel = newReelsByTab.original[idx];
                    if (originalReel) {
                        return { ...r, scheduleOption: originalReel.scheduleOption, scheduledTime: originalReel.scheduledTime };
                    }
                    return r;
                });
            } else {
                // Platform tab → only update that tab
                newReelsByTab[tabKey] = newReelsByTab[tabKey].map(createUpdatedReel);
            }

            return {
                reelsByTab: newReelsByTab,
                showGroupScheduling: false
            };
        }, this.syncMediaToProps);

        toast.success('Schedule applied to all reels!');
    };

    handleSelectVideo = (reelId) => {
        const { activeTab, onSelectMedia } = this.props;
        const tabKey = activeTab === 'original' ? 'original' : activeTab;
        const reels = this.state.reelsByTab[tabKey] || [];


        const index = reels.findIndex(r => r.id === reelId);

        this.setState({ selectedVideoId: reelId });


        if (onSelectMedia && index >= 0) {
            onSelectMedia(index);
        }
    };

    handleGenerateThumbnail = (video, reelId) => {
        if (!video) return;

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0);

        const thumbnailUrl = canvas.toDataURL('image/jpeg');
        const { activeTab } = this.props;
        const tabKey = activeTab === 'original' ? 'original' : activeTab;
        this.setState(prev => ({
            reelsByTab: {
                ...prev.reelsByTab,
                [tabKey]: (prev.reelsByTab[tabKey] || []).map(r =>
                    r.id === reelId ? { ...r, thumbnailUrl } : r
                )
            }
        }));
    };


    getVideoThumbnail = (videoUrl) => {
        if (!videoUrl) return null;


        if (videoUrl.includes('.jpg') || videoUrl.includes('.png')) return videoUrl;


        if (videoUrl.includes('cloudinary.com') && videoUrl.includes('/video/')) {
            return videoUrl
                .replace('/video/upload/', '/video/upload/so_auto,w_120,h_120,c_fill/')
                .replace(/\.(mp4|mov|webm|avi|mkv)$/i, '.jpg');
        }

        return null;
    };

    getSelectedVideo = () => {
        const { activeTab } = this.props;
        const { selectedVideoId, reelsByTab } = this.state;
        const tabKey = activeTab === 'original' ? 'original' : activeTab;
        const reels = reelsByTab[tabKey] || [];
        return reels.find(r => r.id === selectedVideoId) || reels[0];
    };

    handleBulkPublish = async () => {
        const { selectedAccountIds, onClose, onPostCreated, activeTab } = this.props;
        const { reelsByTab } = this.state;

        // Sử dụng activeTab từ props, fallback to 'original'
        const tabKey = activeTab === 'original' ? 'original' : (activeTab || 'original');
        const reels = reelsByTab[tabKey] || [];

        if (reels.length === 0) {
            toast.error('No reels to publish');
            return;
        }

        // Check videos currently uploading
        const hasIncompleteUploads = reels.some(r => r.progress < 100);
        if (hasIncompleteUploads) {
            toast.error('Please wait for all videos to finish uploading');
            return;
        }

        // Check reels missing a title
        const hasInvalidReels = reels.some(r => !r.title || !r.url);
        if (hasInvalidReels) {
            toast.error('All reels must have a title');
            return;
        }

        // Check reels selected for schedule but missing scheduled time
        const reelsWithMissingScheduleTime = reels.filter(
            r => r.scheduleOption === 'schedule' && !r.scheduledTime
        );
        if (reelsWithMissingScheduleTime.length > 0) {
            toast.error(`${reelsWithMissingScheduleTime.length} reel(s) are set to schedule but missing scheduled time`);
            return;
        }

        try {
            const reelsPayload = reels.map(reel => ({
                videoUrl: reel.url,
                title: reel.title,
                description: reel.description || '',
                socialAccountIds: selectedAccountIds,
                scheduledTime: reel.scheduleOption === 'schedule' ? reel.scheduledTime : null,
                isDraft: reel.scheduleOption === 'draft',
                publishNow: reel.scheduleOption === 'now' || !reel.scheduleOption
            }));

            const result = await postsService.bulkImportReels({ reels: reelsPayload });

            const { published, scheduled, drafts, failed } = result.summary || {};

            if (published > 0) {
                toast.success(`${published} reels published successfully!`);
            }
            if (scheduled > 0) {
                toast.success(`${scheduled} reels scheduled!`);
            }
            if (drafts > 0) {
                toast.success(`${drafts} reels saved as drafts!`);
            }

            if (failed > 0) {
                toast.error(`${failed} reels failed to publish`);
            }

            if (onPostCreated) {
                onPostCreated();
            }
            if (onClose) {
                onClose();
            }
        } catch (error) {
            console.error('Bulk publish failed:', error);
            toast.error('Failed to publish reels: ' + (error.message || 'Unknown error'));
        }
    };

    render() {
        const { activeTab, onTabChange, isEditMode, lockedPlatform } = this.props;
        const { selectedVideoId, reelsByTab, showUrlInput, urlInputValue } = this.state;
        const tabKey = activeTab === 'original' ? 'original' : activeTab;
        const reels = reelsByTab[tabKey] || [];
        const isTabLocked = isEditMode && lockedPlatform;

        return (
            <div className="flex-1 flex flex-col bg-white h-full overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-slate-200">
                    <div className="flex items-center gap-4">
                        <div className="flex space-x-1">
                            {REEL_TABS.map((tab) => {
                                const isLocked = isTabLocked && tab.id !== lockedPlatform;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${activeTab === tab.id
                                            ? 'bg-white text-indigo-600 border-t border-x border-slate-200'
                                            : isLocked
                                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                                : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                                            }`}
                                        onClick={() => !isLocked && onTabChange(tab.id)}
                                        disabled={isLocked}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => this.setState({ showUrlInput: true, urlInputValue: '' })}
                            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            <LinkIcon size={16} />
                            Add URL
                        </button>
                        <button
                            onClick={this.handleAddVideos}
                            className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            <Plus size={16} />
                            Add videos
                        </button>
                    </div>
                </div>

                <UrlInputModal
                    isOpen={showUrlInput}
                    onClose={() => this.setState({ showUrlInput: false })}
                    urlValue={urlInputValue}
                    setUrlValue={(val) => this.setState({ urlInputValue: val })}
                    mediaType="video"
                    setMediaType={() => { }}
                    videoOnly={true}
                    onAdd={() => {
                        const url = urlInputValue;
                        if (!url) return;

                        const newReel = {
                            id: Date.now() + Math.random(),
                            file: null,
                            url: url,
                            thumbnailUrl: '',
                            title: extractTitleFromUrl(url),
                            description: '',
                            progress: 100,
                            scheduleOption: 'now'
                        };
                        this.setState(prev => ({
                            reelsByTab: {
                                original: [...prev.reelsByTab.original, newReel],
                                facebook: [...prev.reelsByTab.facebook, { ...newReel, id: newReel.id + '_fb' }],
                                instagram: [...prev.reelsByTab.instagram, { ...newReel, id: newReel.id + '_ig' }]
                            },
                            showUrlInput: false,
                            urlInputValue: '',
                            selectedVideoId: prev.selectedVideoId || newReel.id
                        }), () => this.syncMediaToProps());
                    }}
                />

                <input
                    ref={this.fileInputRef}
                    type="file"
                    accept=".mp4,.mov,.avi,.mkv,.webm"
                    multiple
                    className="hidden"
                    onChange={this.handleFileSelect}
                />

                {reels.length > 0 ? (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        { }
                        <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 border-b border-slate-200">
                            <div className="relative">
                                <button
                                    onClick={() => this.setState(prev => ({ showGroupScheduling: !prev.showGroupScheduling }))}
                                    className="flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 bg-white hover:bg-slate-50"
                                >
                                    <CalendarIcon size={14} />
                                    Group scheduling options
                                    <ChevronDown size={14} />
                                </button>
                                {this.state.showGroupScheduling && (
                                    <div className="absolute top-full left-0 mt-1 w-72 bg-white rounded-lg shadow-xl border border-slate-200 z-50 p-3">
                                        <div className="space-y-2 mb-3">
                                            {['draft', 'onePerDay', 'twoPerDay', 'onePerWeek'].map(opt => (
                                                <label key={opt} className="flex items-center gap-2 text-sm cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="groupSchedule"
                                                        value={opt}
                                                        checked={this.state.groupScheduleType === opt}
                                                        onChange={(e) => this.setState({ groupScheduleType: e.target.value })}
                                                        className="rounded-full"
                                                    />
                                                    {opt === 'draft' && 'Save as draft'}
                                                    {opt === 'onePerDay' && 'One post per day'}
                                                    {opt === 'twoPerDay' && 'Two posts per day'}
                                                    {opt === 'onePerWeek' && 'One post per week'}
                                                </label>
                                            ))}
                                        </div>
                                        {this.state.groupScheduleType !== 'draft' && (
                                            <div className="space-y-2 border-t border-slate-100 pt-3">
                                                <p className="text-xs text-slate-500">Select time for first post</p>
                                                <input
                                                    type="datetime-local"
                                                    value={this.state.groupFirstPostTime || ''}
                                                    min={this.getMinScheduleTime()}
                                                    onChange={(e) => this.setState({ groupFirstPostTime: e.target.value })}
                                                    className="w-full px-2 py-1.5 border border-slate-200 rounded text-sm"
                                                />
                                            </div>
                                        )}
                                        <button
                                            onClick={this.handleApplyGroupSchedule}
                                            className="w-full mt-3 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex-1 overflow-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50 sticky top-0">
                                    <tr className="text-left text-sm text-slate-600">
                                        <th className="w-8 p-3">
                                            <input type="checkbox" className="rounded" />
                                        </th>
                                        <th className="p-3 w-40">Thumbnail</th>
                                        <th className="p-3 w-56">Title</th>
                                        <th className="p-3">Description</th>
                                        <th className="p-3 w-48">Scheduling</th>
                                        <th className="p-3 w-12"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {reels.map((reel) => (
                                        <tr
                                            key={reel.id}
                                            className={`hover:bg-slate-50 cursor-pointer ${selectedVideoId === reel.id ? 'bg-blue-50' : ''
                                                }`}
                                            onClick={() => this.handleSelectVideo(reel.id)}
                                        >
                                            <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                                <input type="checkbox" className="rounded" />
                                            </td>
                                            <td className="p-3">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-16 h-16 bg-gradient-to-br from-slate-200 to-slate-300 rounded-lg overflow-hidden flex-shrink-0 relative ${selectedVideoId === reel.id ? 'ring-2 ring-blue-500' : ''
                                                        }`}>
                                                        { }
                                                        {(reel.thumbnailUrl || this.getVideoThumbnail(reel.url)) ? (
                                                            <img
                                                                src={reel.thumbnailUrl || this.getVideoThumbnail(reel.url)}
                                                                alt=""
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {

                                                                    e.target.style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-pink-500">
                                                                <Video size={24} className="text-white" />
                                                            </div>
                                                        )}
                                                        { }
                                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                                            <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center">
                                                                <div className="w-0 h-0 border-l-[8px] border-l-slate-700 border-y-[5px] border-y-transparent ml-0.5"></div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs text-slate-500 truncate mb-1">
                                                            {reel.file?.name || 'video.mp4'}
                                                        </p>
                                                        {reel.progress < 100 && (
                                                            <div className="w-full bg-slate-200 rounded-full h-1.5">
                                                                <div
                                                                    className="bg-blue-500 h-1.5 rounded-full transition-all"
                                                                    style={{ width: `${reel.progress}%` }}
                                                                />
                                                            </div>
                                                        )}
                                                        {reel.progress >= 100 && (
                                                            <div className="w-full bg-green-200 rounded-full h-1.5">
                                                                <div className="bg-green-500 h-1.5 rounded-full w-full" />
                                                            </div>
                                                        )}
                                                        <p className="text-xs text-slate-400 mt-0.5">{reel.progress}%</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="text"
                                                    value={reel.title}
                                                    onChange={(e) => this.handleTitleChange(reel.id, e.target.value)}
                                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                    placeholder="Reel title"
                                                />
                                            </td>
                                            <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                                <textarea
                                                    value={reel.description}
                                                    onChange={(e) => this.handleDescriptionChange(reel.id, e.target.value)}
                                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                                    placeholder="Describe your reel..."
                                                    rows={2}
                                                />
                                            </td>
                                            { }
                                            <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                                <div className="relative">
                                                    <select
                                                        value={reel.scheduleOption || 'now'}
                                                        onChange={(e) => this.handleScheduleOptionChange(reel.id, e.target.value)}
                                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer"
                                                    >
                                                        <option value="now">Publish now</option>
                                                        <option value="schedule">Schedule</option>
                                                        <option value="draft">Save as draft</option>
                                                    </select>
                                                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                                </div>
                                                {reel.scheduleOption === 'schedule' && (
                                                    <input
                                                        type="datetime-local"
                                                        value={reel.scheduledTime || ''}
                                                        onChange={(e) => this.handleScheduledTimeChange(reel.id, e.target.value)}
                                                        className="mt-2 w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                )}
                                            </td>
                                            <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    onClick={() => this.handleDeleteReel(reel.id)}
                                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                            <Upload size={32} className="text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">Upload videos to create Reels</h3>
                        <p className="text-sm text-slate-500 mb-6 max-w-md">
                            Add multiple videos to create Reels for Facebook and Instagram.
                            Videos should be in vertical format (9:16) for best results.
                        </p>
                        <button
                            onClick={this.handleAddVideos}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                        >
                            <Plus size={20} />
                            Add videos
                        </button>
                    </div>
                )}
            </div>
        );
    }
}

export default ReelEditor;