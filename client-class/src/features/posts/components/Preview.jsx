import React, { useState, useMemo } from "react";
import {
  MoreHorizontal,
  MessageCircle,
  Heart,
  Share2,
  Bookmark,
  Globe,
  ThumbsUp,
  Music,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  User,
} from "lucide-react";
import { convertToSocialText } from "@/utils/socialTextConverter";
const MediaPlaceholder = ({ isImmersive }) => (
  <div
    className={`w-full ${isImmersive
      ? "h-full bg-slate-900"
      : "aspect-square bg-slate-50 border-y border-slate-100"
      } flex items-center justify-center flex-col gap-2`}
  >
    <div className={isImmersive ? "text-slate-700" : "text-slate-200"}>
      <ImageIcon size={isImmersive ? 60 : 80} strokeWidth={1} />
    </div>
    {isImmersive && (
      <span className="text-slate-600 text-sm font-medium">
        No media selected
      </span>
    )}
  </div>
);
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
const Preview = ({ data, platform, user, isReel, isStory, activeIndex }) => {
  const { text, media, link } = data;
  const formattedText = convertToSocialText(text);
  const isInstagram = platform === "instagram";
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [prevActiveIndex, setPrevActiveIndex] = useState(activeIndex);

  if (typeof activeIndex === 'number' && activeIndex >= 0 && activeIndex !== prevActiveIndex) {
    setPrevActiveIndex(activeIndex);
    setSelectedIndex(activeIndex);
  }
  const currentIndex = useMemo(() => {
    const maxIndex = media && media.length > 0 ? media.length - 1 : 0;
    return selectedIndex > maxIndex ? 0 : selectedIndex;
  }, [media, selectedIndex]);
  const getMediaSrc = (file) => {
    if (!file) return "";
    if (file instanceof File) {
      return URL.createObjectURL(file);
    }
    return file.url || file;
  };
  const isVideo = (file) => {
    if (!file) return false;
    return file.type?.startsWith("video") || file.resource_type === "video";
  };
  const getUserInfo = () => {
    if (!user) return { name: "User Name", avatar: null };
    const getAvatar = () => {
      return user.avatar || null;
    };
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
  const { name: userName, avatar: userAvatar } = getUserInfo();
  if (isReel || isStory) {
    const hasMedia = media && media.length > 0;
    const currentMedia = hasMedia ? media[currentIndex] : null;
    const handlePrev = (e) => {
      e.stopPropagation();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    };
    const handleNext = (e) => {
      e.stopPropagation();
      setSelectedIndex((prev) => Math.min(media.length - 1, prev + 1));
    };
    return (
      <div className="w-full max-w-[340px] aspect-[9/16] bg-black rounded-xl shadow-lg overflow-hidden relative font-sans group mx-auto border border-slate-800 select-none">
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
          {hasMedia ? (
            isVideo(currentMedia) ? (
              <video
                src={getMediaSrc(currentMedia)}
                className="w-full h-full object-cover"
                autoPlay
                muted
                loop
                playsInline
              />
            ) : (
              <img
                src={getMediaSrc(currentMedia)}
                className="w-full h-full object-cover"
                alt="Preview"
              />
            )
          ) : (
            <MediaPlaceholder isImmersive={true} />
          )}
        </div>
        <div className="absolute inset-0 flex flex-col pointer-events-none">
          {isStory && (
            <div className="p-3 pt-4 bg-gradient-to-b from-black/60 to-transparent">
              {hasMedia && media.length > 1 && (
                <div className="flex gap-1 mb-3">
                  {media.map((_, idx) => (
                    <div
                      key={idx}
                      className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden"
                    >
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full border border-white/20 overflow-hidden bg-slate-700">
                    {userAvatar ? (
                      <img
                        src={userAvatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-white/50">
                        <User size={14} />
                      </div>
                    )}
                  </div>
                  <span className="text-white font-medium text-sm drop-shadow-md">
                    {userName || "Your Page"}
                  </span>
                  <span className="text-white/60 text-xs ml-1">• 12h</span>
                </div>
                <div className="flex gap-4 text-white">
                  <MoreHorizontal size={20} />
                  <X size={20} />
                </div>
              </div>
            </div>
          )}
          {isReel && (
            <div className="p-4 flex justify-between items-start text-white bg-gradient-to-b from-black/40 to-transparent">
              <div className="bg-black/30 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium border border-white/10">
                {isInstagram ? "Reels" : "Facebook Reels"}
              </div>
              <MoreHorizontal size={24} className="drop-shadow-md" />
            </div>
          )}
          {isStory && hasMedia && media.length > 1 && (
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-2 pointer-events-auto">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className={`w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white transition-all ${currentIndex === 0
                  ? "opacity-0 cursor-default"
                  : "opacity-100"
                  }`}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={handleNext}
                disabled={currentIndex === media.length - 1}
                className={`w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm flex items-center justify-center text-white transition-all ${currentIndex === media.length - 1
                  ? "opacity-0 cursor-default"
                  : "opacity-100"
                  }`}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
          {isReel && (
            <div className="mt-auto p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex items-end justify-between pointer-events-auto">
              <div className="flex-1 mr-8 text-white">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white overflow-hidden">
                    {userAvatar && (
                      <img
                        src={userAvatar}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <span className="font-semibold text-sm drop-shadow-md">
                    {userName}
                  </span>
                  <button className="text-xs border border-white/40 px-2 py-0.5 rounded backdrop-blur-sm">
                    Follow
                  </button>
                </div>
                <div className="text-sm mb-3 line-clamp-2">
                  {formattedText || "Write a caption..."}
                </div>
                <div className="flex items-center gap-2 text-xs opacity-90">
                  <Music size={12} />
                  <span>Original Audio • {userName}</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-4 text-white">
                <div className="flex flex-col items-center gap-1">
                  <Heart size={26} />
                  <span className="text-[10px]">Like</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <MessageCircle size={26} />
                  <span className="text-[10px]">Comment</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Share2 size={26} />
                  <span className="text-[10px]">Share</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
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
        {media && media.length > 0 ? (
          <div className="relative w-full bg-slate-100">
            {media.length === 1 ? (
              <div className="w-full">
                {isVideo(media[0]) ? (
                  <video
                    src={getMediaSrc(media[0])}
                    controls
                    className="w-full max-h-[500px] object-contain bg-black"
                  />
                ) : (
                  <img
                    src={getMediaSrc(media[0])}
                    alt="Post media"
                    className="w-full h-auto object-cover max-h-[500px]"
                  />
                )}
              </div>
            ) : (
              <div
                className={`grid ${media.length === 2 ? "grid-cols-2" : "grid-cols-2"
                  } gap-0.5 aspect-square overflow-hidden`}
              >
                {media.slice(0, 4).map((m, i) => (
                  <div key={i} className="relative w-full h-full bg-slate-200">
                    {isVideo(m) ? (
                      <video
                        src={getMediaSrc(m)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={getMediaSrc(m)}
                        alt={`Media ${i}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    {i === 3 && media.length > 4 && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-xl">
                        +{media.length - 4}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {isInstagram && media.length > 1 && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 pointer-events-none">
                {media.slice(0, 5).map((_, i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full ${i === 0 ? "bg-blue-500" : "bg-white/60"
                      }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) :
          !isInstagram && link ? (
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
            <MediaPlaceholder isImmersive={false} />
          )}
        {isInstagram && (
          <div className="p-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4 text-slate-800">
                <Heart size={24} strokeWidth={1.5} />
                <MessageCircle
                  size={24}
                  strokeWidth={1.5}
                  className="-rotate-90"
                />
                <Share2 size={24} strokeWidth={1.5} />
              </div>
              <Bookmark size={24} strokeWidth={1.5} />
            </div>
            <div className="font-semibold text-sm text-slate-900 mb-2">
              0 likes
            </div>
            <div className="text-sm text-slate-900">
              <span className="font-semibold mr-2">
                {userName || "username"}
              </span>
              <span className="whitespace-pre-wrap break-words">
                {formattedText || "Write a caption..."}
              </span>
            </div>
          </div>
        )}
        {!isInstagram && (
          <div className="px-4 py-1 border-t border-slate-100 mx-2 mt-2">
            <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
              <div className="flex items-center gap-2 py-2">
                <ThumbsUp size={18} /> Like
              </div>
              <div className="flex items-center gap-2 py-2">
                <MessageCircle size={18} /> Comment
              </div>
              <div className="flex items-center gap-2 py-2">
                <Share2 size={18} /> Share
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default Preview;