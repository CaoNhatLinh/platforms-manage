import React from "react";
import { format } from "date-fns";
import {
  HiShare,
  HiEye,
  HiHandThumbUp,
  HiChatBubbleLeft,
  HiCheckCircle,
  HiDocumentText,
  HiFilm,
  HiVideoCamera,
  HiDocumentDuplicate,
  HiLink as LinkIcon,
} from "react-icons/hi2";
import { MdPhotoLibrary, MdAutoAwesomeMotion } from "react-icons/md";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import Badge from "@/shared/components/ui/Badge";
import { inferMediaType } from "@/shared/utils";

// Media Type Icon Component
const MediaTypeIcon = ({ type, size = 14 }) => {
  const iconProps = { size, className: "text-white drop-shadow-md" };
  switch (type?.toLowerCase()) {
    case "video":
      return <HiVideoCamera {...iconProps} />;
    case "carousel":
      return <MdAutoAwesomeMotion {...iconProps} />;
    case "link":
      return <LinkIcon {...iconProps} />;
    case "text":
      return <span className="text-slate-400 font-bold text-xs">Aa</span>;
    case "story":
      return <span className="text-purple-300 font-bold text-xs">S</span>; // Simple story icon
    case "reel":
      return <HiFilm {...iconProps} />;
    case "image":
    default:
      return <MdPhotoLibrary {...iconProps} />;
  }
};

class PostListViewBase extends React.PureComponent {
  render() {
    const { posts, onItemClick, accounts, innerRef } = this.props;

    // Performance Optimization: Create a map for O(1) account lookup
    const accountMap = (accounts || []).reduce((acc, accObj) => {
      const id = accObj.id || accObj.providerId || accObj._id;
      if (id) acc[id] = accObj;
      return acc;
    }, {});

    return (
      <div ref={innerRef} className="space-y-4 w-full">
        {posts.map((post) => {
          const accountId =
            post.account?.id || post.account?.providerId || post.accountId;
          const freshAccount = accountMap[accountId];
          const authorAvatar =
            freshAccount?.avatar ||
            post.account?.avatar ||
            post.account?.avatarUrl;
          const platform =
            freshAccount?.provider || post.platform || post.account?.provider;
          const mediaType = inferMediaType(post.media || [], post);

          return (
            <div
              key={post.id}
              onClick={() => onItemClick?.(post)}
              className="group bg-surface border border-border hover:border-primary/30 hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden rounded-[var(--radius-lg)]"
            >
              <div className="flex items-start gap-4 p-4">
                <div className="relative w-24 h-24 flex-shrink-0 overflow-hidden bg-secondary border border-border-subtle group-hover:border-border transition-colors rounded-[var(--radius-md)]">
                  {post.media?.[0] ||
                  post.thumbnail ||
                  post.picture ||
                  post.full_picture ? (
                    <>
                      <img
                        src={
                          post.media?.[0]?.thumbnailUrl ||
                          post.media?.[0]?.url ||
                          post.thumbnail ||
                          post.full_picture ||
                          post.picture
                        }
                        alt=""
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {(post.type === "story" || post.isStory) && (
                        <div className="absolute top-1.5 right-1.5">
                          <Badge
                            variant="primary"
                            className="text-[9px] px-1.5 py-0.5 h-auto uppercase tracking-wide shadow-sm bg-black/70 backdrop-blur-sm border-0 text-white"
                          >
                            Story
                          </Badge>
                        </div>
                      )}
                      {(post.type === "reel" || post.isReel) &&
                        !post.isStory && (
                          <div className="absolute top-1.5 right-1.5">
                            <Badge
                              variant="primary"
                              className="text-[9px] px-1.5 py-0.5 h-auto flex items-center gap-1 shadow-sm bg-black/70 backdrop-blur-sm border-0"
                            >
                              <HiFilm className="w-3 h-3" />
                              <span className="hidden sm:inline">Reel</span>
                            </Badge>
                          </div>
                        )}
                      {!(
                        post.type === "story" ||
                        post.isStory ||
                        post.type === "reel" ||
                        post.isReel
                      ) && (
                        <div className="absolute top-1.5 left-1.5 bg-black/60 backdrop-blur-sm text-white p-1 rounded-[var(--radius-sm)] shadow-sm">
                          <MediaTypeIcon type={mediaType} size={10} />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      <HiDocumentText className="w-6 h-6 text-text-muted" />
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="flex-1 min-w-0 py-0.5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        <AccountAvatar
                          src={authorAvatar}
                          name={post.pageName || "Unknown Account"}
                          size="xs"
                          className="ring-2 ring-surface shadow-sm"
                        />
                        <PlatformBadge
                          platform={platform}
                          className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border border-surface shadow-sm"
                          showBackground={true}
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-text-main truncate max-w-[200px] leading-none">
                          {post.pageName || "Unknown Account"}
                        </span>
                        {post.created_time && (
                          <span className="text-xs text-text-muted mt-1">
                            {format(
                              new Date(post.created_time),
                              "MMM d, yyyy • h:mm a",
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-text-secondary line-clamp-2 leading-relaxed mb-3 pr-4">
                    {post.message || post.caption || post.content || (
                      <span className="italic text-text-muted">No content</span>
                    )}
                  </p>

                  {/* Stats */}
                  <div className="flex items-center gap-6 border-t border-border-subtle pt-3 mt-1">
                    <div
                      className="flex items-center gap-1.5 text-text-muted"
                      title="Views"
                    >
                      <HiEye className="w-4 h-4" />
                      <span className="text-xs font-medium">
                        {(post.view_count || 0).toLocaleString()}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1.5 text-text-muted"
                      title="Likes"
                    >
                      <HiHandThumbUp className="w-4 h-4" />
                      <span className="text-xs font-medium">
                        {(post.like_count || 0).toLocaleString()}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1.5 text-text-muted"
                      title="Comments"
                    >
                      <HiChatBubbleLeft className="w-4 h-4" />
                      <span className="text-xs font-medium">
                        {(post.comments_count || 0).toLocaleString()}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-1.5 text-text-muted"
                      title="Shares"
                    >
                      <HiShare className="w-4 h-4" />
                      <span className="text-xs font-medium">
                        {(post.shares_count || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
}

const PostListView = React.forwardRef((props, ref) => (
  <PostListViewBase {...props} innerRef={ref} />
));

PostListView.displayName = "PostListView";

export default PostListView;
