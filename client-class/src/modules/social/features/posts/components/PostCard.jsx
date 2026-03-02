import React, { Component } from "react";
import { format } from "date-fns";
import {
  HiHandThumbUp,
  HiChatBubbleLeft,
  HiArrowTopRightOnSquare,
  HiEye,
  HiShare,
} from "react-icons/hi2";
import { normalizePost } from "@/shared/utils";
import { getPostTypeInfo } from "@/shared/utils";
import MediaDisplay from "@/shared/components/MediaDisplay";
import MediaLightbox from "@/shared/components/modals/MediaLightbox";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import { Card, Stack, AccountAvatar } from "@/shared/components/ui";
import { cn } from "@/shared/utils/uiUtils";

class PostCard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      lightboxOpen: false,
      lightboxIndex: 0,
    };
  }

  /**
   * Performance Optimization: Only re-render when necessary
   * Prevents expensive re-renders when parent updates unrelated state
   */
  shouldComponentUpdate(nextProps, nextState) {
    // Check state changes (lightbox)
    if (
      this.state.lightboxOpen !== nextState.lightboxOpen ||
      this.state.lightboxIndex !== nextState.lightboxIndex
    ) {
      return true;
    }

    // Check if post data changed
    if (this.props.post !== nextProps.post) {
      // For object props, do shallow comparison of key fields
      const currentPost = this.props.post || {};
      const nextPost = nextProps.post || {};

      if (
        currentPost.id !== nextPost.id ||
        currentPost.content !== nextPost.content ||
        currentPost.createdAt !== nextPost.createdAt ||
        currentPost.link !== nextPost.link ||
        currentPost.engagement !== nextPost.engagement ||
        currentPost.media !== nextPost.media ||
        currentPost.media?.length !== nextPost.media?.length
      ) {
        return true;
      }
    }

    // Check if accounts array changed (for avatar updates)
    if (this.props.accounts !== nextProps.accounts) {
      return true;
    }
    return false;
  }

  openLightbox = (index) => {
    this.setState({ lightboxOpen: true, lightboxIndex: index });
  };

  closeLightbox = () => {
    this.setState({ lightboxOpen: false });
  };

  render() {
    const { post: rawPost, accounts } = this.props;
    const { lightboxOpen, lightboxIndex } = this.state;

    const post = normalizePost(rawPost);
    const typeInfo = getPostTypeInfo(post);
    const TypeIcon = typeInfo.icon;

    const accountName = post.account?.name || "Unknown Account";

    // Find fresh avatar from accounts prop, fallback to post.account
    const accountId =
      post.account?.id || post.account?.providerId || post.accountId;
    const freshAccount = accounts?.find(
      (acc) =>
        acc.id === accountId ||
        acc.providerId === accountId ||
        acc._id === accountId,
    );
    const accountObj = freshAccount || post.account;

    const postContent = post.content || "";

    return (
      <Card
        hoverable
        className="h-full flex flex-col p-0 overflow-hidden group border-border"
        contentClassName="p-0 flex-1 flex flex-col"
      >
        {/* Header */}
        <div className="p-3.5 flex items-center justify-between border-b border-border bg-surface">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative">
              <AccountAvatar
                account={accountObj}
                name={accountName}
                size="lg"
                className="ring-2 ring-surface shadow-sm border-border"
              />
              <div className="absolute -bottom-0.5 -right-0.5 bg-surface rounded-full p-0.5 shadow-sm">
                <PlatformBadge platform={post.platform} className="w-5 h-5" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3
                className="text-sm font-semibold text-text-main truncate leading-tight"
                title={accountName}
              >
                {accountName}
              </h3>
              <div className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                <span>
                  {post.createdAt
                    ? format(new Date(post.createdAt), "MMM d, yyyy")
                    : "No date"}
                </span>
                <span>�</span>
                <div className="flex items-center gap-1">
                  <TypeIcon size={10} className={cn(typeInfo.color)} />
                  <span className="font-medium">{typeInfo.label}</span>
                </div>
              </div>
            </div>
          </div>
          <a
            href={post.link || "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-muted hover:text-primary p-1.5 hover:bg-secondary/10 rounded-full transition-colors"
            title="View on Platform"
            onClick={(e) => e.stopPropagation()}
          >
            <HiArrowTopRightOnSquare size={18} />
          </a>
        </div>

        {/* Media */}
        <div className="relative bg-background">
          <MediaDisplay
            media={post.media}
            mediaType={post.mediaType}
            mode="grid"
            className="aspect-square"
            onMediaClick={this.openLightbox}
          />
        </div>

        {/* Content */}
        <Stack className="p-4 flex-1">
          {postContent ? (
            <p className="text-text-main text-sm line-clamp-3 whitespace-pre-wrap leading-relaxed mb-auto">
              {postContent}
            </p>
          ) : (
            <p className="text-text-muted italic text-sm mb-auto">
              No caption provided
            </p>
          )}
        </Stack>

        {/* Footer Metrics */}
        <Stack
          direction="row"
          justify="between"
          align="center"
          className="px-4 py-3 border-t border-border bg-background/50"
        >
          <div className="flex items-center gap-4 text-text-muted w-full justify-between">
            <Stack direction="row" gap={4} align="center">
              <Stack direction="row" gap={1.5} align="center" title="Views">
                <HiEye
                  size={16}
                  className="group-hover:text-primary transition-colors"
                />
                <span className="text-xs font-semibold">
                  {post.engagement?.views || 0}
                </span>
              </Stack>
              <Stack direction="row" gap={1.5} align="center" title="Likes">
                <HiHandThumbUp
                  size={16}
                  className="group-hover:text-primary transition-colors"
                />
                <span className="text-xs font-semibold">
                  {post.engagement?.likes || 0}
                </span>
              </Stack>
              <Stack direction="row" gap={1.5} align="center" title="Comments">
                <HiChatBubbleLeft
                  size={16}
                  className="group-hover:text-primary transition-colors"
                />
                <span className="text-xs font-semibold">
                  {post.engagement?.comments || 0}
                </span>
              </Stack>
              <Stack direction="row" gap={1.5} align="center" title="Shares">
                <HiShare
                  size={16}
                  className="group-hover:text-primary transition-colors"
                />
                <span className="text-xs font-semibold">
                  {post.engagement?.shares || 0}
                </span>
              </Stack>
            </Stack>
          </div>
        </Stack>

        {lightboxOpen && post.media && post.media.length > 0 && (
          <MediaLightbox
            media={post.media}
            initialIndex={lightboxIndex}
            onClose={this.closeLightbox}
          />
        )}
      </Card>
    );
  }
}

export default PostCard;
