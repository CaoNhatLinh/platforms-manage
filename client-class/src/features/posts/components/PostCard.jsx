
import { format } from 'date-fns';
import {
    ThumbsUp,
    MessageCircle,
    Play,
    Layers,
    Link as LinkIcon,
    Instagram,
    Facebook,
    FileText,
    Image as ImageIcon,
    Video,
    ExternalLink
} from 'lucide-react';
const PostCard = ({ post }) => {
    const getPostTypeInfo = () => {
        if (post.isDraft) return { label: 'Draft', icon: FileText, color: 'text-yellow-600', bg: 'bg-yellow-50' };
        if (post.platform === 'instagram') {
            if (post.media_product_type === 'REELS') return { label: 'Reel', icon: Video, color: 'text-pink-600', bg: 'bg-pink-50' };
            if (post.media_product_type === 'STORY') return { label: 'Story', icon: Layers, color: 'text-orange-600', bg: 'bg-orange-50' };
            if (post.media_type === 'CAROUSEL_ALBUM') return { label: 'Carousel', icon: Layers, color: 'text-purple-600', bg: 'bg-purple-50' };
            if (post.media_type === 'VIDEO') return { label: 'Video', icon: Video, color: 'text-blue-600', bg: 'bg-blue-50' };
            return { label: 'Photo', icon: ImageIcon, color: 'text-emerald-600', bg: 'bg-emerald-50' };
        } else {
            if (post.status_type === 'added_video') return { label: 'Video', icon: Video, color: 'text-blue-600', bg: 'bg-blue-50' };
            if (post.status_type === 'shared_story' || post.mediaType === 'link' || post.media_type === 'LINK') return { label: 'Link', icon: LinkIcon, color: 'text-sky-600', bg: 'bg-sky-50' };
            if (post.status_type === 'mobile_status_update' && !post.full_picture) return { label: 'Text', icon: FileText, color: 'text-slate-600', bg: 'bg-slate-50' };
            return { label: 'Post', icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-50' };
        }
    };
    const typeInfo = getPostTypeInfo();
    const TypeIcon = typeInfo.icon;
    const accountName = post.account?.name || post.pageName || 'Unknown Account';
    const accountAvatar = post.account?.avatarUrl || post.account?.avatar;
    const postContent = post.message || post.caption || (typeInfo.label === 'Text' ? post.content : '');
    const renderMedia = () => {
        if (post.children && post.children.length > 0) {
            const firstChild = post.children[0];
            const remaining = post.children.length - 1;
            return (
                <div className="relative aspect-square bg-slate-100 group cursor-pointer overflow-hidden">
                    <img
                        src={firstChild.media_url || firstChild.thumbnail_url}
                        alt="Carousel item"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    {remaining > 0 && (
                        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm border border-white/10">
                            <Layers size={12} /> +{remaining}
                        </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-black/60 text-white p-1.5 rounded-full backdrop-blur-sm border border-white/10">
                        <Layers size={14} />
                    </div>
                </div>
            );
        }
        if (typeInfo.label === 'Reel' || typeInfo.label === 'Video') {
            return (
                <div className="relative aspect-[4/5] bg-slate-900 flex items-center justify-center group cursor-pointer overflow-hidden">
                    {post.full_picture || post.thumbnailUrl ? (
                        <img
                            src={post.full_picture || post.thumbnailUrl}
                            alt="Video thumbnail"
                            className="w-full h-full object-cover opacity-90 transition-opacity duration-300 group-hover:opacity-75"
                        />
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900" />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white/20 backdrop-blur-md p-3.5 rounded-full group-hover:scale-110 transition-transform duration-300 border border-white/20 shadow-lg">
                            <Play fill="white" className="text-white w-6 h-6 ml-0.5" />
                        </div>
                    </div>
                    <div className="absolute top-2 right-2 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-sm border border-white/10">
                        {typeInfo.label}
                    </div>
                </div>
            );
        }
        if (typeInfo.label === 'Link') {
            return (
                <div className="bg-slate-50 border-b border-slate-100 group cursor-pointer overflow-hidden">
                    {post.full_picture && (
                        <div className="aspect-video w-full overflow-hidden relative">
                            <img
                                src={post.full_picture}
                                alt="Link preview"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                        </div>
                    )}
                    <div className="p-3 bg-slate-50 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 text-blue-600 text-xs font-semibold mb-1 uppercase tracking-wide">
                            <LinkIcon size={12} />
                            <span>External Link</span>
                        </div>
                        <p className="text-slate-900 text-sm font-medium truncate">{post.name || post.caption || 'Link Content'}</p>
                    </div>
                </div>
            );
        }
        if (typeInfo.label === 'Draft' || typeInfo.label === 'Text') {
            if (post.full_picture) {
                return (
                    <div className="aspect-square bg-slate-100 group cursor-pointer overflow-hidden relative">
                        <img
                            src={post.full_picture}
                            alt="Content"
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        {typeInfo.label === 'Draft' && (
                            <div className="absolute top-2 right-2 bg-yellow-400/90 text-yellow-900 text-xs font-bold px-2.5 py-1 rounded-full shadow-sm backdrop-blur-sm">
                                DRAFT
                            </div>
                        )}
                    </div>
                );
            }
            return (
                <div className="aspect-video bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col items-center justify-center text-slate-400 p-6 text-center border-b border-slate-100">
                    <FileText size={32} className="mb-2 opacity-50" />
                    <span className="text-xs font-medium uppercase tracking-wider opacity-70">
                        {typeInfo.label === 'Draft' ? 'Draft Post' : 'Text Post'}
                    </span>
                </div>
            );
        }
        if (post.full_picture) {
            return (
                <div className="aspect-square bg-slate-100 group cursor-pointer overflow-hidden">
                    <img
                        src={post.full_picture}
                        alt="Post content"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                </div>
            );
        }
        return null;
    };
    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col h-full group">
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
                                <span>{post.created_time ? format(new Date(post.created_time), 'MMM d, yyyy') : 'No date'}</span>
                                <span>•</span>
                                <div className="flex items-center gap-1">
                                    <TypeIcon size={10} className={typeInfo.color} />
                                    <span className="font-medium">{typeInfo.label}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="relative bg-slate-50">
                    {renderMedia()}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                    {postContent ? (
                        <p className="text-slate-700 text-sm line-clamp-3 whitespace-pre-wrap leading-relaxed mb-auto">
                            {postContent}
                        </p>
                    ) : (
                        <p className="text-slate-400 italic text-sm mb-auto">No caption provided</p>
                    )}
                </div>
                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-4 text-slate-600">
                        <div className="flex items-center gap-1.5" title="Likes">
                            <ThumbsUp size={16} className="group-hover:text-blue-600 transition-colors" />
                            <span className="text-xs font-semibold">{post.like_count || 0}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Comments">
                            <MessageCircle size={16} className="group-hover:text-blue-600 transition-colors" />
                            <span className="text-xs font-semibold">{post.comments_count || 0}</span>
                        </div>
                    </div>
                    <a
                        href={post.permalink_url || post.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-slate-500 hover:text-blue-600 transition-all hover:bg-blue-50 px-2.5 py-1.5 rounded-lg text-xs font-medium group/link"
                    >
                        <span>View Post</span>
                        <ExternalLink size={14} className="group-hover/link:translate-x-0.5 transition-transform" />
                    </a>
                </div>
            </div>
        </>
    );
};
export default PostCard;
