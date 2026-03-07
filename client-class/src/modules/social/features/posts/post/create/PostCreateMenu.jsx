import React from "react";
import { HiPlus } from "react-icons/hi2";
import {
    MdAutoStories,
    MdOutlineArticle,
    MdOutlineSlowMotionVideo,
} from "react-icons/md";
import { cn } from "../../../../utils/uiUtils";

export const POST_TYPES = [
    {
        key: "post",
        label: "Post",
        description: "Photo, video, or text",
        icon: MdOutlineArticle,
        color: "text-indigo-600 bg-indigo-50",
    },
    {
        key: "story",
        label: "Story",
        description: "Share a moment",
        icon: MdAutoStories,
        color: "text-pink-600 bg-pink-50",
    },
    {
        key: "reel",
        label: "Reels",
        description: "Bulk upload videos",
        icon: MdOutlineSlowMotionVideo,
        color: "text-orange-600 bg-orange-50",
    },
];

const PostCreateMenu = ({
    onSelect,
    className = "",
    showStory = true,
    showReel = true,
    containerRef,
}) => {
    const visibleTypes = POST_TYPES.filter((t) => {
        if (t.key === "story" && !showStory) return false;
        if (t.key === "reel" && !showReel) return false;
        return true;
    });

    const handleStopPropagation = (e) => {
        e.stopPropagation();
    };

    const handleSelectFromData = (e) => {
        const typeKey = e.currentTarget.dataset.typeKey;
        onSelect(typeKey);
    };

    return (
        <div
            ref={containerRef}
            onClick={handleStopPropagation}
            className={cn(
                "bg-white rounded-xl shadow-xl border border-slate-100 ring-1 ring-black/5 p-1 animate-in fade-in zoom-in-95 duration-150",
                className
            )}
        >
            {visibleTypes.map((type) => {
                const Icon = type.icon;
                return (
                    <button
                        key={type.key}
                        data-type-key={type.key}
                        onClick={handleSelectFromData}
                        className="w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors hover:bg-slate-50 group"
                    >
                        <div
                            className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                                type.color
                            )}
                        >
                            <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 group-hover:text-slate-900">
                                {type.label}
                            </p>
                            <p className="text-[11px] text-slate-400 leading-tight">
                                {type.description}
                            </p>
                        </div>
                    </button>
                );
            })}
        </div>
    );
};

export default PostCreateMenu;
