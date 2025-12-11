import React from 'react';
import { Hash, Smile } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { toast } from 'react-hot-toast';
import MediaUploader from './MediaUploader';
import AIEnhanceModal from './AIEnhanceModal';
import UrlInputModal from './UrlInputModal';
import EditorToolbar from './EditorToolbar';
import { uploadMediaFiles, createMediaFromUrl } from '@/common/utils/mediaUtils';
import { aiService } from '@/common/services/aiService';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';
import { stripHTML } from '@/common/utils';

class BaseEditor extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            showEmojiPicker: false,
            showUrlInput: false,
            urlInputValue: '',
            urlMediaType: 'image',
            showAIModal: false,
            isEnhancing: false,
            enhancedText: null
        };
    }
    
    handleFileSelect = async (files) => {
        const { onUploadStatusChange, setMedia, media } = this.props;
        try {
            const uploadedMedia = await uploadMediaFiles(files, onUploadStatusChange);
            setMedia([...media, ...uploadedMedia]);
        } catch {
            toast.error('Failed to upload media');
        }
    };
    removeMedia = (index) => {
        const newMedia = [...this.props.media];
        newMedia.splice(index, 1);
        this.props.setMedia(newMedia);
    };
    
    onEmojiClick = (emojiData) => {
        this.props.setPostText(this.props.postText + emojiData.emoji);
        this.setState({ showEmojiPicker: false });
    };
    insertHash = () => {
        this.props.setPostText(this.props.postText + ' #');
    };
    
    handleAddUrl = () => {
        const { urlInputValue, urlMediaType } = this.state;
        if (!urlInputValue.trim()) return;
        const newMedia = createMediaFromUrl(urlInputValue, urlMediaType);
        this.props.setMedia([...this.props.media, newMedia]);
        this.setState({
            showUrlInput: false,
            urlInputValue: ''
        });
    };
    
    handleEnhanceWithAI = () => {
        const { postText } = this.props;
        const plainText = stripHTML(postText);
        if (!plainText || plainText.trim().length === 0) {
            toast.error('Please enter some text first');
            return;
        }
        this.setState({
            showAIModal: true,
            enhancedText: null
        });
    };
    handleAcceptEnhancedText = (enhancedText) => {
        this.props.setPostText(enhancedText);
        this.setState({
            showAIModal: false,
            enhancedText: null
        });
        toast.success('Text updated with AI enhancement!');
    };
    handleRegenerateText = async (originalText, platform, options, apiKey, specificModel) => {
        this.setState({ isEnhancing: true });
        try {
            const { enhancedText } = await aiService.enhanceText({
                text: originalText,
                platform,
                options,
                specificModel
            });
            this.setState({
                enhancedText,
                isEnhancing: false
            });
            return enhancedText;
        } catch (error) {
            console.error('Regenerate error:', error);
            toast.error(error.message || 'Failed to regenerate');
            this.setState({ isEnhancing: false });
            throw error;
        }
    };
    handleCloseAIModal = () => {
        this.setState({
            showAIModal: false,
            enhancedText: null,
            isEnhancing: false
        });
    };
    render() {
        const {
            postText,
            setPostText,
            media,
            activeTab,
            isUploading,
            placeholder,
            children
        } = this.props;
        const { showEmojiPicker, showUrlInput, urlInputValue, urlMediaType } = this.state;
        const charCount = stripHTML(postText).length;
        return (
            <div className="flex-1 flex flex-col relative">
                {}
                <div className="relative flex-1 flex flex-col">
                    <RichTextEditor
                        initialValue={postText}
                        onChange={(html) => setPostText(html)}
                        placeholder={placeholder || "What's on your mind?"}
                    />
                    <div className="absolute bottom-3 right-4 flex items-center gap-2 z-10">
                        <button
                            onClick={this.insertHash}
                            className="p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors"
                            title="Add Hashtag"
                        >
                            <Hash size={18} />
                        </button>
                        <div className="relative">
                            <button
                                onClick={() => this.setState({ showEmojiPicker: !showEmojiPicker })}
                                className="p-1.5 text-slate-400 hover:bg-slate-100 hover:text-yellow-500 rounded-full transition-colors"
                                title="Add Emoji"
                            >
                                <Smile size={20} />
                            </button>
                            {showEmojiPicker && (
                                <div className="absolute bottom-10 right-0 z-50 shadow-xl rounded-xl">
                                    <EmojiPicker onEmojiClick={this.onEmojiClick} width={300} height={400} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {}
                {children}
                {}
                <MediaUploader
                    media={media}
                    onRemoveMedia={this.removeMedia}
                    isUploading={isUploading}
                />
                {}
                <EditorToolbar
                    onFileSelect={this.handleFileSelect}
                    onShowUrlInput={() => this.setState({ showUrlInput: true })}
                    onInsertHash={this.insertHash}
                    onEnhanceWithAI={this.handleEnhanceWithAI}
                    postText={postText}
                    charCount={charCount}
                    isUploading={isUploading}
                    isStory={false}
                />
                {}
                <UrlInputModal
                    isOpen={showUrlInput}
                    urlValue={urlInputValue}
                    setUrlValue={(val) => this.setState({ urlInputValue: val })}
                    mediaType={urlMediaType}
                    setMediaType={(val) => this.setState({ urlMediaType: val })}
                    onAdd={this.handleAddUrl}
                    onClose={() => this.setState({ showUrlInput: false, urlInputValue: '' })}
                />
                {}
                {this.state.showAIModal && (
                    <AIEnhanceModal
                        isOpen={this.state.showAIModal}
                        originalText={postText}
                        enhancedText={this.state.enhancedText}
                        platform={activeTab}
                        isLoading={this.state.isEnhancing}
                        onClose={this.handleCloseAIModal}
                        onAccept={this.handleAcceptEnhancedText}
                        onRegenerate={this.handleRegenerateText}
                    />
                )}
            </div>
        );
    }
}
export default BaseEditor;