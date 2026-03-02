import React, { Component } from "react";
import { withRouter, withUser } from "@/shared/hoc";
import { logError } from "@/shared/utils/logger";
import { getConnectedAccounts } from "@/modules/social/features/accounts/services/accountService";
import {
  Stack,
  Button,
  Grid,
  Section,
  Alert,
  EmptyState,
  LoadingSpinner,
  DateRangePicker,
} from "@/shared/components/ui";
import { HiListBullet } from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";
import PostCard from "@/modules/social/features/posts/components/PostCard";
import PostListSkeleton, {
  PostGridSkeleton,
} from "@/shared/components/Skeleton/PostSkeleton";
import PostListView from "@/modules/social/features/posts/components/PostListView";
import { postsService } from "@/shared/services/postsService";

import { filterPosts } from "@/modules/social/features/posts/utils/postFilter";
import PostDetailModal from "@/modules/social/features/planner/components/PostDetailModal";
import { postsQueueManager } from "@/shared/services/postsQueueManager";
import { truncateText } from "@/shared/utils/formatters";
import { toast } from "react-hot-toast";
import {
  getDeleteCapability,
  detectPostType,
} from "@/shared/constants/apiLimitations";

class Posts extends Component {
  constructor(props) {
    super(props);

    // Initialize date range - All Time (no filter)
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
      nextCursor: null, // Store cursor for pagination
      startDate: null,
      endDate: null,
      accounts: [], // Add accounts state
      selectedPost: null,
      isDetailModalOpen: false,
    };
    this.observer = null;
    this.loaderNode = null;
  }

  componentDidMount() {
    this.fetchPosts(1);
  }

  componentWillUnmount() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  setLoaderRef = (node) => {
    this.loaderNode = node;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (node) {
      this.observer = new IntersectionObserver(
        (entries) => {
          const target = entries[0];
          if (
            target.isIntersecting &&
            this.state.hasMore &&
            !this.state.isLoading &&
            !this.state.isLoadingMore
          ) {
            this.loadMorePosts();
          }
        },
        {
          root: null,
          rootMargin: "200px", // Load earlier
          threshold: 0.1,
        },
      );
      this.observer.observe(node);
    }
  };

  componentDidUpdate(prevProps, prevState) {
    const prevAccountId = prevProps.params?.accountId;
    const currAccountId = this.props.params?.accountId;

    // ✅ GUARD: Prevent fetch during active loading
    const isLoading = this.state.isLoading || this.state.isLoadingMore;

    // Refetch if account or date range changes (with loading guard)
    const shouldRefetch =
      prevAccountId !== currAccountId ||
      prevProps.user !== this.props.user ||
      prevState.startDate !== this.state.startDate ||
      prevState.endDate !== this.state.endDate;

    if (shouldRefetch && !isLoading) {
      this.fetchPosts(1);
    }

    // Force re-observation when loading finishes to verify if we still need to load more
    // This handles the case where loaded content didn't push the loader out of view
    if (
      prevState.isLoadingMore &&
      !this.state.isLoadingMore &&
      this.state.hasMore
    ) {
      if (this.observer && this.loaderNode) {
        this.observer.unobserve(this.loaderNode);
        this.observer.observe(this.loaderNode);
      }
    }
  }

  loadMorePosts = () => {
    const { page } = this.state;
    this.fetchPosts(page + 1);
  };

  handleDateRangeChange = ({ startDate, endDate }) => {
    this.setState({ startDate, endDate });
  };

  fetchPosts = async (page = 1) => {
    const { user, params } = this.props;
    const accountId = params.accountId;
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
    });
    try {
      if (page === 1) {
        const result = await getConnectedAccounts();
        let accounts = result.data || [];

        if (accounts.length === 0) {
          this.setState({
            isLoading: false,
            error:
              "No connected accounts found. Please connect a social media account first.",
          });
          return;
        }

        const currentAccount = accounts.find((a) => a.id === accountId);
        if (!currentAccount) {
          logError("Account not found", {
            accountId,
            availableAccounts: accounts.map((a) => ({
              id: a.id,
              name: a.name,
            })),
          });
          this.setState({
            isLoading: false,
            error:
              "Account not found or you don't have permission to view its posts",
          });
          return;
        }
        this.setState({ pageName: currentAccount.name || "Account", accounts });
      }
      const result = await postsService.getPosts({
        accountId,
        page,
        limit: LIMIT,
        status: "published",
        cursor: isLoadMore ? this.state.nextCursor : undefined, // Send cursor for pagination
      });
      if (!result.success) {
        throw new Error(result.message || "Failed to load posts");
      }
      const accountPosts = result.data;
      const nextCursor = result.meta?.nextCursor; // Extract cursor from response

      const mappedPosts = accountPosts
        .map((post) => {
          const thumbnail =
            post.media?.[0]?.thumbnailUrl || post.media?.[0]?.url || null;
          const likes = post.engagement?.likes ?? post.like_count ?? 0;
          const comments =
            post.engagement?.comments ?? post.comments_count ?? 0;
          const shares = post.engagement?.shares ?? post.shares_count ?? 0;
          const views = post.engagement?.views ?? 0;

          return {
            ...post,
            full_picture: thumbnail,
            message: post.content,
            caption: post.content,
            pageName: post.account?.name || post.accountName,
            pageId: post.providerId,
            created_time: post.createdAt,
            permalink_url: post.permalink,
            permalink: post.permalink,
            like_count: likes,
            comments_count: comments,
            shares_count: shares,
            view_count: views,
            media_type:
              post.mediaType?.toUpperCase() ||
              post.platformSpecific?.media_type,
            media_product_type: post.isReel
              ? "REELS"
              : post.platformSpecific?.media_product_type,
            status_type: post.platformSpecific?.status_type,
            account: post.account,
          };
        })
        .sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
      this.setState((prevState) => ({
        posts: isLoadMore ? [...prevState.posts, ...mappedPosts] : mappedPosts,
        isLoading: false,
        isLoadingMore: false,
        page,
        nextCursor, // Store cursor for next request
        hasMore: !!nextCursor, // Has more if cursor exists
      }));
    } catch (error) {
      logError("Failed to fetch posts", error);
      this.setState({
        isLoading: false,
        isLoadingMore: false,
        error: error.message || "Failed to load posts. Please try again.",
      });
    }
  };

  getFilteredPosts = () => {
    const { posts, filter, startDate, endDate } = this.state;
    return filterPosts(posts, filter, startDate, endDate);
  };

  handleOpenDetail = (post) => {
    this.setState({ selectedPost: post, isDetailModalOpen: true });
  };

  handleCloseDetail = () => {
    this.setState({ selectedPost: null, isDetailModalOpen: false });
  };

  render() {
    const {
      isLoading,
      isLoadingMore,
      hasMore,
      error,
      pageName,
      filter,
      viewMode,
      startDate,
      endDate,
    } = this.state;

    const filteredPosts = this.getFilteredPosts();
    const filters = [
      { id: "ALL", label: "All Posts" },
      { id: "PHOTOS", label: "Photos" },
      { id: "REELS", label: "Reels & Videos" },
      { id: "STORIES", label: "Stories" },
      { id: "LINKS", label: "Links" },
    ];

    if (isLoading && filteredPosts.length === 0) {
      return (
        <Section className="w-full">
          <Stack gap={8}>
            {/* Header Skeleton */}
            <Stack
              direction="col"
              gap={6}
              className="md:flex-row md:items-center md:justify-between"
            >
              <div className="h-10 bg-gray-100 rounded-lg w-64 animate-pulse"></div>
              <div className="flex gap-3">
                <div className="h-10 bg-gray-100 rounded-lg w-40 animate-pulse"></div>
                <div className="h-10 bg-gray-100 rounded-lg w-24 animate-pulse"></div>
              </div>
            </Stack>

            {/* Filters Skeleton */}
            <div className="flex gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-9 bg-gray-100 rounded-full w-24 animate-pulse"
                ></div>
              ))}
            </div>

            {/* Content Skeleton */}
            {viewMode === "grid" ? (
              <PostGridSkeleton count={8} />
            ) : (
              <PostListSkeleton count={5} />
            )}
          </Stack>
        </Section>
      );
    }

    if (error) {
      return (
        <Alert variant="error" className="m-0">
          {error}
        </Alert>
      );
    }

    return (
      <Section className="w-full">
        <Stack gap={8}>
          {/* Header & Controls */}
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[var(--color-text-main)] tracking-tight mb-1">
                {pageName}
              </h1>
              <p className="text-[var(--color-text-secondary)] text-sm">
                Manage and monitor your published content.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              {/* Date Range Picker */}
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onChange={this.handleDateRangeChange}
                minDate={
                  new Date(new Date().setFullYear(new Date().getFullYear() - 1))
                }
                maxDate={new Date()}
                className="shadow-sm border-[var(--color-border)]"
              />

              {/* View Mode Toggle */}
              <div className="bg-[var(--color-surface)] p-1 rounded-[var(--radius-md)] border border-[var(--color-border)] shadow-sm flex items-center">
                <button
                  onClick={() => this.setState({ viewMode: "list" })}
                  className={`p-2 rounded-[var(--radius-sm)] transition-all ${viewMode === "list" ? "bg-[var(--color-secondary)] text-[var(--color-text-main)] shadow-sm" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-secondary)]"}`}
                >
                  <HiListBullet size={20} />
                </button>
                <div className="w-px h-4 bg-[var(--color-border)] mx-1"></div>
                <button
                  onClick={() => this.setState({ viewMode: "grid" })}
                  className={`p-2 rounded-[var(--radius-sm)] transition-all ${viewMode === "grid" ? "bg-[var(--color-secondary)] text-[var(--color-text-main)] shadow-sm" : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-secondary)]"}`}
                >
                  <MdAutoAwesomeMotion size={20} />
                </button>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {filters.map((f) => (
              <Button
                key={f.id}
                variant={filter === f.id ? "primary" : "secondary"}
                size="sm"
                onClick={() => this.setState({ filter: f.id })}
                className={`rounded-full px-5 font-medium whitespace-nowrap shadow-sm ${filter === f.id ? "bg-[var(--color-primary)] text-[var(--color-primary-foreground)]" : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]"}`}
              >
                {f.label}
              </Button>
            ))}
          </div>

          {/* Content */}
          {filteredPosts.length === 0 ? (
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] border-dashed rounded-[var(--radius-xl)] p-12 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-[var(--color-secondary)] rounded-full flex items-center justify-center mb-4">
                <HiListBullet className="text-[var(--color-text-muted)] w-8 h-8" />
              </div>
              <h3 className="text-[var(--color-text-main)] font-semibold text-lg mb-1">
                No posts found
              </h3>
              <p className="text-[var(--color-text-secondary)] max-w-sm">
                No posts match your filtered criteria. Try adjusting your
                filters or date range.
              </p>
            </div>
          ) : viewMode === "grid" ? (
            <Grid
              cols={1}
              gap={6}
              className="min-[500px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {filteredPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  accounts={this.state.accounts}
                />
              ))}
            </Grid>
          ) : (
            <PostListView
              posts={filteredPosts}
              onItemClick={this.handleOpenDetail}
              accounts={this.state.accounts}
            />
          )}

          {/* Load More */}
          {hasMore && (
            <div ref={this.setLoaderRef} className="py-8 w-full">
              {(isLoadingMore || isLoading) &&
                (viewMode === "grid" ? (
                  <PostGridSkeleton count={4} />
                ) : (
                  <PostListSkeleton count={4} />
                ))}
            </div>
          )}
        </Stack>

        {/* Modal */}
        <PostDetailModal
          isOpen={this.state.isDetailModalOpen}
          post={this.state.selectedPost}
          onClose={this.handleCloseDetail}
          onDelete={async (post) => {
            const isScheduled =
              post?.status === "scheduled" ||
              post?.status === "SCHEDULED" ||
              (post.status_type === "shared_story" && !post.is_published);

            if (isScheduled || post.isDraft) {
              this.setState({ selectedPost: null, isDetailModalOpen: false });
              const postTitle =
                truncateText(post.content, 30) || "Scheduled post";
              postsQueueManager.addDeleteToQueue(post.id, postTitle);
              this.setState((prevState) => ({
                posts: prevState.posts.filter((p) => p.id !== post.id),
              }));
            } else {
              const { platform, contentType } = detectPostType(post);
              const deleteCapability = getDeleteCapability(
                platform,
                contentType,
              );
              if (!deleteCapability.canDelete) {
                this.setState({ selectedPost: null, isDetailModalOpen: false });
                setTimeout(() => {
                  toast.error(
                    `Cannot delete ${platform} ${contentType}. ${deleteCapability.reason}`,
                    { duration: 5000 },
                  );
                }, 100);
                return;
              }
              this.setState({ selectedPost: null, isDetailModalOpen: false });
              toast.error(
                "Cannot delete published posts here. Please use platform.",
              );
            }
          }}
        />
      </Section>
    );
  }
}

const PostsWithContext = withUser(withRouter(Posts));
export default PostsWithContext;
