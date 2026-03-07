import React, { Component } from "react";

import { HiChevronDown, HiPlus } from "react-icons/hi2";
import { cn } from "../../../../utils/uiUtils";
import PostCreateMenu from "./PostCreateMenu";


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

  handleSelectPost = () => this.handleSelect("post");

  render() {
    const {
      className = "",
      showStory = true,
      showReel = true,
      buttonLabel = "Create Post",
    } = this.props;
    const { isDropdownOpen } = this.state;


    return (
      <div className={cn("relative z-20", className)} ref={this.dropdownRef}>
        <div className="flex items-stretch rounded-lg shadow-sm bg-slate-900 text-white overflow-hidden hover:bg-slate-800 transition-colors">
          <button
            onClick={this.handleSelectPost}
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

        {isDropdownOpen && (
          <PostCreateMenu
            onSelect={this.handleSelect}
            className="absolute right-0 top-full mt-1.5 w-56"
            showStory={showStory}
            showReel={showReel}
          />
        )}
      </div>
    );
  }
}

export default CreatePostButton;
