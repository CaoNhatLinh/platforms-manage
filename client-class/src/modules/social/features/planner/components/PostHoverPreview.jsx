import React, { Component } from "react";
import { FaFacebook, FaInstagram, FaTiktok } from "react-icons/fa";
import { format } from "date-fns";
import { PostHoverSkeleton } from "@/shared/components/Skeleton/PostSkeleton";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";

class PostHoverPreview extends Component {
  render() {
    const { post, details, isLoading, position } = this.props;

    if (!post || !position) return null;

    const style = {
      top: position.y + 10,
      left: position.x + 10,
      zIndex: 9999,
    };

    if (typeof window !== "undefined") {
      const previewWidth = 300;
      if (position.x + previewWidth > window.innerWidth) {
        style.left = position.x - previewWidth - 10;
      }
    }

    // Platform config - hỗ trợ Facebook, Instagram, TikTok

    const postDate = new Date(post.scheduledTime || post.createdAt);

    return (
      <div
        className="fixed w-[300px] bg-white rounded-lg shadow-2xl border border-slate-300 overflow-hidden pointer-events-none fade-in-up"
        style={style}
      >
        <div className="flex items-center justify-between p-3 border-b border-slate-300 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <AccountAvatar
              account={post.account}
              size="sm"
              className="border-white shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {post.account.name || "Unknown Account"}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <PlatformBadge platform={post.platform} className="w-4 h-4" />
                <span>{format(postDate, "MMM d, h:mm a")}</span>
              </div>
            </div>
          </div>
          <div
            className={`
                        px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide
                        ${
                          post.status?.toLowerCase() === "published"
                            ? "bg-green-100 text-green-700"
                            : ""
                        }
                        ${
                          post.status?.toLowerCase() === "scheduled"
                            ? "bg-blue-100 text-blue-700"
                            : ""
                        }
                        ${
                          post.status?.toLowerCase() === "failed"
                            ? "bg-red-100 text-red-700"
                            : ""
                        }
                    `}
          >
            {post.status}
          </div>
        </div>

        <div className="p-3">
          <p className="text-sm text-slate-700 line-clamp-2 whitespace-pre-wrap">
            {post.content || (
              <span className="italic text-slate-400">No caption</span>
            )}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-0 border-t border-slate-300">
          <div className="text-center py-3 border-r border-slate-300">
            {isLoading ? (
              <PostHoverSkeleton />
            ) : (
              <>
                <p className="text-lg font-bold text-slate-800">
                  {/* TikTok: view_count, FB/IG: reach */}
                  {post.platform === "tiktok"
                    ? details?.view_count || post.view_count || 0
                    : details?.reach ||
                      details?.impressions_unique ||
                      post.reach ||
                      0}
                </p>
                <p className="text-[10px] text-slate-500 leading-tight">
                  {post.platform === "tiktok" ? (
                    "Views"
                  ) : (
                    <>
                      Accounts
                      <br />
                      reached
                    </>
                  )}
                </p>
              </>
            )}
          </div>
          <div className="text-center py-3 border-r border-slate-300">
            {isLoading ? (
              <PostHoverSkeleton />
            ) : (
              <>
                <p className="text-lg font-bold text-slate-800">
                  {details?.reaction ||
                    details?.reactions ||
                    details?.totalReactions ||
                    details?.like_count ||
                    post.totalReactions ||
                    post.like_count ||
                    0}
                </p>
                <p className="text-[10px] text-slate-500">
                  {post.platform === "tiktok" ? "Likes" : "Reactions"}
                </p>
              </>
            )}
          </div>
          <div className="text-center py-3">
            {isLoading ? (
              <PostHoverSkeleton />
            ) : (
              <>
                <p className="text-lg font-bold text-slate-800">
                  {details?.comment ||
                    details?.comments ||
                    details?.totalComments ||
                    details?.comment_count ||
                    details?.comments_count ||
                    post.totalComments ||
                    post.comments_count ||
                    post.comment_count ||
                    0}
                </p>
                <p className="text-[10px] text-slate-500">Comments</p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default PostHoverPreview;
