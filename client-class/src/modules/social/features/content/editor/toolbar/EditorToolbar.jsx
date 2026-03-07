import React, { Component, createRef } from "react";

import {
  HiBookOpen,
  HiChatBubbleLeft,
  HiChevronUp,
  HiEllipsisHorizontal,
  HiLink,
  HiMapPin,
  HiPhone,
  HiPhoto,
  HiSparkles,
} from "react-icons/hi2";
import { HiUpload } from "react-icons/hi";

import { MediaLibraryPickerModal } from "../../../library";

class EditorToolbar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showMediaMenu: false,
      showLibraryPicker: false,
    };
    this.fileInputRef = createRef();
    this.mediaMenuRef = createRef();
  }

  handleFileChange = (e) => {
    const { onFileSelect } = this.props;
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(Array.from(e.target.files));
    }
    this.setState({ showMediaMenu: false });
    if (this.fileInputRef.current) {
      this.fileInputRef.current.value = "";
    }
  };

  toggleMediaMenu = () => {
    this.setState((prev) => ({ showMediaMenu: !prev.showMediaMenu }));
  };

  handleUploadClick = () => {
    this.fileInputRef.current.click();
    this.setState({ showMediaMenu: false });
  };

  handleUrlClick = () => {
    const { onShowUrlInput } = this.props;
    onShowUrlInput();
    this.setState({ showMediaMenu: false });
  };

  handleLibraryClick = () => {
    this.setState({ showMediaMenu: false, showLibraryPicker: true });
  };

  handleLibrarySelect = (selectedAssets) => {
    const { onLibrarySelect } = this.props;
    if (onLibrarySelect) {
      onLibrarySelect(selectedAssets);
    }
    this.setState({ showLibraryPicker: false });
  };

  handleClickFileInput = () => {
    this.fileInputRef.current.click();
  };

  handleCloseLibraryPicker = () => {
    this.setState({ showLibraryPicker: false });
  };

  render() {
    const {
      onEnhanceWithAI,
      postText,
      charCount,
      isUploading,
      isStory,
      hasSelection,
    } = this.props;
    const { showMediaMenu } = this.state;

    const hasText = postText && postText.trim().length > 0;

    return (
      <div className="p-3 border-t border-border flex flex-wrap items-center justify-between gap-2 sm:gap-0 bg-surface z-10">
        <div className="flex items-center gap-2 sm:gap-4">
          <div
            className="relative flex items-center bg-background rounded-lg p-1 border border-border"
            ref={this.mediaMenuRef}
          >
            <button
              onClick={this.handleClickFileInput}
              className={`p-2 px-3 rounded-md transition-all flex items-center gap-2 shadow-sm ${
                this.props.disabled
                  ? "text-text-muted bg-transparent cursor-not-allowed"
                  : "text-text-secondary hover:bg-surface hover:text-primary hover:shadow"
              }`}
              title="Upload File"
              disabled={isUploading || this.props.disabled}
            >
              <HiPhoto size={18} />
            </button>
            <div className="w-px h-5 bg-border mx-1"></div>
            <button
              onClick={this.toggleMediaMenu}
              className={`p-2 rounded-md transition-all ${
                this.props.disabled
                  ? "text-text-muted cursor-not-allowed"
                  : "text-text-secondary hover:bg-surface hover:text-primary"
              }`}
              title="More Options"
              disabled={this.props.disabled}
            >
              <HiChevronUp size={16} />
            </button>
            {showMediaMenu && (
              <div className="absolute bottom-12 left-0 w-52 bg-surface shadow-xl rounded-lg border border-border overflow-hidden z-50">
                <button
                  onClick={this.handleUploadClick}
                  className="w-full text-left px-4 py-3 text-sm text-text-main hover:bg-background flex items-center gap-2"
                >
                  <HiUpload size={16} /> Import File
                </button>
                <button
                  onClick={this.handleUrlClick}
                  className="w-full text-left px-4 py-3 text-sm text-text-main hover:bg-background flex items-center gap-2"
                >
                  <HiLink size={16} /> Add from URL
                </button>
                <button
                  onClick={this.handleLibraryClick}
                  className="w-full text-left px-4 py-3 text-sm text-text-main hover:bg-background flex items-center gap-2 border-t border-border"
                >
                  <HiBookOpen size={16} /> From Library
                </button>
              </div>
            )}
          </div>
          {!isStory && (
            <div className="hidden sm:flex items-center gap-3 text-text-muted">
              <button
                className="hover:text-primary transition-colors"
                title="Check in"
              >
                <HiMapPin size={20} />
              </button>
              <button
                className="hover:text-primary transition-colors"
                title="Get Messages"
              >
                <HiChatBubbleLeft size={20} />
              </button>
              <button
                className="hover:text-primary transition-colors"
                title="Get Calls"
              >
                <HiPhone size={20} />
              </button>
              <button
                className="hover:text-primary transition-colors"
                title="More"
              >
                <HiEllipsisHorizontal size={20} />
              </button>
            </div>
          )}
        </div>
        {!isStory && (
          <div className="flex items-center gap-4">
            <button
              onClick={onEnhanceWithAI}
              disabled={!hasText || isUploading}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 ${
                hasSelection
                  ? "text-white bg-slate-900 hover:bg-slate-800 shadow-sm"
                  : "text-primary-foreground bg-primary hover:bg-primary-hover shadow-sm"
              }`}
              title={
                hasSelection
                  ? "Enhance selected text with AI"
                  : "Enhance all text with AI"
              }
            >
              <HiSparkles size={16} />
              <span className="hidden sm:inline">
                {hasSelection ? "Enhance Selection" : "Enhance with AI"}
              </span>
            </button>
            <div className="text-xs font-bold text-text-muted bg-background px-2 py-1 rounded-md border border-border">
              {charCount} chars
            </div>
          </div>
        )}
        <input
          type="file"
          ref={this.fileInputRef}
          className="hidden"
          multiple
          accept=".jpg,.jpeg,.png,.gif,.mp4,.mov,.avi,.mkv,.webm"
          onChange={this.handleFileChange}
        />

        <MediaLibraryPickerModal
          isOpen={this.state.showLibraryPicker}
          onClose={this.handleCloseLibraryPicker}
          onSelect={this.handleLibrarySelect}
          title="Select from Library"
        />
      </div>
    );
  }
}

export default EditorToolbar;
