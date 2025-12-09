import React, { Component } from 'react';
import {
    X, Eye, MousePointer, Link2, UserPlus, ThumbsUp, MessageCircle, Share2,
    Loader2, Bookmark, Heart, Send, Smile, Image as ImageIcon, Gift,
    MoreHorizontal, Globe, Camera, Search, BarChart2, PieChart, Info,
    Calendar as CalendarIcon, Clock, Edit2, Copy, Trash2, Share
} from 'lucide-react';
import { format } from 'date-fns';
import { postsService } from '@/services/postsService';
import { FACEBOOK_REACTION_ICONS, getTopReactions } from '@/constants/facebookReactions';
class PostDetailModal extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: false,
            fullPost: null,
            error: null,
            viewsTab: 'total',
            showEmojiPicker: false,
            showShareModal: false,
            showEditDateModal: false,
            showActionsMenu: false,
            commentText: ''
        };
    }
    toggleEmojiPicker = () => this.setState(prev => ({ showEmojiPicker: !prev.showEmojiPicker }));
    toggleShareModal = () => this.setState(prev => ({ showShareModal: !prev.showShareModal }));
    toggleEditDateModal = () => this.setState(prev => ({ showEditDateModal: !prev.showEditDateModal }));
    renderShareModal = (displayPost) => {
        if (!this.state.showShareModal) return null;
        return (
            <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
                <div className="bg-white rounded-xl shadow-2xl w-[500px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
                    <div className="relative border-b border-slate-200 py-3 text-center">
                        <h3 className="font-bold text-lg text-slate-900">Share</h3>
                        <button
                            onClick={this.toggleShareModal}
                            className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
                        >
                            <X size={20} className="text-slate-600" />
                        </button>
                    </div>
                    <div className="p-4">
                        <div className="flex items-center gap-3 mb-4">
                            {displayPost.account?.avatar ? (
                                <img src={displayPost.account.avatar} className="w-10 h-10 rounded-full object-cover" />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-200" />
                            )}
                            <div>
                                <div className="font-semibold text-sm text-slate-900">{displayPost.account?.name}</div>
                                <div className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-xs font-semibold text-slate-600 w-fit mt-0.5">
                                    <span>Feed</span>
                                    <span>•</span>
                                    <Globe size={10} />
                                    <span>Public</span>
                                </div>
                            </div>
                        </div>
                        <div className="relative mb-4">
                            <input
                                type="text"
                                placeholder="Say something about this..."
                                className="w-full text-base outline-none placeholder:text-slate-500"
                            />
                            <Smile size={20} className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer" />
                        </div>
                        <div className="flex justify-end mb-4">
                            <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 px-8 rounded-md text-sm transition-colors">
                                Share now
                            </button>
                        </div>
                        <div className="border-t border-slate-100 pt-4">
                            <h4 className="font-semibold text-sm text-slate-900 mb-3">Send in Messenger</h4>
                            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                                {[1, 2, 3, 4, 5, 6].map(i => (
                                    <div key={i} className="flex flex-col items-center gap-1 min-w-[60px]">
                                        <div className="w-12 h-12 rounded-full bg-slate-100"></div>
                                        <div className="w-10 h-2 bg-slate-100 rounded-full"></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="border-t border-slate-100 pt-4 mt-2">
                            <h4 className="font-semibold text-sm text-slate-900 mb-3">Share to</h4>
                            <div className="flex gap-4">
                                <div className="flex flex-col items-center gap-2 cursor-pointer group">
                                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                                        <div className="w-6 h-6 border-2 border-slate-800 rounded-lg"></div>
                                    </div>
                                    <span className="text-xs text-slate-600">Your story</span>
                                </div>
                                <div className="flex flex-col items-center gap-2 cursor-pointer group">
                                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                                        <Link2 size={24} className="text-slate-800" />
                                    </div>
                                    <span className="text-xs text-slate-600">Copy link</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };
    renderEditDateModal = () => {
        if (!this.state.showEditDateModal) return null;
        return (
            <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
                <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
                    <div className="relative border-b border-slate-200 py-3 text-center">
                        <h3 className="font-bold text-lg text-slate-900">Edit Date</h3>
                        <button
                            onClick={this.toggleEditDateModal}
                            className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <X size={20} className="text-slate-500" />
                        </button>
                    </div>
                    <div className="p-4">
                        <p className="text-sm text-slate-700 mb-3 font-medium">Where should this go on your timeline?</p>
                        <div className="border border-slate-300 rounded-lg overflow-hidden mb-4">
                            <div className="flex items-center border-b border-slate-300 p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                                <div className="mr-3 text-slate-500"><CalendarIcon size={20} /></div>
                                <div>
                                    <div className="text-xs text-slate-500 font-semibold">Date</div>
                                    <div className="text-sm text-slate-900 font-medium">Dec 4, 2025</div>
                                </div>
                            </div>
                            <div className="flex items-center p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                                <div className="mr-3 text-slate-500"><Clock size={20} /></div>
                                <div>
                                    <div className="text-xs text-slate-500 font-semibold">Time</div>
                                    <div className="text-sm text-slate-900 font-medium">7:34 AM</div>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                onClick={this.toggleEditDateModal}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-sm transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={this.toggleEditDateModal}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md text-sm transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };
    componentDidUpdate(prevProps) {
        if (this.props.isOpen && this.props.post && (!prevProps.isOpen || prevProps.post?.id !== this.props.post.id)) {
            const isScheduledPost = this.props.post.status === 'SCHEDULED' ||
                (!this.props.post.id?.startsWith('fb_') &&
                    !this.props.post.id?.startsWith('ig_') &&
                    !this.props.post.id?.startsWith('google_'));
            if (isScheduledPost) {
                this.setState({ fullPost: this.props.post, loading: false });
            } else {
                this.fetchPostDetails(this.props.post.id);
            }
        }
    }
    fetchPostDetails = async (postId) => {
        this.setState({ loading: true, error: null, fullPost: null });
        try {
            const details = await postsService.getPostById(postId);
            this.setState({ fullPost: details, loading: false });
        } catch (error) {
            console.error("Failed to fetch post details", error);
            this.setState({ error: "Failed to load details", loading: false });
        }
    };
    renderDataUnavailable = () => (
        <div className="bg-white rounded-lg p-8  mb-6 flex flex-col items-center justify-center text-center">
            <div className="w-24 h-24 mb-4 bg-blue-50 rounded-full flex items-center justify-center text-blue-200">
                <Search size={48} strokeWidth={1.5} />
            </div>
            <h5 className="text-sm font-semibold text-slate-900 mb-1">Data unavailable</h5>
            <p className="text-xs text-slate-500">This data is currently unavailable.</p>
        </div>
    );
    renderInstagramOverview = (displayPost, fullPost, loading) => {
        return (
            <div className="w-[65%] p-6 overflow-y-auto bg-white scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-6">Overview</h4>
                {loading && !fullPost && (
                    <div className="flex justify-center py-12">
                        <Loader2 className="animate-spin text-blue-600" size={32} />
                    </div>
                )}
                {(!loading || fullPost) && (
                    <>
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <MetricCard
                                icon={<Eye size={18} />}
                                label="Views"
                                value="0"
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<BarChart2 size={18} />}
                                label="Reach"
                                value="--"
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<MousePointer size={18} />}
                                label="Interactions"
                                value={(fullPost?.like_count || 0) + (fullPost?.comments_count || 0)}
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<UserPlus size={18} />}
                                label="Follows"
                                value="0"
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                        </div>
                        <div className="bg-white rounded-lg p-4 border border-slate-200 mb-6">
                            <div className="flex items-center justify-between mb-4">
                                <h5 className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                                    Views <Info size={12} className="text-slate-400" />
                                </h5>
                            </div>
                            <div className="flex items-center gap-4 mb-6">
                                <span className="text-4xl font-light text-slate-900">0</span>
                            </div>
                            <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit mb-4">
                                <button
                                    onClick={() => this.setState({ viewsTab: 'total' })}
                                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${this.state.viewsTab === 'total'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Total
                                </button>
                                <button
                                    onClick={() => this.setState({ viewsTab: 'followers' })}
                                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${this.state.viewsTab === 'followers'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Followers
                                </button>
                            </div>
                            <div className="h-48 flex items-center justify-center">
                                {this.renderDataUnavailable()}
                            </div>
                        </div>
                        <div className="mb-6">
                            <h5 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-1">
                                Reach <Info size={12} className="text-slate-400" />
                            </h5>
                            <div className="mb-2 text-xl font-bold">--</div>
                            {this.renderDataUnavailable()}
                        </div>
                        <div className="mb-6">
                            <h5 className="text-sm font-semibold text-slate-700 mb-1">Audience</h5>
                            <p className="text-xs text-slate-500 mb-4 flex items-center gap-1">
                                Age & gender <Info size={12} className="text-slate-400" />
                            </p>
                            {this.renderDataUnavailable()}
                        </div>
                        <div className="bg-white rounded-lg p-4 border border-slate-200">
                            <h5 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1">
                                Interactions <Info size={12} className="text-slate-400" />
                            </h5>
                            <div className="text-2xl font-light mb-4">0</div>
                            <div className="grid grid-cols-4 gap-2">
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 mb-1">Likes</p>
                                    <p className="font-semibold">{fullPost?.engagement?.totalReactions || fullPost?.like_count || 0}</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 mb-1">Comments</p>
                                    <p className="font-semibold">{fullPost?.engagement?.totalComments || fullPost?.comments_count || 0}</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 mb-1">Shares</p>
                                    <p className="font-semibold">{fullPost?.engagement?.totalShares || fullPost?.shares_count || 0}</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-slate-500 mb-1">Saves</p>
                                    <p className="font-semibold">0</p>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        );
    };
    renderFacebookOverview = (displayPost, fullPost, loading) => {
        return (
            <div className="w-[65%] p-6 overflow-y-auto bg-white scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-6">Overview</h4>
                {loading && !fullPost && (
                    <div className="flex justify-center py-12">
                        <Loader2 className="animate-spin text-blue-600" size={32} />
                    </div>
                )}
                {(!loading || fullPost) && (
                    <>
                        <div className="grid grid-cols-4 gap-2 mb-8">
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Views <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">2</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Interactions <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">0</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Link clicks <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">--</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Follows <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">0</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-lg p-6 border border-slate-200 mb-6 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h5 className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                                    Views <Info size={12} className="text-slate-400" />
                                </h5>
                            </div>
                            <div className="text-4xl font-light mb-4">2</div>
                            <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit mb-6">
                                <button className="px-3 py-1 text-xs font-medium bg-white text-slate-900 rounded-md shadow-sm">
                                    Total
                                </button>
                                <button className="px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900">
                                    Followers
                                </button>
                            </div>
                            <div className="h-48 relative border-b border-l border-slate-200 mb-4">
                                <svg className="w-full h-full overflow-visible" preserveAspectRatio="none">
                                    <line x1="0" y1="25%" x2="100%" y2="25%" stroke="#e2e8f0" strokeWidth="1" />
                                    <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#e2e8f0" strokeWidth="1" />
                                    <line x1="0" y1="75%" x2="100%" y2="75%" stroke="#e2e8f0" strokeWidth="1" />
                                    <polyline
                                        points="0,100 50,100 100,100 150,50 200,50 250,50"
                                        fill="none"
                                        stroke="#3b82f6"
                                        strokeWidth="2"
                                    />
                                    <polyline
                                        points="0,80 50,80 80,40 150,40 200,20 250,20"
                                        fill="none"
                                        stroke="#cbd5e1"
                                        strokeWidth="2"
                                    />
                                </svg>
                                <div className="absolute -bottom-6 left-0 w-full flex justify-between text-[10px] text-slate-400">
                                    <span>15m</span>
                                    <span>4h</span>
                                    <span>9h</span>
                                    <span>16h</span>
                                    <span>1d 6h</span>
                                    <span>3d</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-center gap-6 text-xs text-slate-600 mt-8">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-0.5 bg-blue-500"></div>
                                    <span>This post's views</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-0.5 bg-slate-300"></div>
                                    <span>Your typical post views</span>
                                </div>
                            </div>
                        </div>
                        <div className="mb-8">
                            <h5 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1">
                                Viewers <Info size={12} className="text-slate-400" />
                            </h5>
                            <p className="text-2xl font-light text-slate-900">1</p>
                        </div>
                        {fullPost && (
                            <div className="bg-white rounded-lg p-6 border border-slate-200">
                                <h5 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-1">
                                    Interactions <Info size={12} className="text-slate-400" />
                                </h5>
                                <div className="text-2xl font-light mb-6">0</div>
                                <div className="grid grid-cols-4 gap-4">
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                            Likes and reactions <Info size={10} />
                                        </p>
                                        <p className="text-xl font-light">{fullPost.engagement?.totalReactions || fullPost.like_count || 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                            Comments <Info size={10} />
                                        </p>
                                        <p className="text-xl font-light">{fullPost.engagement?.totalComments || fullPost.comments_count || 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                            Shares <Info size={10} />
                                        </p>
                                        <p className="text-xl font-light">{fullPost.engagement?.totalShares || fullPost.shares_count || 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1 flex items-center gap-1">
                                            Saves <Info size={10} />
                                        </p>
                                        <p className="text-xl font-light">0</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        );
    };
    renderInstagramFeedPreview = (displayPost) => {
        return (
            <div className="w-[35%] border-l border-slate-200 p-4 overflow-y-auto bg-slate-50 scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-4">Feed preview</h4>
                <div className="bg-white border border-slate-200 rounded-sm overflow-hidden shadow-sm max-w-[400px] mx-auto">
                    <div className="py-3 px-4 flex justify-center border-b border-slate-100">
                        <span className="font-serif italic text-lg">Instagram</span>
                    </div>
                    <div className="p-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {displayPost.account?.avatar ? (
                                <img
                                    src={displayPost.account.avatar}
                                    alt={displayPost.account.name}
                                    className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                                    <span className="text-slate-500 font-semibold text-xs">
                                        {displayPost.account?.name?.[0] || 'U'}
                                    </span>
                                </div>
                            )}
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-slate-900 leading-none">
                                    {displayPost.account?.name?.toLowerCase().replace(/\s/g, '') || 'username'}
                                </span>
                                {displayPost.location && (
                                    <span className="text-xs text-slate-500">{displayPost.location}</span>
                                )}
                            </div>
                        </div>
                        <MoreHorizontal size={20} className="text-slate-600" />
                    </div>
                    {(displayPost.mediaUrl || displayPost.thumbnailUrl) && (
                        <div className="relative bg-slate-100 aspect-square">
                            {displayPost.mediaType === 'video' || displayPost.isReel ? (
                                <video
                                    src={displayPost.mediaUrl}
                                    poster={displayPost.thumbnailUrl}
                                    className="w-full h-full object-cover"
                                    controls
                                    playsInline
                                />
                            ) : (
                                <img
                                    src={displayPost.mediaUrl || displayPost.thumbnailUrl}
                                    alt="Post media"
                                    className="w-full h-full object-cover"
                                />
                            )}
                        </div>
                    )}
                    <div className="p-3">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-4">
                                <Heart size={24} className="text-slate-800 hover:text-slate-500 cursor-pointer" />
                                <MessageCircle size={24} className="text-slate-800 hover:text-slate-500 cursor-pointer" />
                                <Send size={24} className="text-slate-800 hover:text-slate-500 cursor-pointer" />
                            </div>
                            <Bookmark size={24} className="text-slate-800 hover:text-slate-500 cursor-pointer" />
                        </div>
                        <div className="mb-2">
                            <span className="text-sm font-semibold text-slate-900">
                                {displayPost.like_count || 0} likes
                            </span>
                        </div>
                        {displayPost.content && (
                            <div className="text-sm mb-2">
                                <span className="font-semibold mr-2 text-slate-900">
                                    {displayPost.account?.name?.toLowerCase().replace(/\s/g, '') || 'username'}
                                </span>
                                <div className="text-slate-800 inline">{displayPost.content}</div>
                            </div>
                        )}
                        <div className="text-[10px] text-slate-400 uppercase tracking-wide mb-3">
                            {format(new Date(displayPost.createdAt), 'MMMM d')}
                        </div>
                    </div>
                    <div className="border-t border-slate-100 p-3 flex items-center gap-3">
                        <Smile size={24} className="text-slate-400" />
                        <input
                            type="text"
                            placeholder="Add a comment..."
                            className="flex-1 text-sm outline-none placeholder:text-slate-400"
                            disabled
                        />
                        <span className="text-blue-500 text-sm font-semibold opacity-50">Post</span>
                    </div>
                </div>
                <div className="mt-6 flex justify-center">
                    <a
                        href={displayPost.link || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full max-w-md py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium rounded-md transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                        <div className="w-4 h-4 border border-slate-700 rounded-[4px] flex items-center justify-center">
                            <div className="w-2 h-2 border border-slate-700 rounded-full"></div>
                        </div>
                        View post on Instagram
                    </a>
                </div>
            </div>
        );
    };
    renderFacebookFeedPreview = (displayPost, fullPost) => {
        return (
            <div className="w-[35%] border-l border-slate-200 p-4 overflow-y-auto bg-slate-50 scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-4">Feed preview</h4>
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm max-w-[500px] mx-auto">
                    <div className="p-4 flex items-start justify-between">
                        <div className="flex gap-3">
                            {displayPost.account?.avatar ? (
                                <img
                                    src={displayPost.account.avatar}
                                    alt={displayPost.account.name}
                                    className="w-10 h-10 rounded-full border border-slate-200 object-cover"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                                    <span className="text-slate-500 font-bold text-sm capitalize">
                                        {displayPost.account?.name?.[0] || 'P'}
                                    </span>
                                </div>
                            )}
                            <div>
                                <h4 className="font-semibold text-slate-900 text-sm leading-tight hover:underline cursor-pointer">
                                    {displayPost.account?.name || 'Page Name'}
                                </h4>
                                <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                                    <span>Published by {displayPost.account?.name || 'admin'}</span>
                                    <span>•</span>
                                    <span>{format(new Date(displayPost.createdAt), 'd')}d</span>
                                    <span>•</span>
                                    <Globe size={12} />
                                </div>
                            </div>
                        </div>
                        <MoreHorizontal size={20} className="text-slate-500" />
                    </div>
                    {(displayPost.content || displayPost.message) && (
                        <div className="px-4 pb-3">
                            <div className="text-slate-900 text-sm leading-normal whitespace-pre-wrap">
                                {displayPost.content || displayPost.message}
                            </div>
                        </div>
                    )}
                    {(displayPost.mediaUrl || displayPost.thumbnailUrl) && (
                        <div className="relative bg-slate-100 border-t border-b border-slate-100">
                            {displayPost.mediaType === 'video' || displayPost.isReel ? (
                                <video
                                    src={displayPost.mediaUrl}
                                    poster={displayPost.thumbnailUrl}
                                    className="w-full max-h-[400px] object-contain"
                                    controls
                                    playsInline
                                />
                            ) : (
                                <img
                                    src={displayPost.mediaUrl || displayPost.thumbnailUrl}
                                    alt="Post media"
                                    className="w-full object-contain"
                                />
                            )}
                        </div>
                    )}
                    <div className="px-4">
                        <div className="flex items-center justify-between py-3 border-b border-slate-100">
                            <div className="flex items-center gap-1">
                                {(() => {
                                    const breakdown = fullPost?.engagement?.reactionsBreakdown || {};
                                    const total = fullPost?.engagement?.totalReactions || fullPost?.like_count || 0;

                                    // Sử dụng helper function từ constants
                                    const activeReactions = getTopReactions(breakdown, 3);

                                    // If no breakdown data but has total, show like icon
                                    if (activeReactions.length === 0 && total > 0) {
                                        activeReactions.push({ type: 'like', count: total });
                                    }

                                    return activeReactions.length > 0 ? (
                                        <>
                                            <div className="flex items-center pl-1">
                                                {activeReactions.map((reaction, idx) => (
                                                    <div
                                                        key={reaction.type}
                                                        className="w-[18px] h-[18px] rounded-full flex items-center justify-center relative border-[2px] border-white bg-white box-content"
                                                        style={{ zIndex: 10 - idx, marginLeft: idx > 0 ? '-6px' : 0 }}
                                                    >
                                                        <img
                                                            src={FACEBOOK_REACTION_ICONS[reaction.type]}
                                                            alt={reaction.type}
                                                            className="w-full h-full object-cover rounded-full"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                            <span className="text-sm text-slate-500 hover:underline cursor-pointer ml-2 leading-none mt-0.5">{total}</span>
                                        </>
                                    ) : null;
                                })()}
                            </div>
                            <div className="flex items-center gap-3 text-sm text-slate-500">
                                {(fullPost?.engagement?.totalComments || fullPost?.comments_count) > 0 && (
                                    <span className="hover:underline cursor-pointer">
                                        {fullPost?.engagement?.totalComments || fullPost?.comments_count} comments
                                    </span>
                                )}
                                {(fullPost?.engagement?.totalShares || fullPost?.shares_count) > 0 && (
                                    <span className="hover:underline cursor-pointer">
                                        {fullPost?.engagement?.totalShares || fullPost?.shares_count} shares
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-slate-50 rounded-md transition-colors text-slate-600 font-medium text-sm">
                                <ThumbsUp size={18} />
                                <span>Like</span>
                            </button>
                            <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-slate-50 rounded-md transition-colors text-slate-600 font-medium text-sm">
                                <MessageCircle size={18} />
                                <span>Comment</span>
                            </button>
                            <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-slate-50 rounded-md transition-colors text-slate-600 font-medium text-sm">
                                <Share2 size={18} />
                                <span>Share</span>
                            </button>
                        </div>
                        {fullPost?.comments && fullPost.comments.length > 0 && (
                            <div className="border-t border-slate-100 py-3 space-y-3">
                                {fullPost.comments.map((comment) => (
                                    <div key={comment.id} className="flex gap-2">
                                        <div className="w-8 h-8 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden">
                                            {comment.from?.picture ? (
                                                <img src={comment.from.picture} className="w-full h-full object-cover" alt="" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-bold">
                                                    {comment.from?.name?.[0] || 'U'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-slate-100 rounded-2xl px-3 py-2">
                                                <p className="text-sm font-semibold text-slate-900">{comment.from?.name || 'User'}</p>
                                                <p className="text-sm text-slate-800">{comment.message}</p>
                                            </div>
                                            <div className="flex items-center gap-3 mt-1 ml-3 text-xs text-slate-500">
                                                <span className="font-semibold hover:underline cursor-pointer">Like</span>
                                                <span className="font-semibold hover:underline cursor-pointer">Reply</span>
                                                {comment.likeCount > 0 && (
                                                    <span className="flex items-center gap-1">
                                                        <ThumbsUp size={10} className="text-blue-500 fill-current" />
                                                        {comment.likeCount}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="py-3 border-t border-slate-100 flex gap-2">
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex-shrink-0 relative overflow-hidden">
                                {displayPost.account?.avatar && (
                                    <img src={displayPost.account.avatar} className="w-full h-full object-cover" />
                                )}
                            </div>
                            <div className="flex-1 bg-slate-100 rounded-2xl px-3 py-2 flex items-center gap-2">
                                <input
                                    type="text"
                                    placeholder={`Comment as ${displayPost.account?.name || 'Page'}...`}
                                    className="bg-transparent border-none outline-none text-sm w-full placeholder:text-slate-500"
                                    disabled
                                />
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Smile size={16} className="cursor-pointer hover:text-slate-700" />
                                    <Camera size={16} className="cursor-pointer hover:text-slate-700" />
                                    <Gift size={16} className="cursor-pointer hover:text-slate-700" />
                                    <div className="w-4 h-4 border border-slate-400 rounded text-[8px] flex items-center justify-center font-bold cursor-pointer hover:border-slate-600 hover:text-slate-700">
                                        GIF
                                    </div>
                                    <div className="w-4 h-4 bg-slate-300 rounded-sm cursor-pointer hover:bg-slate-400"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="mt-4 flex justify-center">
                    <a
                        href={displayPost.link || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full max-w-xl py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-md transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                        <div className="w-4 h-4 border border-slate-700 rounded-[2px] flex items-center justify-center">
                            <div className="w-2 h-2 border-t-2 border-r-2 border-slate-700 transform rotate-45"></div>
                        </div>
                        View post on Facebook
                    </a>
                </div>
            </div>
        );
    };
    render() {
        const { post, isOpen, onClose } = this.props;
        const { loading, fullPost } = this.state;
        if (!isOpen || !post) return null;
        const displayPost = fullPost || post;
        const isInstagram = displayPost.platform === 'instagram';
        return (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            >
                <div
                    className="bg-white rounded-xl shadow-2xl w-full max-w-7xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-shrink-0 bg-white">
                        <div className="flex items-center gap-4">
                            {displayPost.account?.avatar ? (
                                <img
                                    src={displayPost.account.avatar}
                                    alt={displayPost.account.name}
                                    className="w-10 h-10 rounded-full object-cover"
                                />
                            ) : (
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isInstagram
                                    ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500'
                                    : 'bg-blue-600'
                                    }`}>
                                    {isInstagram ? <Camera className="text-white" size={20} /> : <span className="text-white font-bold">f</span>}
                                </div>
                            )}
                            <div>
                                <h3 className="font-semibold text-slate-900">
                                    {displayPost.account?.name || 'Post Details'}
                                </h3>
                                <p className="text-sm text-slate-500 flex items-center gap-1">
                                    {isInstagram ? <Camera size={12} className="text-purple-500" /> : <div className="w-3 h-3 bg-blue-600 rounded-full flex items-center justify-center text-[8px] text-white font-bold">f</div>}
                                    {displayPost.isReel ? 'Reel' : 'Post'} • Published on: {format(new Date(displayPost.createdAt), 'MMM d, yyyy • h:mm a')}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 relative">
                            <button
                                onClick={() => this.setState(prev => ({ showActionsMenu: !prev.showActionsMenu }))}
                                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
                            >
                                <MoreHorizontal size={20} />
                            </button>
                            {this.state.showActionsMenu && (
                                <>
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => this.setState({ showActionsMenu: false })}
                                    />
                                    <div className="absolute right-12 top-0 z-20 bg-white rounded-lg shadow-xl border border-slate-200 py-1 min-w-[160px]">
                                        <button
                                            onClick={() => {
                                                this.setState({ showActionsMenu: false });
                                                const isPublished = displayPost.status !== 'SCHEDULED';
                                                this.props.onEdit && this.props.onEdit({ ...displayPost, isPublished });
                                            }}
                                            className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3"
                                        >
                                            <Edit2 size={16} />
                                            Edit post
                                        </button>
                                        <button
                                            onClick={() => {
                                                this.setState({ showActionsMenu: false });
                                                this.props.onDuplicate && this.props.onDuplicate(displayPost);
                                            }}
                                            className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3"
                                        >
                                            <Copy size={16} />
                                            Duplicate post
                                        </button>
                                        <button
                                            onClick={() => {
                                                this.setState({ showActionsMenu: false });
                                                if (window.confirm('Are you sure you want to delete this post?')) {
                                                    this.props.onDelete && this.props.onDelete(displayPost);
                                                }
                                            }}
                                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3"
                                        >
                                            <Trash2 size={16} />
                                            Delete post
                                        </button>
                                        {displayPost.status !== 'SCHEDULED' && (
                                            <button
                                                onClick={() => {
                                                    this.setState({ showActionsMenu: false });
                                                    this.props.onReshare && this.props.onReshare(displayPost);
                                                }}
                                                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3"
                                            >
                                                <Share size={16} />
                                                Reshare to story
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-hidden flex">
                        {isInstagram
                            ? this.renderInstagramOverview(displayPost, fullPost, loading)
                            : this.renderFacebookOverview(displayPost, fullPost, loading)
                        }
                        {isInstagram
                            ? this.renderInstagramFeedPreview(displayPost)
                            : this.renderFacebookFeedPreview(displayPost, fullPost)
                        }
                    </div>
                </div>
            </div>
        );
    }
}
const MetricCard = ({ label, value, infoIcon }) => (
    <div className="flex flex-col">
        <div className="flex items-center gap-1 mb-1">
            <span className="text-sm font-semibold text-slate-900">{label}</span>
            {infoIcon && <Info size={12} className="text-slate-400" />}
        </div>
        <p className="text-3xl font-light text-slate-900">{value}</p>
    </div>
);
export default PostDetailModal;
