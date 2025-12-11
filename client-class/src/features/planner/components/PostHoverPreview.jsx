import React from 'react';
import { Facebook, Instagram } from 'lucide-react';
import { format } from 'date-fns';
import { PostHoverSkeleton } from '@/components/Skeleton/PostSkeleton';

const PostHoverPreview = ({ post, details, isLoading, position }) => {
    if (!post || !position) return null;

    const style = {
        top: position.y + 10,
        left: position.x + 10,
        zIndex: 9999
    };

    if (typeof window !== 'undefined') {
        const previewWidth = 300;
        if (position.x + previewWidth > window.innerWidth) {
            style.left = position.x - previewWidth - 10;
        }
    }

    const platformIcon = post.platform === 'facebook'
        ? <Facebook size={16} className="text-[#1877F2]" />
        : <Instagram size={16} className="text-[#E1306C]" />;

    const postDate = new Date(post.scheduledTime || post.createdAt);

    return (
        <div
            className="fixed w-[300px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden pointer-events-none fade-in-up"
            style={style}
        >
            <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden border border-white shadow-sm">
                        {post.account?.avatarUrl ? (
                            <img src={post.account.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-xs font-bold text-slate-400">
                                {post.accountName?.[0] || '?'}
                            </div>
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{post.accountName || 'Unknown Account'}</p>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                            {platformIcon}
                            <span>•</span>
                            <span>{format(postDate, 'MMM d, h:mm a')}</span>
                        </div>
                    </div>
                </div>
                <div className={`
                    px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide
                    ${post.status?.toLowerCase() === 'published' ? 'bg-green-100 text-green-700' : ''}
                    ${post.status?.toLowerCase() === 'scheduled' ? 'bg-blue-100 text-blue-700' : ''}
                    ${post.status?.toLowerCase() === 'failed' ? 'bg-red-100 text-red-700' : ''}
                `}>
                    {post.status}
                </div>
            </div>

            <div className="p-3">
                <p className="text-sm text-slate-700 line-clamp-2 whitespace-pre-wrap">
                    {post.content || <span className="italic text-slate-400">No caption</span>}
                </p>
            </div>

            <div className="grid grid-cols-3 gap-0 border-t border-slate-100">
                <div className="text-center py-3 border-r border-slate-100">
                    {isLoading ? (
                        <PostHoverSkeleton />
                    ) : (
                        <>
                            <p className="text-lg font-bold text-slate-800">
                                {details?.reach || details?.impressions_unique || post.reach || 0}
                            </p>
                            <p className="text-[10px] text-slate-500 leading-tight">
                                Accounts<br />reached
                            </p>
                        </>
                    )}
                </div>
                <div className="text-center py-3 border-r border-slate-100">
                    {isLoading ? (
                        <PostHoverSkeleton />
                    ) : (
                        <>
                            <p className="text-lg font-bold text-slate-800">
                                {details?.reactions || details?.like_count || post.like_count || 0}
                            </p>
                            <p className="text-[10px] text-slate-500">Reactions</p>
                        </>
                    )}
                </div>
                <div className="text-center py-3">
                    {isLoading ? (
                        <PostHoverSkeleton />
                    ) : (
                        <>
                            <p className="text-lg font-bold text-slate-800">
                                {details?.comments || details?.comments_count || post.comments_count || 0}
                            </p>
                            <p className="text-[10px] text-slate-500">Comments</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PostHoverPreview;