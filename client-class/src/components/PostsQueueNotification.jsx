import React, { useState, useEffect } from 'react';
import {
    Loader2, CheckCircle2, AlertCircle, Bell, X,
    Image as ImageIcon, Video, LayoutGrid, Link as LinkIcon,
    Film, Circle, RefreshCw, Trash2
} from 'lucide-react';
import { postsQueueManager } from '@/services/postsQueueManager';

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

const PostsQueueNotification = () => {
    const [queueState, setQueueState] = useState(() => postsQueueManager.getQueue());
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const unsubscribe = postsQueueManager.subscribe((updatedQueue) => {
            if (updatedQueue && Array.isArray(updatedQueue.items)) {
                setQueueState(updatedQueue);
            } else {
                setQueueState(postsQueueManager.getQueue());
            }
        });
        return unsubscribe;
    }, []);

    const items = queueState.items || [];
    const activeItems = items.filter(item => ['pending', 'uploading', 'processing'].includes(item.status));
    const failedItems = items.filter(item => item.status === 'error' || item.status === 'failed');

    if (items.length === 0) return null;

    const getMediaType = (item) => {
        const urls = item.payload?.mediaUrls || [];
        if (urls.length > 1) return 'carousel';
        if (urls.length === 1) {
            const url = urls[0];
            if (url.match(/\.(mp4|mov|webm)/i) || url.includes('/video/')) return 'video';
        }
        if (item.payload?.link) return 'link';
        return 'image';
    };

    const getTitle = (item) => {
        if (item.payload?.isDelete) return 'Deleting post...';
        const content = item.payload?.message || item.payload?.content || '';
        if (content.length > 30) return content.substring(0, 30) + '...';
        if (content) return content;
        if (item.payload?.isStory) return 'New Story';
        if (item.payload?.isReel) return 'New Reel';
        return 'New Post';
    };

    const getThumbnailUrl = (item) => {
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

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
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
                        <h3 className="text-sm font-bold text-slate-700">Posting Queue</h3>
                        <div className="flex items-center gap-2">
                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">
                                {activeItems.length} active
                            </span>
                            {failedItems.length > 0 && (
                                <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded-full font-medium">
                                    {failedItems.length} failed
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                        {items.length === 0 ? (
                            <div className="p-6 text-center text-slate-500 text-sm">
                                No recent activity
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-50">
                                {items.map(item => {
                                    const mediaType = getMediaType(item);
                                    const isProcessing = ['pending', 'processing', 'uploading'].includes(item.status);
                                    const isFailed = item.status === 'error' || item.status === 'failed';
                                    const isSuccess = item.status === 'success';
                                    const thumbnailUrl = getThumbnailUrl(item);

                                    return (
                                        <div key={item.id} className="p-3 hover:bg-slate-50 transition-colors">
                                            <div className="flex items-start gap-3">
                                                {/* Thumbnail */}
                                                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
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
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <PostTypeBadge
                                                            isReel={item.payload?.isReel}
                                                            isStory={item.payload?.isStory}
                                                            isDelete={item.type === 'delete'}
                                                        />
                                                    </div>
                                                    <p className="text-sm font-medium text-slate-800 truncate">
                                                        {getTitle(item)}
                                                    </p>

                                                    {/* Progress */}
                                                    {isProcessing && (
                                                        <div className="mt-2">
                                                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                                <div
                                                                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-300"
                                                                    style={{ width: `${item.progress || 10}%` }}
                                                                />
                                                            </div>
                                                            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                                                <Loader2 size={10} className="animate-spin" />
                                                                {item.status === 'pending' && 'Waiting...'}
                                                                {item.status === 'processing' && `Publishing... ${item.progress || 0}%`}
                                                                {item.status === 'uploading' && `Uploading ${item.progress || 0}%`}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Status */}
                                                    {isFailed && (
                                                        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                                                            <AlertCircle size={10} />
                                                            {item.error || (item.type === 'delete' ? 'Failed to delete' : 'Failed to publish')}
                                                        </p>
                                                    )}
                                                    {isSuccess && (
                                                        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                                                            <CheckCircle2 size={10} />
                                                            {item.type === 'delete' ? 'Deleted successfully' : 'Published successfully'}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Actions */}
                                                <div className="flex items-center gap-1">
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
                                                            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                                            title="Dismiss"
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
};

export default PostsQueueNotification;