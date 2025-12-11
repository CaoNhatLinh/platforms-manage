import React, { Component } from 'react';
import {
    X, Eye, MousePointer, Link2, UserPlus, ThumbsUp, MessageCircle, Share2,
    Loader2, Search, BarChart2, Info,
    Calendar as CalendarIcon, Clock, Edit2, Copy, Trash2, Share,
    MoreHorizontal, Camera, Image as ImageIcon, ChevronLeft, ChevronRight, Globe, Smile
} from 'lucide-react';
import { format } from 'date-fns';
import { postsService } from '@/common/services/postsService';
import { FACEBOOK_REACTION_ICONS } from '@/common/constants/reactions';
import { PostDetailSkeleton } from '@/components/Skeleton/PostSkeleton';
import Preview from '@/features/posts/components/Preview';
import MediaLightbox from '@/components/MediaLightbox';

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
            commentText: '',
            activeMediaIndex: 0,
            lightboxOpen: false
        };
    }
    toggleEmojiPicker = () => this.setState(prev => ({ showEmojiPicker: !prev.showEmojiPicker }));
    toggleShareModal = () => this.setState(prev => ({ showShareModal: !prev.showShareModal }));
    toggleEditDateModal = () => this.setState(prev => ({ showEditDateModal: !prev.showEditDateModal }));
    handlePrevMedia = (e) => {
        e?.stopPropagation();
        const mediaLength = (this.state.fullPost || this.props.post).media?.length || 0;
        if (mediaLength <= 1) return;
        this.setState(prev => ({
            activeMediaIndex: prev.activeMediaIndex === 0 ? mediaLength - 1 : prev.activeMediaIndex - 1
        }));
    };

    handleNextMedia = (e) => {
        e?.stopPropagation();
        const mediaLength = (this.state.fullPost || this.props.post).media?.length || 0;
        if (mediaLength <= 1) return;
        this.setState(prev => ({
            activeMediaIndex: prev.activeMediaIndex === mediaLength - 1 ? 0 : prev.activeMediaIndex + 1
        }));
    };

    openLightbox = (index = 0) => {
        this.setState({ lightboxOpen: true, activeMediaIndex: index });
    };

    closeLightbox = () => {
        this.setState({ lightboxOpen: false });
    };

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
        if (loading && !fullPost) {
            return <PostDetailSkeleton platform="instagram" />;
        }
        return (
            <div className="w-[65%] h-full p-6 overflow-y-auto bg-white scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-6">Overview</h4>
                {(!loading || fullPost) && (
                    <>
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <MetricCard
                                icon={<Eye size={18} />}
                                label="Views"
                                value={fullPost?.insights?.views || 0}
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<BarChart2 size={18} />}
                                label="Reach"
                                value={fullPost?.insights?.reach || "--"}
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<MousePointer size={18} />}
                                label="Interactions"
                                value={fullPost?.insights?.interactions || (fullPost?.like_count || 0) + (fullPost?.comments_count || 0)}
                                iconBg="bg-transparent"
                                iconColor="text-slate-600"
                                infoIcon
                            />
                            <MetricCard
                                icon={<UserPlus size={18} />}
                                label="Follows"
                                value={fullPost?.insights?.follows || 0}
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
                                <span className="text-4xl font-light text-slate-900">{fullPost?.insights?.views || 0}</span>
                            </div>
                            <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit mb-4">
                                <button
                                    onClick={() => this.setState({ viewsTab: 'total' })}
                                    className={`px - 3 py - 1 text - xs font - medium rounded - md transition - colors ${this.state.viewsTab === 'total'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                        } `}
                                >
                                    Total
                                </button>
                                <button
                                    onClick={() => this.setState({ viewsTab: 'followers' })}
                                    className={`px - 3 py - 1 text - xs font - medium rounded - md transition - colors ${this.state.viewsTab === 'followers'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                        } `}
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
                            <div className="mb-2 text-xl font-bold">{fullPost?.insights?.reach || "--"}</div>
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
                            <div className="text-2xl font-light mb-4">{fullPost?.insights?.interactions || (fullPost?.like_count || 0) + (fullPost?.comments_count || 0)}</div>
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
                                    <p className="font-semibold">{fullPost?.engagement?.totalSave || fullPost?.save_count || 0}</p>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        );
    };
    renderFacebookOverview = (displayPost, fullPost, loading) => {
        if (loading && !fullPost) {
            return <PostDetailSkeleton platform="facebook" />;
        }
        return (
            <div className="w-[65%] h-full p-6 overflow-y-auto bg-white scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-6">Overview</h4>
                {(!loading || fullPost) && (
                    <>
                        <div className="grid grid-cols-4 gap-2 mb-8">
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Views <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">{fullPost?.insights?.views || (fullPost?.insights?.impressions || 0)}</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Interactions <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">{fullPost?.insights?.interactions || ((fullPost?.engagement?.totalReactions || 0) + (fullPost?.engagement?.totalComments || 0) + (fullPost?.engagement?.totalShares || 0))}</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Link clicks <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">{fullPost?.insights?.clicks !== undefined ? fullPost?.insights?.clicks : "--"}</p>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-xs text-slate-500 font-medium mb-1 flex items-center gap-1">
                                    Follows <Info size={12} />
                                </p>
                                <p className="text-2xl font-light text-slate-900">{fullPost?.insights?.follows || 0}</p>
                            </div>
                        </div>
                        {fullPost && (
                            <div className="bg-white rounded-lg p-6 border border-slate-200">
                                <h5 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-1">
                                    Interactions <Info size={12} className="text-slate-400" />
                                </h5>
                                <div className="text-2xl font-light mb-6">{fullPost?.insights?.interactions || ((fullPost?.engagement?.totalReactions || 0) + (fullPost?.engagement?.totalComments || 0) + (fullPost?.engagement?.totalShares || 0))}</div>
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
    // Skeleton cho Feed Preview section
    renderFeedPreviewSkeleton = () => (
        <div className="w-[35%] border-l border-slate-200 p-4 overflow-y-auto bg-slate-50 scrollbar-thin">
            <div className="h-6 w-32 bg-slate-200 rounded mb-4 animate-pulse"></div>
            <div className="bg-white border border-slate-200 rounded-sm overflow-hidden shadow-sm max-w-[400px] mx-auto">
                {/* Header skeleton */}
                <div className="py-3 px-4 border-b border-slate-100">
                    <div className="h-5 w-24 bg-slate-200 rounded mx-auto animate-pulse"></div>
                </div>
                {/* Account info skeleton */}
                <div className="p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse"></div>
                    <div className="flex-1">
                        <div className="h-4 w-24 bg-slate-200 rounded animate-pulse"></div>
                    </div>
                </div>
                {/* Media skeleton */}
                <div className="aspect-square bg-slate-200 animate-pulse"></div>
                {/* Actions skeleton */}
                <div className="p-3">
                    <div className="flex gap-4 mb-3">
                        <div className="w-6 h-6 bg-slate-200 rounded animate-pulse"></div>
                        <div className="w-6 h-6 bg-slate-200 rounded animate-pulse"></div>
                        <div className="w-6 h-6 bg-slate-200 rounded animate-pulse"></div>
                    </div>
                    <div className="h-4 w-16 bg-slate-200 rounded mb-2 animate-pulse"></div>
                    <div className="h-4 w-full bg-slate-200 rounded mb-1 animate-pulse"></div>
                    <div className="h-4 w-3/4 bg-slate-200 rounded animate-pulse"></div>
                </div>
            </div>
        </div>
    );

    renderFeedPreview = (displayPost, loading, fullPost, isInstagram) => {
        // Show skeleton while loading and if no data from API
        if (loading && !fullPost) {
            return this.renderFeedPreviewSkeleton();
        }

        const platform = isInstagram ? 'instagram' : 'facebook';
        const viewPostText = isInstagram ? 'View post on Instagram' : 'View post on Facebook';

        return (
            <div className="w-[35%] border-l border-slate-200 p-4 overflow-y-auto bg-slate-50 scrollbar-thin">
                <h4 className="text-lg font-bold text-slate-900 mb-4">Feed preview</h4>
                <Preview
                    data={{
                        text: displayPost.content || displayPost.message,
                        media: displayPost.media,
                        mediaUrl: displayPost.mediaUrl,
                        thumbnailUrl: displayPost.thumbnailUrl,
                        mediaType: displayPost.mediaType,
                        link: displayPost.sharedLink,
                        title: displayPost.title
                    }}
                    platform={platform}
                    user={displayPost.account}
                    isPublished={true}
                    metrics={{
                        likes: fullPost?.engagement?.totalReactions || fullPost?.like_count || 0,
                        comments: fullPost?.engagement?.totalComments || fullPost?.comments_count || 0,
                        shares: fullPost?.engagement?.totalShares || fullPost?.shares_count || 0,
                        reactionsBreakdown: fullPost?.engagement?.reactionsBreakdown
                    }}
                    loading={loading}
                    postComments={fullPost?.comments}
                    createdAt={displayPost.createdAt}
                    onMediaClick={this.openLightbox}
                />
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
                        {viewPostText}
                    </a>
                </div>
            </div>
        );
    };


    renderStoryPreview = (displayPost) => {
        const mediaList = displayPost.media && displayPost.media.length > 0
            ? displayPost.media
            : (displayPost.mediaUrl ? [{ type: displayPost.mediaType || (displayPost.type === 'video' ? 'video' : 'image'), url: displayPost.mediaUrl, thumbnailUrl: displayPost.thumbnailUrl }] : []);

        const currentIndex = this.state.activeMediaIndex;
        const currentMedia = mediaList[currentIndex] || mediaList[0];

        // Even if no media, show placeholder
        const hasMedia = !!currentMedia;
        const isVideo = currentMedia?.type === 'video';

        return (
            <div className="w-[35%] border-l border-slate-200 p-6 bg-slate-50 flex items-center justify-center min-h-[600px] overflow-hidden relative">
                <div className="w-full max-w-[320px] aspect-[9/16] bg-black rounded-xl shadow-lg overflow-hidden relative font-sans group mx-auto border border-slate-800 select-none">
                    {/* Media */}
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                        {hasMedia ? (
                            isVideo ? (
                                <video
                                    src={currentMedia.url}
                                    className="w-full h-full object-cover"
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                />
                            ) : (
                                <img
                                    src={currentMedia.url || currentMedia.thumbnailUrl}
                                    className="w-full h-full object-cover"
                                    alt="Story Preview"
                                />
                            )
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-500">
                                <div className="text-center">
                                    <ImageIcon size={48} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-xs">No media available</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Overlay */}
                    <div className="absolute inset-0 flex flex-col pointer-events-none">
                        <div className="p-3 pt-4 bg-gradient-to-b from-black/60 to-transparent">
                            {/* Progress Bars */}
                            {mediaList.length > 1 && (
                                <div className="flex gap-1 mb-3">
                                    {mediaList.map((_, idx) => (
                                        <div key={idx} className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden">
                                            <div
                                                className={`h-full transition-all duration-300 ${idx < currentIndex
                                                    ? "bg-white w-full"
                                                    : idx === currentIndex
                                                        ? "bg-white w-full"
                                                        : "w-0"
                                                    }`}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full border border-white/20 overflow-hidden bg-slate-700">
                                        {displayPost.account?.avatar ? (
                                            <img
                                                src={displayPost.account.avatar}
                                                alt={displayPost.account.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs text-white/50">
                                                {displayPost.account?.name?.[0] || 'U'}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-white font-medium text-sm drop-shadow-md">
                                        {displayPost.account?.name || "Your Page"}
                                    </span>
                                    <span className="text-white/60 text-xs ml-1">• {format(new Date(displayPost.publishedAt || displayPost.createdAt || new Date()), 'h:mm a')}</span>
                                </div>
                                <div className="flex gap-4 text-white">
                                    <MoreHorizontal size={20} />
                                    <X size={20} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    {mediaList.length > 1 && (
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-2 pointer-events-auto">
                            <button
                                onClick={this.handlePrevMedia}
                                disabled={currentIndex === 0}
                                className={`w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white transition-all ${currentIndex === 0
                                    ? "opacity-0 cursor-default"
                                    : "opacity-100"
                                    }`}
                            >
                                <ChevronLeft size={20} />
                            </button>
                            <button
                                onClick={this.handleNextMedia}
                                disabled={currentIndex === mediaList.length - 1}
                                className={`w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white transition-all ${currentIndex === mediaList.length - 1
                                    ? "opacity-0 cursor-default"
                                    : "opacity-100"
                                    }`}
                            >
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    renderLightbox = () => {
        if (!this.state.lightboxOpen) return null;

        const displayPost = this.state.fullPost || this.props.post;
        if (!displayPost) return null;

        const mediaList = displayPost.media || (displayPost.mediaUrl ? [{ type: displayPost.mediaType, url: displayPost.mediaUrl, thumbnailUrl: displayPost.thumbnailUrl }] : []);
        const currentMedia = mediaList[this.state.activeMediaIndex];
        const isVideo = currentMedia?.type === 'video' || (displayPost.isReel && mediaList.length === 1);

        if (!currentMedia) return null;

        return (
            <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col animate-in fade-in duration-200" onClick={this.closeLightbox}>
                <button
                    onClick={this.closeLightbox}
                    className="absolute top-4 right-4 text-white/70 hover:text-white z-[101]"
                >
                    <X size={32} />
                </button>

                <div className="flex-1 flex items-center justify-center relative p-4">
                    {/* Media Display */}
                    <div className="relative max-w-full max-h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
                        {isVideo ? (
                            <video
                                src={currentMedia.url}
                                className="max-h-[90vh] max-w-full rounded-md shadow-2xl"
                                controls
                                autoPlay
                            />
                        ) : (
                            <img
                                src={currentMedia.url}
                                alt="Lightbox"
                                className="max-h-[85vh] max-w-full rounded-md shadow-2xl object-contain"
                            />
                        )}
                    </div>

                    {/* Navigation Arrows */}
                    {mediaList.length > 1 && (
                        <>
                            <button
                                onClick={this.handlePrevMedia}
                                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-sm transition-colors"
                            >
                                <ChevronLeft size={32} />
                            </button>
                            <button
                                onClick={this.handleNextMedia}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-sm transition-colors"
                            >
                                <ChevronRight size={32} />
                            </button>
                        </>
                    )}
                </div>

                {/* Footer Info */}
                <div className="p-4 text-center text-white/80 text-sm font-medium">
                    Media {this.state.activeMediaIndex + 1} of {mediaList.length}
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
            <>
                <MediaLightbox
                    isOpen={this.state.lightboxOpen}
                    media={displayPost.media || (displayPost.mediaUrl ? [{ type: displayPost.mediaType, url: displayPost.mediaUrl, thumbnailUrl: displayPost.thumbnailUrl }] : [])}
                    initialIndex={this.state.activeMediaIndex}
                    onClose={this.closeLightbox}
                />
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <div
                        className="bg-white rounded-xl shadow-2xl w-full max-w-7xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col h-[85vh]"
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
                                        {isInstagram ? <Camera size={12} className="text-purple-500" /> : <span className="w-3 h-3 bg-blue-600 rounded-full flex items-center justify-center text-[8px] text-white font-bold">f</span>}
                                        {displayPost.isReel ? 'Reel' : displayPost.type === 'story' ? 'Story' : 'Post'} • {displayPost.createdAt ? `Published on: ${format(new Date(displayPost.createdAt), 'MMM d, yyyy • h:mm a')}` : 'Recently published'}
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
                            {displayPost.type === 'story' || displayPost.isStory
                                ? this.renderStoryPreview(displayPost)
                                : this.renderFeedPreview(displayPost, loading, fullPost, isInstagram)
                            }
                        </div>
                    </div>
                </div>
            </>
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
