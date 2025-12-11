
import { format } from 'date-fns';
import {
    ThumbsUp,
    MessageCircle,
    Instagram,
    Facebook,
    ExternalLink
} from 'lucide-react';
import { normalizePost } from '@/common/utils';
import { getPostTypeInfo } from '@/common/utils';
import MediaDisplay from '@/components/MediaDisplay';

const PostCard = ({ post: rawPost }) => {
    // Normalize post data once
    const post = normalizePost(rawPost);
    
    // Get type information
    const typeInfo = getPostTypeInfo(post);
    const TypeIcon = typeInfo.icon;
    
    // Extract account info
    const accountName = post.account?.name || 'Unknown Account';
    const accountAvatar = post.account?.avatar;
    
    // Extract content
    const postContent = post.content || '';

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col h-full group">
            {/* Header */}
            <div className="p-3.5 flex items-center justify-between bg-white border-b border-slate-50">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="relative">
                        {accountAvatar ? (
                            <img
                                src={accountAvatar}
                                alt={accountName}
                                className="w-10 h-10 rounded-full object-cover border border-slate-200 ring-2 ring-white shadow-sm"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(accountName)}&background=random`;
                                }}
                            />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 ring-2 ring-white shadow-sm">
                                <span className="text-sm font-bold">{accountName.charAt(0).toUpperCase()}</span>
                            </div>
                        )}
                        <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5 shadow-sm">
                            {post.platform === 'instagram' ? (
                                <div className="p-0.5 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 rounded-full text-white">
                                    <Instagram size={10} strokeWidth={2.5} />
                                </div>
                            ) : (
                                <div className="p-0.5 bg-blue-600 rounded-full text-white">
                                    <Facebook size={10} strokeWidth={2.5} />
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate leading-tight" title={accountName}>
                            {accountName}
                        </h3>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <span>{post.createdAt ? format(new Date(post.createdAt), 'MMM d, yyyy') : 'No date'}</span>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                                <TypeIcon size={10} className={typeInfo.color} />
                                <span className="font-medium">{typeInfo.label}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Media - Using unified MediaDisplay component */}
            <div className="relative bg-slate-50">
                <MediaDisplay 
                    media={post.media}
                    mediaType={post.mediaType}
                    mode="grid"
                    className="aspect-square"
                />
            </div>

            {/* Content */}
            <div className="p-4 flex-1 flex flex-col">
                {postContent ? (
                    <p className="text-slate-700 text-sm line-clamp-3 whitespace-pre-wrap leading-relaxed mb-auto">
                        {postContent}
                    </p>
                ) : (
                    <p className="text-slate-400 italic text-sm mb-auto">No caption provided</p>
                )}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-4 text-slate-600">
                    <div className="flex items-center gap-1.5" title="Likes">
                        <ThumbsUp size={16} className="group-hover:text-blue-600 transition-colors" />
                        <span className="text-xs font-semibold">{post.engagement?.likes || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5" title="Comments">
                        <MessageCircle size={16} className="group-hover:text-blue-600 transition-colors" />
                        <span className="text-xs font-semibold">{post.engagement?.comments || 0}</span>
                    </div>
                </div>
                <a
                    href={post.link || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-slate-500 hover:text-blue-600 transition-all hover:bg-blue-50 px-2.5 py-1.5 rounded-lg text-xs font-medium group/link"
                >
                    <span>View Post</span>
                    <ExternalLink size={14} className="group-hover/link:translate-x-0.5 transition-transform" />
                </a>
            </div>
        </div>
    );
};

export default PostCard;
