/**
 * CreatePostButton Component
 *
 * Minimal split button with dropdown for creating posts, stories, and reels.
 * Consistent with the app's dark button style.
 */
import React, { Component } from "react";
import { HiPlus, HiChevronDown } from "react-icons/hi2";
import {
  MdOutlineArticle,
  MdAutoStories,
  MdOutlineSlowMotionVideo,
} from "react-icons/md";
import { cn } from "@/shared/utils/uiUtils";

const POST_TYPES = [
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

class CreatePostButton extends Component {
  constructor(props) {
    super(props);
    this.state = { isDropdownOpen: false };
    this.dropdownRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (event) => {
    if (
      this.dropdownRef.current &&
      !this.dropdownRef.current.contains(event.target)
    ) {
      this.setState({ isDropdownOpen: false });
    }
  };

  toggleDropdown = () => {
    this.setState((prev) => ({ isDropdownOpen: !prev.isDropdownOpen }));
  };

  handleSelect = (key) => {
    this.setState({ isDropdownOpen: false });
    if (key === "post") this.props.onCreatePost?.();
    else if (key === "story") this.props.onCreateStory?.();
    else if (key === "reel") this.props.onCreateReel?.();
  };

  render() {
    const {
      className = "",
      showStory = true,
      showReel = true,
      buttonLabel = "Create Post",
    } = this.props;
    const { isDropdownOpen } = this.state;

    const visibleTypes = POST_TYPES.filter((t) => {
      if (t.key === "story" && !showStory) return false;
      if (t.key === "reel" && !showReel) return false;
      return true;
    });

    return (
      <div className={cn("relative z-20", className)} ref={this.dropdownRef}>
        {/* Split button */}
        <div className="flex items-stretch rounded-lg shadow-sm bg-slate-900 text-white overflow-hidden hover:bg-slate-800 transition-colors">
          <button
            onClick={() => this.handleSelect("post")}
            className="h-9 px-3.5 flex items-center gap-2 font-medium text-sm"
          >
            <HiPlus className="w-4 h-4" />
            <span className="hidden sm:inline">{buttonLabel}</span>
          </button>
          {(showStory || showReel) && (
            <>
              <div className="w-px bg-white/15 my-1.5" />
              <button
                onClick={this.toggleDropdown}
                className="h-9 px-2 flex items-center hover:bg-white/10 transition-colors"
              >
                <HiChevronDown
                  className={cn(
                    "w-4 h-4 transition-transform duration-200",
                    isDropdownOpen && "rotate-180",
                  )}
                />
              </button>
            </>
          )}
        </div>

        {/* Dropdown */}
        {isDropdownOpen && (
          <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-slate-100 ring-1 ring-black/5 p-1 animate-in fade-in zoom-in-95 duration-150">
            {visibleTypes.map((type) => {
              const Icon = type.icon;
              return (
                <button
                  key={type.key}
                  onClick={() => this.handleSelect(type.key)}
                  className="w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-colors hover:bg-slate-50 group"
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                      type.color,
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
        )}
      </div>
    );
  }
}

export default CreatePostButton;
