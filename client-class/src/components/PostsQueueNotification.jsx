import React, { Component } from 'react';
import {
    Loader2, CheckCircle2, AlertCircle, Bell, X,
    Image as ImageIcon, Video, LayoutGrid, Link as LinkIcon,
    Film, Circle, RefreshCw, Trash2
} from 'lucide-react';
import { postsQueueManager } from '@/common/services/postsQueueManager';

// Badge hiển thị loại post
const PostTypeBadge = ({ isReel, isStory, isDelete }) => {
    if (isDelete) return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">
            Delete
        </span>
    );
    if (isReel) return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
            Reel
        </span>
    );
    if (isStory) return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-100 text-pink-700">
            Story
        </span>
    );
    return (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
            Post
        </span>
    );
};

// Icon hiển thị theo loại media
const MediaTypeIcon = ({ type, size = 16 }) => {
    const iconProps = { size, className: "text-slate-400" };
    switch (type) {
        case 'video':
            return <Video {...iconProps} />;
        case 'carousel':
            return <LayoutGrid {...iconProps} />;
        case 'link':
            return <LinkIcon {...iconProps} />;
        case 'image':
        default:
            return <ImageIcon {...iconProps} />;
    }
};

// Helper to display platform execution details
const PostingDetails = ({ result, error }) => {
    // Determine data source
    const results = result?.data?.results || [];
    const errors = result?.data?.errors || [];

    // If no granular details, show basic error if present
    if (results.length === 0 && errors.length === 0) {
        if (error) {
            return (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle size={10} />
                    {error}
                </p>
            );
        }
        return null; // Basic success message handled by parent if needed
    }

    return (
        <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
            {results.map((res, idx) => (
                <div key={`res-${idx}`} className="flex items-start gap-1.5 text-xs">
                    <CheckCircle2 size={12} className="text-green-500 mt-0.5" />
                    <div className="flex-1">
                        <span className="font-medium capitalize text-slate-700">{res.platform}</span>
                        {res.message && <p className="text-slate-500 text-[10px] leading-tight">{res.message}</p>}
                    </div>
                </div>
            ))}
            {errors.map((err, idx) => (
                <div key={`err-${idx}`} className="flex items-start gap-1.5 text-xs">
                    <AlertCircle size={12} className="text-red-500 mt-0.5" />
                    <div className="flex-1">
                        <span className="font-medium capitalize text-slate-700">{err.platform || 'Error'}</span>
                        <p className="text-red-500 text-[10px] leading-tight">{err.message || err.error}</p>
                    </div>
                </div>
            ))}
        </div>
    );
};

class PostsQueueNotification extends Component {
    constructor(props) {
        super(props);
        this.state = {
            queueState: postsQueueManager.getQueue(),
            isOpen: false
        };
        this.unsubscribe = null;
    }

    componentDidMount() {
        this.unsubscribe = postsQueueManager.subscribe((updatedQueue) => {
            if (updatedQueue && Array.isArray(updatedQueue.items)) {
                this.setState({ queueState: updatedQueue });
            } else {
                this.setState({ queueState: postsQueueManager.getQueue() });
            }
        });
    }

    componentWillUnmount() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
    }

    handleToggle = () => {
        this.setState(prevState => ({ isOpen: !prevState.isOpen }));
    };

    handleClearAll = () => {
        postsQueueManager.clearCompleted();
    };

    getMediaType = (item) => {
        const urls = item.payload?.mediaUrls || [];
        if (urls.length > 1) return 'carousel';
        if (urls.length === 1) {
            const url = urls[0];
            if (url.match(/\.(mp4|mov|webm)/i) || url.includes('/video/')) return 'video';
        }
        if (item.payload?.link) return 'link';
        return 'image';
    };

    getTitle = (item) => {
        if (item.payload?.isDelete) return 'Deleting post...';
        const content = item.payload?.message || item.payload?.content || '';
        if (content.length > 30) return content.substring(0, 30) + '...';
        if (content) return content;
        if (item.payload?.isStory) return 'New Story';
        if (item.payload?.isReel) return 'New Reel';
        return 'New Post';
    };

    getThumbnailUrl = (item) => {
        if (item.payload?.thumbnailUrl) return item.payload.thumbnailUrl;

        const firstMedia = item.payload?.mediaUrls?.[0];
        if (!firstMedia) return null;

        if (firstMedia.includes('cloudinary.com')) {
            const isVideo = firstMedia.includes('/video/') ||
                firstMedia.match(/\.(mp4|mov|webm|avi|mkv)$/i);
            if (isVideo) {
                return firstMedia
                    .replace('/video/upload/', '/video/upload/so_auto,w_80,h_80,c_fill/')
                    .replace(/\.(mp4|mov|webm|avi|mkv)$/i, '.jpg');
            }
            return firstMedia.replace('/upload/', '/upload/w_80,h_80,c_fill/');
        }

        return firstMedia;
    };

    render() {
        const { queueState, isOpen } = this.state;
        const items = queueState.items || [];
        const activeItems = items.filter(item => ['pending', 'uploading', 'processing'].includes(item.status));
        const failedItems = items.filter(item => item.status === 'error' || item.status === 'failed');
        const completedItems = items.filter(item => item.status === 'success' || item.status === 'failed' || item.status === 'error');

        if (items.length === 0) return null;

        return (
            <div className="relative">
                <button
                    onClick={this.handleToggle}
                    className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                    <Bell size={20} />
                    {activeItems.length > 0 && (
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse border border-white"></span>
                    )}
                    {failedItems.length > 0 && activeItems.length === 0 && (
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white"></span>
                    )}
                </button>

                {isOpen && (
                    <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-700">Posting Queue</h3>
                                <div className="flex items-center gap-1">
                                    {activeItems.length > 0 && (
                                        <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-bold">
                                            {activeItems.length} active
                                        </span>
                                    )}
                                    {failedItems.length > 0 && (
                                        <span className="text-[10px] px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full font-bold">
                                            {failedItems.length} failed
                                        </span>
                                    )}
                                </div>
                            </div>
                            {completedItems.length > 0 && (
                                <button
                                    onClick={this.handleClearAll}
                                    className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 hover:bg-white/50 rounded-lg transition-colors"
                                >
                                    <Trash2 size={12} />
                                    Clear
                                </button>
                            )}
                        </div>
                        <div className="max-h-96 overflow-y-auto">
                            {items.length === 0 ? (
                                <div className="p-8 text-center text-slate-400">
                                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-2">
                                        <Bell size={20} className="opacity-50" />
                                    </div>
                                    <p className="text-xs">No recent activity</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-50">
                                    {items.map(item => {
                                        const mediaType = this.getMediaType(item);
                                        const isProcessing = ['pending', 'processing', 'uploading'].includes(item.status);
                                        const isFailed = item.status === 'error' || item.status === 'failed';
                                        const isSuccess = item.status === 'success';
                                        const thumbnailUrl = this.getThumbnailUrl(item);

                                        return (
                                            <div key={item.id} className="p-3 hover:bg-slate-50 transition-colors group">
                                                <div className="flex items-start gap-3">
                                                    {/* Thumbnail */}
                                                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden border border-slate-100">
                                                        {thumbnailUrl ? (
                                                            <img
                                                                src={thumbnailUrl}
                                                                alt=""
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => { e.target.style.display = 'none'; e.target.parentNode.innerHTML = '<div class="w-full h-full flex items-center justify-center"><span class="text-slate-400">📷</span></div>'; }}
                                                            />
                                                        ) : (
                                                            <MediaTypeIcon type={mediaType} size={16} />
                                                        )}
                                                    </div>

                                                    {/* Content */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between mb-0.5">
                                                            <div className="flex items-center gap-2">
                                                                <PostTypeBadge
                                                                    isReel={item.payload?.isReel}
                                                                    isStory={item.payload?.isStory}
                                                                    isDelete={item.type === 'delete'}
                                                                />
                                                                <span className="text-[10px] text-slate-400">
                                                                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <p className="text-sm font-medium text-slate-800 truncate">
                                                            {this.getTitle(item)}
                                                        </p>

                                                        {/* Progress */}
                                                        {isProcessing && (
                                                            <div className="mt-2">
                                                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div
                                                                        className="h-full bg-blue-500 rounded-full transition-all duration-300 relative overflow-hidden"
                                                                        style={{ width: `${item.progress || 10}%` }}
                                                                    >
                                                                        <div className="absolute inset-0 bg-white/30 animate-pulse-fast"></div>
                                                                    </div>
                                                                </div>
                                                                <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                                                                    <Loader2 size={10} className="animate-spin" />
                                                                    {item.status === 'pending' && 'Waiting...'}
                                                                    {item.status === 'processing' && 'Publishing...'}
                                                                    {item.status === 'uploading' && 'Uploading media...'}
                                                                </p>
                                                            </div>
                                                        )}

                                                        {/* Completed Details */}
                                                        {(isSuccess || isFailed) && (
                                                            <PostingDetails result={item.result} error={item.error} />
                                                        )}

                                                        {isSuccess && !item.result?.data?.results && (
                                                            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                                                                <CheckCircle2 size={10} />
                                                                {item.type === 'delete' ? 'Deleted successfully' : 'Published successfully'}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Actions */}
                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        {isFailed && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    postsQueueManager.retryItem(item.id);
                                                                }}
                                                                className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                                                                title="Retry"
                                                            >
                                                                <RefreshCw size={14} />
                                                            </button>
                                                        )}
                                                        {(isSuccess || isFailed) && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    postsQueueManager.removeFromQueue(item.id);
                                                                }}
                                                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                                title="Clear"
                                                            >
                                                                <X size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }
}

export default PostsQueueNotification;