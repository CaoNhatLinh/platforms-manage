import React from 'react';
import { Upload, X, Plus, Link as LinkIcon } from 'lucide-react';
import PlatformTabs from './PlatformTabs';
import { PLATFORM_TABS } from '@/common/constants/platforms';
import StoryMediaList from './StoryMediaList';
import { toast } from 'react-hot-toast';
import UrlInputModal from './UrlInputModal';


const STORY_TABS = PLATFORM_TABS.filter(tab => ['original', 'facebook', 'instagram'].includes(tab.id));

class StoryEditor extends React.Component {
    constructor(props) {
        super(props);
        this.fileInputRef = React.createRef();
        this.state = {
            showUrlInput: false,
            urlInputValue: '',
            urlMediaType: 'video'
        };
    }

    handleAddMedia = () => {
        this.fileInputRef.current?.click();
    };

    handleFileSelect = (e) => {
        const { media, setMedia } = this.props;
        const files = Array.from(e.target.files || []);


        const validFiles = files.filter(f => f.type.startsWith('video/') || f.type.startsWith('image/'));

        if (files.length !== validFiles.length) {
            toast.error('Only image and video files are allowed for Stories');
        }

        if (validFiles.length === 0) return;

        const newMedia = validFiles.map(file => ({
            id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            file,
            url: URL.createObjectURL(file),
            type: file.type.startsWith('video/') ? 'video' : 'image',
            resource_type: file.type.startsWith('video/') ? 'video' : 'image',
        }));

        const updatedMedia = [...(media || []), ...newMedia];
        setMedia(updatedMedia);

        e.target.value = '';
    };

    handleRemoveMedia = (index) => {
        const { media, setMedia } = this.props;
        const newMedia = [...media];
        newMedia.splice(index, 1);
        setMedia(newMedia);
    };

    render() {
        const {
            media,
            setMedia,
            activeTab,
            onTabChange,
            isEditMode,
            lockedPlatform,
            isUploading
        } = this.props;
        const { showUrlInput, urlInputValue } = this.state;

        return (
            <div className="flex-1 flex flex-col bg-white h-full overflow-hidden relative">
                { }
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50/50">
                    <PlatformTabs
                        tabs={STORY_TABS}
                        activeTab={activeTab}
                        onTabChange={onTabChange}
                        isEditMode={isEditMode}
                        lockedPlatform={lockedPlatform}
                    />
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => this.setState({ showUrlInput: true, urlInputValue: '' })}
                            className="flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            <LinkIcon size={16} />
                            Add URL
                        </button>
                        <button
                            onClick={this.handleAddMedia}
                            className="flex items-center gap-2 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            <Plus size={16} />
                            Add Media
                        </button>
                    </div>
                </div>

                { }
                <div className="flex-1 overflow-y-auto p-4">
                    <div className="max-w-2xl mx-auto flex flex-col gap-6">

                        { }
                        <input
                            ref={this.fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.mp4,.mov"
                            multiple
                            className="hidden"
                            onChange={this.handleFileSelect}
                        />

                        { }
                        {(!media || media.length === 0) ? (
                            <div className="text-center py-10 text-slate-500">
                                <div className="mb-2">
                                    <Upload className="w-10 h-10 mx-auto text-slate-300" />
                                </div>
                                <p>No media added yet.</p>
                                <p className="text-sm">Click "Add Media" or "Add URL" to get started.</p>
                            </div>
                        ) : (
                            <StoryMediaList
                                media={media}
                                setMedia={setMedia}
                                onRemoveMedia={this.handleRemoveMedia}
                                onEditMedia={() => toast('Editing not implemented yet')}
                                isUploading={isUploading}
                            />
                        )}
                    </div>
                </div>
                <UrlInputModal
                    isOpen={showUrlInput}
                    onClose={() => this.setState({ showUrlInput: false })}
                    urlValue={urlInputValue}
                    setUrlValue={(val) => this.setState({ urlInputValue: val })}
                    mediaType={this.state.urlMediaType}
                    setMediaType={(val) => this.setState({ urlMediaType: val })}
                    onAdd={() => {
                        const { urlInputValue: url, urlMediaType } = this.state;
                        if (!url) return;

                        const newMediaItem = {
                            id: `media-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            file: null,
                            url: url,
                            type: urlMediaType,
                            resource_type: urlMediaType,
                        };

                        const updatedMedia = [...(media || []), newMediaItem];
                        setMedia(updatedMedia);
                        this.setState({ showUrlInput: false, urlInputValue: '' });
                    }}
                />
            </div>
        );
    }
}

export default StoryEditor;
