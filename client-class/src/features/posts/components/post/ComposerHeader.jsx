import React, { Component } from 'react';
import { X, Maximize2, FileText, Clock } from 'lucide-react';
import { format } from 'date-fns';
class ComposerHeader extends Component {
    constructor(props) {
        super(props);
        this.state = {
            showDrafts: false,
            drafts: [],
            isLoadingDrafts: false
        };
    }
    toggleDrafts = async () => {
        const { showDrafts } = this.state;
        if (!showDrafts) {
            this.setState({ isLoadingDrafts: true, showDrafts: true });
            try {
                const { postsService } = await import('@/services/postsService');
                const drafts = await postsService.getDrafts();
                this.setState({ drafts });
            } catch (error) {
                console.error("Failed to load drafts", error);
            } finally {
                this.setState({ isLoadingDrafts: false });
            }
        } else {
            this.setState({ showDrafts: false });
        }
    };
    handleSelectDraft = (draft) => {
        this.props.onLoadDraft(draft);
        this.setState({ showDrafts: false });
    };
    render() {
        const { onClose, isReel, isEditMode, isStory } = this.props;
        const { showDrafts, drafts, isLoadingDrafts } = this.state;
        const getTitle = () => {
            if (isEditMode) return 'Edit Post';
            if (isStory) return 'Create Story';
            if (isReel) return 'Create Reel';
            return 'New Post';
        };
        const getBadge = () => {
            if (isEditMode) return { bg: 'bg-amber-500', letter: 'E' };
            if (isStory) return { bg: 'bg-gradient-to-br from-pink-500 to-orange-400', letter: 'S' };
            if (isReel) return { bg: 'bg-purple-600', letter: 'R' };
            return { bg: 'bg-blue-600', letter: 'P' };
        };
        const badge = getBadge();
        return (
            <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-[60] relative">
                <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 ${badge.bg} rounded-lg flex items-center justify-center text-white font-bold`}>
                        {badge.letter}
                    </div>
                    <h2 className="text-lg font-bold text-slate-800">{getTitle()}</h2>
                    {!isEditMode && !isStory && (
                        <div className="relative ml-4">
                            <button
                                onClick={this.toggleDrafts}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${showDrafts ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100'}`}
                            >
                                <FileText size={16} />
                                <span>Drafts</span>
                            </button>
                            {showDrafts && (
                                <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-[70] max-h-96 overflow-y-auto">
                                    <div className="p-3 border-b border-slate-100 bg-slate-50">
                                        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Your Drafts</h3>
                                    </div>
                                    {isLoadingDrafts ? (
                                        <div className="p-8 text-center text-slate-400">
                                            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                                            <span className="text-xs">Loading drafts...</span>
                                        </div>
                                    ) : drafts.length === 0 ? (
                                        <div className="p-8 text-center text-slate-400">
                                            <FileText size={24} className="mx-auto mb-2 opacity-50" />
                                            <p className="text-sm">No drafts found</p>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-100">
                                            {drafts.map(draft => (
                                                <button
                                                    key={draft.id}
                                                    onClick={() => this.handleSelectDraft(draft)}
                                                    className="w-full text-left p-3 hover:bg-slate-50 transition-colors group"
                                                >
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                                            {draft.platform === 'both' ? 'FB & IG' : (draft.platform || 'draft').toUpperCase()}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                                            <Clock size={10} />
                                                            {draft.updatedAt ? format(new Date(draft.updatedAt), 'MMM d, h:mm a') : 'Unknown'}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-700 line-clamp-2 font-medium mb-1">
                                                        {draft.content || '(No text content)'}
                                                    </p>
                                                    {draft.mediaUrls && draft.mediaUrls.length > 0 && (
                                                        <p className="text-xs text-slate-400">
                                                            {draft.mediaUrls.length} media item(s)
                                                        </p>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                        <Maximize2 size={18} />
                    </button>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>
            </div>
        );
    }
}
export default ComposerHeader;
