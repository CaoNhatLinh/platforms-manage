import React, { Component } from "react";
import {
  MoreHorizontal,
  MessageCircle,
  Heart,
  Share2,
  Bookmark,
  Globe,
  ThumbsUp,
  X,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { convertToSocialText } from "@/common/utils";
import { normalizePost } from "@/common/utils";
import MediaDisplay from "@/components/MediaDisplay";
import { FACEBOOK_REACTION_ICONS, getTopReactions } from "@/common/constants/reactions";


const SkeletonText = () => (
  <div className="space-y-2 mb-3 px-3">
    <div className="h-2.5 bg-slate-100 rounded-full w-3/4"></div>
    <div className="h-2.5 bg-slate-100 rounded-full w-1/2"></div>
  </div>
);

const getSafeHostname = (urlString) => {
  try {
    if (!urlString) return "";
    const url = urlString.match(/^https?:\/\//) ? urlString : `http://${urlString}`;
    return new URL(url).hostname;
  } catch {
    return "External Link";
  }
};

const Preview = class extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIndex: 0,
      prevActiveIndex: props.activeIndex,
    };
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    const { activeIndex } = nextProps;
    if (typeof activeIndex === 'number' && activeIndex >= 0 && activeIndex !== prevState.prevActiveIndex) {
      return {
        prevActiveIndex: activeIndex,
        selectedIndex: activeIndex,
      };
    }
    return null;
  }

  getUserInfo = () => {
    const { user, platform } = this.props;
    if (!user) return { name: "User Name", avatar: null };
    const getAvatar = () => {
      return user.avatar || null;
    };
    const isInstagram = platform === "instagram";
    if (isInstagram) {
      const igAccount = user.instagram_business_account;
      if (igAccount) {
        return {
          name: igAccount.username || user.name,
          avatar: igAccount.profile_picture_url || getAvatar(),
        };
      }
    }
    return {
      name: user.name || user.displayName || "Facebook User",
      avatar: getAvatar(),
    };
  };

  renderMetric = (icon, value, label) => (
    <div className="flex flex-col items-center gap-1">
      {icon}
      <span className="text-[12px] font-medium">
        {this.props.loading ? <div className="h-3 w-8 bg-white/30 rounded animate-pulse" /> : (value || 0)}
      </span>
      {label && <span className="text-[10px] opacity-80">{label}</span>}
    </div>
  );

  handlePrev = () => this.setState((prev) => ({ selectedIndex: Math.max(0, prev.selectedIndex - 1) }));

  handleNext = () => {
    const { data, platform, isReel, isStory } = this.props;
    const post = normalizePost({ ...data, platform, isReel, isStory });
    this.setState((prev) => ({ selectedIndex: Math.min(post.media.length - 1, prev.selectedIndex + 1) }));
  };

  render() {
    const { data, platform, isReel, isStory, isPublished, metrics, loading, onMediaClick, postComments, createdAt } = this.props;
    const { selectedIndex } = this.state;

    // Normalize post data
    const post = normalizePost({ ...data, platform, isReel, isStory });
    const { text, link } = data;
    const formattedText = convertToSocialText(text);
    const isInstagram = platform === "instagram";

    // Calculate currentIndex (replaces useMemo)
    const maxIndex = post.media && post.media.length > 0 ? post.media.length - 1 : 0;
    const currentIndex = selectedIndex > maxIndex ? 0 : selectedIndex;

    const { name: userName, avatar: userAvatar } = this.getUserInfo();

    // Reel / Story Preview
    if (isReel || isStory) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-slate-100 font-sans">
          <div className="relative w-full max-w-[340px] aspect-[9/16] bg-black rounded-lg overflow-hidden shadow-xl border border-slate-200">
            {/* Media Content - Using MediaDisplay */}
            <MediaDisplay
              media={post.media}
              mediaType={post.mediaType}
              mode={isReel ? "reel" : "story"}
              activeIndex={currentIndex}
              onPrev={this.handlePrev}
              onNext={this.handleNext}
              showNavigation={post.media.length > 1}
              className="w-full h-full"
            />

            {/* Overlay Gradients */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none" />

            {/* Header: User Info & Progress */}
            <div className="absolute top-0 inset-x-0 p-3 pt-4 z-10">
              {/* Progress Bars (Story style) */}
              {post.media.length > 1 && (
                <div className="flex gap-1 mb-2">
                  {post.media.map((_, idx) => (
                    <div key={idx} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                      <div className={`h-full bg-white transition-all duration-300 ${idx <= currentIndex ? 'w-full' : 'w-0'}`} />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full border border-white/20 overflow-hidden bg-slate-700">
                    {userAvatar ? <img src={userAvatar} className="w-full h-full object-cover" /> : <div className="flex items-center justify-center h-full"><User size={14} className="text-white" /></div>}
                  </div>
                  <span className="text-white font-medium text-sm drop-shadow-md">{userName}</span>
                  <span className="text-white/70 text-xs">• {loading ? '...' : (isPublished ? '12h' : 'Preview')}</span>
                </div>
                <div className="flex gap-3 text-white">
                  <MoreHorizontal size={20} className="drop-shadow-md" />
                  <X size={20} className="drop-shadow-md" />
                </div>
              </div>
            </div>

            {/* Footer / Sidebar Actions */}
            <div className="absolute bottom-0 inset-x-0 p-4 z-10 flex items-end justify-between">
              <div className="flex-1 mr-10 text-white space-y-2">
                {/* Caption */}
                {formattedText && <p className="text-sm line-clamp-2 drop-shadow-sm">{formattedText}</p>}

                {/* Published Metrics (Horizontal for Story) */}
                {isStory && isPublished && (
                  <div className="flex items-center gap-4 mt-2 bg-black/40 backdrop-blur-md rounded-full px-4 py-2 self-start w-fit">
                    <div className="flex items-center gap-1.5">
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      <span className="text-sm font-medium">{metrics?.views || 0}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Sidebar Actions (Reel style) */}
              {isReel && (
                <div className="flex flex-col items-center gap-4 text-white pb-2">
                  {isPublished ? (
                    <>
                      {this.renderMetric(<Heart size={26} fill="transparent" />, metrics?.likes, "Like")}
                      {this.renderMetric(<MessageCircle size={26} />, metrics?.comments, "Comment")}
                      {this.renderMetric(<Share2 size={26} />, metrics?.shares, "Share")}
                    </>
                  ) : (
                    <>
                      <div className="flex flex-col items-center gap-1"><Heart size={26} /><span className="text-[10px]">Like</span></div>
                      <div className="flex flex-col items-center gap-1"><MessageCircle size={26} /><span className="text-[10px]">Comment</span></div>
                      <div className="flex flex-col items-center gap-1"><Share2 size={26} /><span className="text-[10px]">Share</span></div>
                    </>
                  )}
                  <div className="w-6 h-6 rounded border border-white overflow-hidden mt-2">
                    {userAvatar && <img src={userAvatar} className="w-full h-full object-cover" />}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Feed Preview (Facebook / Instagram)
    return (
      <div className="w-full max-w-[375px] bg-white rounded-lg shadow-sm border border-slate-200 font-sans mx-auto">
        <div className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`rounded-full bg-slate-200 overflow-hidden border border-slate-100 ${isInstagram ? "w-8 h-8" : "w-10 h-10"
                }`}
            >
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-300 text-slate-500 font-bold text-xs">
                  {userName?.[0] || "U"}
                </div>
              )}
            </div>
            <div>
              <h3
                className={`text-sm text-slate-900 leading-tight ${isInstagram ? "font-semibold" : "font-semibold"
                  }`}
              >
                {userName || (isInstagram ? "username" : "User Name")}
              </h3>
              {!isInstagram && (
                <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                  <span>Just now</span>
                  <span>•</span>
                  <Globe size={10} />
                </div>
              )}
            </div>
          </div>
          <MoreHorizontal size={20} className="text-slate-500" />
        </div>
        <div>
          {!isInstagram && (
            <div className="pb-2">
              {formattedText ? (
                <div className="px-3 pb-2 text-[15px] text-slate-900 whitespace-pre-wrap break-words leading-normal">
                  {formattedText}
                </div>
              ) : (
                <SkeletonText />
              )}
            </div>
          )}

          {/* Media Display - Unified Component */}
          {post.media && post.media.length > 0 ? (
            <div
              className="relative w-full bg-slate-100 cursor-pointer"
              onClick={() => onMediaClick?.(currentIndex)}
            >
              {/* Instagram: Carousel mode - hiển thị từng media một */}
              {isInstagram && post.media.length > 1 ? (
                <>
                  <MediaDisplay
                    media={[post.media[currentIndex]]}
                    mediaType={post.media[currentIndex]?.type || post.mediaType}
                    mode="single"
                    className="aspect-square"
                  />
                  {/* Navigation Arrows */}
                  {currentIndex > 0 && (
                    <button
                      onClick={(e) => { e.stopPropagation(); this.handlePrev(); }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-all"
                    >
                      <ChevronLeft size={18} className="text-slate-700" />
                    </button>
                  )}
                  {currentIndex < post.media.length - 1 && (
                    <button
                      onClick={(e) => { e.stopPropagation(); this.handleNext(); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-all"
                    >
                      <ChevronRight size={18} className="text-slate-700" />
                    </button>
                  )}
                  {/* Dots Indicator */}
                  <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1 pointer-events-none">
                    {post.media.map((_, i) => (
                      <div
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentIndex ? "bg-blue-500" : "bg-white/70"}`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                /* Facebook: Grid mode / Single IG: aspect-square */
                <MediaDisplay
                  media={post.media}
                  mediaType={post.mediaType}
                  mode={!isInstagram && post.media.length > 1 ? "grid" : "single"}
                  className={isInstagram ? "aspect-square" : (post.media.length === 1 ? "max-h-[500px]" : "aspect-square")}
                />
              )}
            </div>
          ) : !isInstagram && link ? (
            /* Link Preview */
            <div className="bg-slate-50 border-y border-slate-200">
              <div className="h-48 bg-slate-200 flex items-center justify-center text-slate-400">
                <Globe size={48} />
              </div>
              <div className="p-3 bg-slate-100">
                <div className="text-xs text-slate-500 uppercase mb-1">
                  {getSafeHostname(link)}
                </div>
                <div className="font-semibold text-slate-900 text-sm mb-1">
                  Link Preview Title
                </div>
                <div className="text-xs text-slate-600 line-clamp-2">
                  Preview content loading...
                </div>
              </div>
            </div>
          ) : (
            /* No Media Placeholder */
            <MediaDisplay media={[]} mediaType="text" className="aspect-square" />
          )}

          <div className={`${isInstagram ? "px-3 pb-3" : "px-4 py-2"}`}>
            {isPublished ? (
              <>
                {/* Facebook Reactions Row */}
                {!isInstagram && (
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div className="flex items-center gap-1">
                      {/* Reaction Icons */}
                      {metrics?.reactionsBreakdown ? (
                        <div className="flex -space-x-1">
                          {getTopReactions(metrics.reactionsBreakdown, 3).map((reaction, idx) => (
                            <img
                              key={reaction.type}
                              src={FACEBOOK_REACTION_ICONS[reaction.type]}
                              alt={reaction.type}
                              className="w-[18px] h-[18px] rounded-full border-2 border-white"
                              style={{ zIndex: 3 - idx }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="w-[18px] h-[18px] bg-blue-500 rounded-full flex items-center justify-center">
                          <ThumbsUp size={10} className="text-white" />
                        </div>
                      )}
                      <span className="text-[13px] text-slate-500 ml-1">
                        {loading ? <div className="h-3 w-8 bg-slate-200 inline-block animate-pulse rounded" /> : (metrics?.likes || 0)}
                      </span>
                    </div>
                    <div className="flex gap-4 text-[13px] text-slate-500">
                      <span className="hover:underline cursor-pointer">
                        {loading ? '...' : (metrics?.comments || 0)} comments
                      </span>
                      <span className="hover:underline cursor-pointer">
                        {loading ? '...' : (metrics?.shares || 0)} shares
                      </span>
                    </div>
                  </div>
                )}

                {/* Facebook Action Buttons */}
                {!isInstagram && (
                  <div className="flex items-center justify-around py-1 text-[15px] text-slate-600 font-medium">
                    <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-100 py-2 rounded-md transition-colors">
                      <ThumbsUp size={20} />
                      <span>Like</span>
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-100 py-2 rounded-md transition-colors">
                      <MessageCircle size={20} />
                      <span>Comment</span>
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-100 py-2 rounded-md transition-colors">
                      <Share2 size={20} />
                      <span>Share</span>
                    </button>
                  </div>
                )}

                {/* Instagram Engagement */}
                {isInstagram && (
                  <div className="flex justify-between items-center pt-3 mb-3">
                    <div className="flex gap-4">
                      <Heart size={24} className="text-slate-800 hover:text-slate-600 cursor-pointer" />
                      <MessageCircle size={24} className="text-slate-800 hover:text-slate-600 cursor-pointer -scale-x-100" />
                      <Share2 size={24} className="text-slate-800 hover:text-slate-600 cursor-pointer" />
                    </div>
                    <Bookmark size={24} className="text-slate-800 hover:text-slate-600 cursor-pointer" />
                  </div>
                )}
              </>
            ) : (
              isInstagram ? (
                <div className="flex justify-between items-center mb-2">
                  <div className="flex gap-4">
                    <Heart size={24} className="hover:text-slate-600 cursor-pointer" />
                    <MessageCircle
                      size={24}
                      className="-rotate-90 hover:text-slate-600 cursor-pointer"
                    />
                    <Share2 size={24} className="hover:text-slate-600 cursor-pointer" />
                  </div>
                  <Bookmark size={24} className="hover:text-slate-600 cursor-pointer" />
                </div>
              ) : (
                <div className="flex items-center justify-between text-slate-500">
                  <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-50 py-1.5 rounded-lg transition-colors">
                    <ThumbsUp size={18} />
                    <span className="font-medium text-sm">Like</span>
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-50 py-1.5 rounded-lg transition-colors">
                    <MessageCircle size={18} />
                    <span className="font-medium text-sm">Comment</span>
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 hover:bg-slate-50 py-1.5 rounded-lg transition-colors">
                    <Share2 size={18} />
                    <span className="font-medium text-sm">Share</span>
                  </button>
                </div>
              )
            )}

            {isInstagram && (
              <div className="space-y-1">
                <div className="font-semibold text-sm text-slate-900">
                  {isPublished ? (
                    <span>{(metrics?.likes || 0).toLocaleString()} likes</span>
                  ) : "0 likes"}
                </div>
                <div className="text-sm text-slate-900">
                  <span className="font-semibold mr-1">
                    {userName || "username"}
                  </span>
                  <span className="whitespace-pre-wrap break-words">
                    {formattedText ? formattedText.slice(0, 100) + (formattedText.length > 100 ? '...' : '') : "Write a caption..."}
                  </span>
                </div>
                {isPublished && createdAt && (
                  <div className="text-[11px] text-slate-400 uppercase mt-1">
                    {(() => {
                      const diff = Date.now() - new Date(createdAt).getTime();
                      const hours = Math.floor(diff / (1000 * 60 * 60));
                      const days = Math.floor(hours / 24);
                      if (days > 0) return `${days} DAY${days > 1 ? 'S' : ''} AGO`;
                      if (hours > 0) return `${hours} HOUR${hours > 1 ? 'S' : ''} AGO`;
                      return 'JUST NOW';
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* Comments Section */}
            {isPublished && postComments && postComments.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {postComments.slice(0, 3).map((comment, idx) => (
                    <div key={comment.id || idx} className="flex gap-2 text-sm">
                      <div className="w-6 h-6 rounded-full bg-slate-200 flex-shrink-0 overflow-hidden">
                        {comment.from?.picture?.data?.url ? (
                          <img src={comment.from.picture.data.url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                            <User size={12} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-slate-900 mr-1">
                          {comment.from?.name || 'User'}
                        </span>
                        <span className="text-slate-700 break-words">
                          {comment.message || comment.text}
                        </span>
                      </div>
                    </div>
                  ))}
                  {postComments.length > 3 && (
                    <p className="text-xs text-slate-500 cursor-pointer hover:text-slate-700">
                      View all {postComments.length} comments
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
};

export default Preview;