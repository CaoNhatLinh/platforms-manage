import React, { Component } from "react";
import { withRouter, withUser } from "@/common/utils/hocs";
import { getConnectedAccounts } from "@/features/accounts/services/accountService";
import { format } from "date-fns";
import {
    Loader2,
    Calendar,
    List,
    LayoutGrid,
    Link as LinkIcon,
    Instagram,
    Facebook,
    ThumbsUp,
    MessageCircle,
    Share2,
    Video,
    Image as ImageIcon,
    FileText,
    Layers,
} from "lucide-react";
import PostCard from "@/features/posts/components/PostCard";
import PostListSkeleton, { PostGridSkeleton } from "@/components/Skeleton/PostSkeleton";
import { postsService } from "@/common/services/postsService";
class Posts extends Component {
    constructor(props) {
        super(props);
        this.state = {
            posts: [],
            isLoading: true,
            isLoadingMore: false,
            error: null,
            pageName: "",
            filter: "ALL",
            viewMode: "list",
            page: 1,
            hasMore: true,
        };
        this.loaderRef = React.createRef();
        this.observer = null;
    }
    componentDidMount() {
        this.fetchPosts(1);
        this.setupIntersectionObserver();
    }
    componentWillUnmount() {
        if (this.observer) {
            this.observer.disconnect();
        }
    }
    setupIntersectionObserver = () => {
        this.observer = new IntersectionObserver(
            (entries) => {
                const target = entries[0];
                if (target.isIntersecting && this.state.hasMore && !this.state.isLoading && !this.state.isLoadingMore) {
                    this.loadMorePosts();
                }
            },
            {
                root: null,
                rootMargin: "20px",
                threshold: 0.1,
            }
        );
        if (this.loaderRef.current) {
            this.observer.observe(this.loaderRef.current);
        }
    };
    componentDidUpdate(prevProps) {
        const prevAccountId = prevProps.searchParams.get("accountId");
        const currAccountId = this.props.searchParams.get("accountId");
        if (prevAccountId !== currAccountId || prevProps.user !== this.props.user) {
            this.fetchPosts(1);
        }
        if (this.loaderRef.current) {
            if (this.observer) {
                this.observer.disconnect();
            }
            this.setupIntersectionObserver();
        }
    }
    loadMorePosts = () => {
        const { page } = this.state;
        this.fetchPosts(page + 1);
    };
    fetchPosts = async (page = 1) => {
        const { user, searchParams } = this.props;
        const accountId = searchParams.get("accountId");
        const accountName = searchParams.get("name");
        const LIMIT = 15;
        if (!user || !accountId) {
            this.setState({
                isLoading: false,
                error: "Select an account to view posts",
            });
            return;
        }
        const isLoadMore = page > 1;
        this.setState({
            isLoading: !isLoadMore,
            isLoadingMore: isLoadMore,
            error: null,
            pageName: accountName || "Account",
        });
        try {
            if (page === 1) {
                const accounts = await getConnectedAccounts();
                const currentAccount = accounts.find((a) => a.id === accountId);
                if (!currentAccount) {
                    throw new Error("Account not found or you don't have permission");
                }
            }
            const result = await postsService.getPosts({
                accountId,
                page,
                limit: LIMIT,
                status: 'published'
            });
            const accountPosts = result.posts;
            const mappedPosts = accountPosts
                .map((post) => ({
                    ...post,
                    full_picture: post.thumbnailUrl || post.mediaUrls?.[0] || post.mediaUrl,
                    message: post.content,
                    caption: post.content,
                    pageName: post.account?.name || post.accountName,
                    pageId: post.providerId,
                    created_time: post.createdAt,
                    permalink_url: post.link,
                    permalink: post.link,
                    like_count: post.like_count || 0,
                    comments_count: post.comments_count || 0,
                    shares_count: post.shares_count || 0,
                    media_type: post.mediaType?.toUpperCase() || post.platformSpecific?.media_type,
                    media_product_type: post.isReel ? 'REELS' : post.platformSpecific?.media_product_type,
                    status_type: post.platformSpecific?.status_type,
                    account: post.account,
                }))
                .sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
            this.setState(prevState => ({
                posts: isLoadMore ? [...prevState.posts, ...mappedPosts] : mappedPosts,
                isLoading: false,
                isLoadingMore: false,
                page,
                hasMore: mappedPosts.length === LIMIT
            }));
        } catch (error) {
            console.error("Failed to fetch posts", error);
            this.setState({
                isLoading: false,
                isLoadingMore: false,
                error: error.message || "Failed to load posts. Please try again.",
            });
        }
    };
    getFilteredPosts = () => {
        const { posts, filter } = this.state;
        if (filter === "ALL") return posts;
        return posts.filter((post) => {
            const isInstagram = post.platform === "instagram";
            if (filter === "PHOTOS") {
                if (isInstagram)
                    return (
                        post.media_type === "IMAGE" || post.media_type === "CAROUSEL_ALBUM"
                    );
                return (
                    post.status_type === "added_photos" ||
                    post.status_type === "mobile_status_update"
                );
            }
            if (filter === "REELS") {
                if (isInstagram) return post.media_product_type === "REELS";
                return post.status_type === "added_video";
            }
            if (filter === "STORIES") {
                if (isInstagram) return post.media_product_type === "STORY";
                return post.status_type === "shared_story";
            }
            if (filter === "LINKS") {
                if (isInstagram) return false;
                return post.status_type === "shared_story" || post.mediaType === "link" || post.media_type === "LINK";
            }
            return true;
        });
    };
    renderListView = (posts) => {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 font-semibold text-slate-700">
                                Content
                            </th>
                            <th className="px-6 py-4 font-semibold text-slate-700 w-40">
                                Stats
                            </th>
                            <th className="px-6 py-4 font-semibold text-slate-700 w-40">
                                Date
                            </th>
                            <th className="px-6 py-4 font-semibold text-slate-700 w-24">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {posts.map((post) => {
                            let typeLabel = "Post";
                            let TypeIcon = FileText;
                            const type = (
                                post.media_product_type ||
                                post.media_type ||
                                ""
                            ).toUpperCase();
                            const statusType = (post.status_type || "").toLowerCase();
                            if (post.isDraft) {
                                typeLabel = "Draft";
                                TypeIcon = FileText;
                            } else if (type === "REELS") {
                                typeLabel = "Reel";
                                TypeIcon = Video;
                            } else if (type === "VIDEO" || statusType === "added_video") {
                                typeLabel = "Video";
                                TypeIcon = Video;
                            } else if (type === "CAROUSEL" || type === "CAROUSEL_ALBUM" || type === "ALBUM") {
                                typeLabel = "Carousel";
                                TypeIcon = Layers;
                            } else if (
                                type === "IMAGE" ||
                                type === "PHOTO" ||
                                statusType === "added_photos"
                            ) {
                                typeLabel = "Photo";
                                TypeIcon = ImageIcon;
                            } else if (type === "LINK" || statusType === "shared_story") {
                                typeLabel = "Link";
                                TypeIcon = LinkIcon;
                            } else if (
                                type === "TEXT" ||
                                (statusType === "mobile_status_update" && !post.full_picture)
                            ) {
                                typeLabel = "Text";
                                TypeIcon = FileText;
                            }
                            const authorAvatar = post.account?.avatarUrl || null;
                            return (
                                <tr
                                    key={post.id}
                                    className="hover:bg-slate-50 transition-colors group"
                                >
                                    <td className="px-6 py-4">
                                        <div className="flex items-start gap-4">
                                            <div className="relative w-14 h-14 flex-shrink-0">
                                                {post.full_picture ? (
                                                    <img
                                                        src={post.full_picture}
                                                        alt=""
                                                        className="w-full h-full object-cover rounded-lg border border-slate-200"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                                                        <TypeIcon size={20} />
                                                    </div>
                                                )}
                                                <div className="absolute -bottom-1 -right-1 p-0.5 bg-white rounded-full shadow-sm">
                                                    {post.platform === "instagram" ? (
                                                        <div className="p-0.5 bg-pink-50 rounded-full text-pink-600">
                                                            <Instagram size={12} />
                                                        </div>
                                                    ) : (
                                                        <div className="p-0.5 bg-blue-50 rounded-full text-blue-600">
                                                            <Facebook size={12} />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                {post.message || post.caption || post.content ? (
                                                    <p className="text-slate-900 font-medium line-clamp-1 mb-1.5 text-base">
                                                        {post.message || post.caption || post.content}
                                                    </p>
                                                ) : (
                                                    <p className="text-slate-400 italic line-clamp-1 mb-1.5 text-sm">
                                                        This post has no text
                                                    </p>
                                                )}
                                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                                    <div className="flex items-center gap-1 font-medium text-slate-600">
                                                        <TypeIcon size={14} className="text-slate-500" />
                                                        <span>{typeLabel}</span>
                                                    </div>
                                                    <span>•</span>
                                                    <div className="flex items-center gap-1.5">
                                                        {authorAvatar ? (
                                                            <img
                                                                src={authorAvatar}
                                                                alt={post.pageName}
                                                                className="w-4 h-4 rounded-full object-cover border border-slate-200"
                                                                onError={(e) => {
                                                                    e.target.src =
                                                                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23cbd5e1'%3E%3Ccircle cx='12' cy='12' r='12'/%3E%3C/svg%3E";
                                                                }}
                                                            />
                                                        ) : (
                                                            <div className="w-4 h-4 rounded-full bg-slate-200 border border-slate-300" />
                                                        )}
                                                        <span className="truncate max-w-[150px]">
                                                            {post.pageName || "Unknown"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col gap-1 text-slate-500 text-xs">
                                            <div className="flex items-center gap-1.5">
                                                <ThumbsUp size={12} /> {post.like_count || 0} Likes
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <MessageCircle size={12} /> {post.comments_count || 0}{" "}
                                                Comments
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">
                                        {post.created_time &&
                                            format(new Date(post.created_time), "MMM d, yyyy")}
                                        <div className="text-xs text-slate-400 mt-0.5">
                                            {post.created_time &&
                                                format(new Date(post.created_time), "h:mm a")}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <a
                                            href={post.permalink_url || post.permalink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                                        >
                                            <Share2 size={16} />
                                        </a>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    };
    render() {
        const { isLoading, isLoadingMore, hasMore, error, pageName, filter, viewMode } = this.state;
        const filteredPosts = this.getFilteredPosts();
        const filters = [
            { id: "ALL", label: "All Posts" },
            { id: "PHOTOS", label: "Photos" },
            { id: "REELS", label: "Reels & Videos" },
            { id: "STORIES", label: "Stories" },
            { id: "LINKS", label: "Links" },
        ];
        if (isLoading) {
            return (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
            );
        }
        if (error) {
            return (
                <div className="text-center p-8 bg-red-50 rounded-lg m-6">
                    <p className="text-red-600">{error}</p>
                </div>
            );
        }
        return (
            <div className="p-6 max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{pageName}</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                            <button
                                onClick={() => this.setState({ viewMode: "list" })}
                                className={`p-2 rounded-md transition-all ${viewMode === "list"
                                    ? "bg-white text-blue-600 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700"
                                    }`}
                            >
                                <List size={18} />
                            </button>
                            <button
                                onClick={() => this.setState({ viewMode: "grid" })}
                                className={`p-2 rounded-md transition-all ${viewMode === "grid"
                                    ? "bg-white text-blue-600 shadow-sm"
                                    : "text-slate-500 hover:text-slate-700"
                                    }`}
                            >
                                <LayoutGrid size={18} />
                            </button>
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                            {filters.map((f) => (
                                <button
                                    key={f.id}
                                    onClick={() => this.setState({ filter: f.id })}
                                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${filter === f.id
                                        ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                {filteredPosts.length === 0 ? (
                    <div className="text-center py-16 bg-slate-50 rounded-2xl border border-slate-200 border-dashed">
                        <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                            <Calendar className="text-slate-400" size={24} />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900 mb-1">
                            No posts found
                        </h3>
                        <p className="text-slate-500">
                            Try changing the filter or create a new post.
                        </p>
                    </div>
                ) : viewMode === "grid" ? (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredPosts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    this.renderListView(filteredPosts)
                )}
                {hasMore && (
                    <div ref={this.loaderRef} className="py-4 w-full">
                        {(isLoadingMore || isLoading) ? (
                            viewMode === 'grid' ? (
                                <PostGridSkeleton count={4} />
                            ) : (
                                <PostListSkeleton count={4} />
                            )
                        ) : (
                            <div className="h-4 w-full" />
                        )}
                    </div>
                )}
            </div>
        );
    }
}
const PostsWithContext = withUser(withRouter(Posts));
export default PostsWithContext;
