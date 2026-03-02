/**
 * CaptionEditor Component
 *
 * Wrapper component cho caption editing với emoji, hashtags, AI
 * Reusable cho Posts, Reels, và Stories
 */
import React, { Component } from "react";
import {
  HiFaceSmile,
  HiHashtag,
  HiSparkles,
  HiCommandLine,
} from "react-icons/hi2";
import EmojiPicker from "emoji-picker-react";
import { cn } from "@/shared/utils/uiUtils";
import PlaceholderPicker from "@/shared/components/ui/PlaceholderPicker";

class CaptionEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showEmojiPicker: false,
      showPlaceholderPicker: false,
    };
    this.textareaRef = React.createRef();
  }

  handleEmojiClick = (emojiData) => {
    const { value, onChange } = this.props;
    onChange(value + emojiData.emoji);
    this.setState({ showEmojiPicker: false });
  };

  handlePlaceholderSelect = (key) => {
    const { value, onChange } = this.props;
    // Insert placeholder at cursor or end
    const placeholder = `{${key}}`;
    const textarea = this.textareaRef.current;

    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue =
        value.substring(0, start) + placeholder + value.substring(end);
      onChange(newValue);

      // Restore focus and cursor position (approximation)
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(
          start + placeholder.length,
          start + placeholder.length,
        );
      }, 0);
    } else {
      onChange(value + placeholder);
    }
  };

  handleAddHashtag = () => {
    const { value, onChange, onOpenHashtagManager } = this.props;
    if (onOpenHashtagManager) {
      onOpenHashtagManager();
    } else {
      onChange(value + " #");
    }
  };

  render() {
    const {
      value,
      onChange,
      placeholder = "Write a caption...",
      maxLength,
      label,
      onAIEnhance,
      disabled = false,
      rows = 4,
      className,
    } = this.props;
    const { showEmojiPicker, showPlaceholderPicker } = this.state;

    const charCount = value?.length || 0;
    const isNearLimit = maxLength && charCount > maxLength * 0.9;
    const isOverLimit = maxLength && charCount > maxLength;

    return (
      <div className={cn("relative", className)}>
        {label && (
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            {label}
          </label>
        )}

        <div className="relative">
          <textarea
            ref={this.textareaRef}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            rows={rows}
            className={cn(
              "w-full px-3 py-2.5 bg-slate-50 border rounded-lg text-sm text-slate-900 resize-none focus:outline-none focus:ring-2 transition-all",
              isOverLimit
                ? "border-red-500 focus:ring-red-500/20"
                : isNearLimit
                  ? "border-yellow-500 focus:ring-yellow-500/20"
                  : "border-slate-200 focus:ring-blue-500/20 focus:border-blue-500",
              disabled && "opacity-60 cursor-not-allowed",
            )}
          />

          {/* Toolbar */}
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-1">
              {/* Emoji Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    this.setState((prev) => ({
                      showEmojiPicker: !prev.showEmojiPicker,
                    }))
                  }
                  disabled={disabled}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                  title="Add emoji"
                >
                  <HiFaceSmile size={18} />
                </button>

                {showEmojiPicker && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => this.setState({ showEmojiPicker: false })}
                    />
                    <div className="absolute bottom-full left-0 mb-2 z-50">
                      <EmojiPicker onEmojiClick={this.handleEmojiClick} />
                    </div>
                  </>
                )}
              </div>

              {/* Placeholder Button */}
              <button
                type="button"
                onClick={() => this.setState({ showPlaceholderPicker: true })}
                disabled={disabled}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                title="Insert Variable"
              >
                <HiCommandLine size={18} />
              </button>

              {/* Hashtag Button */}
              <button
                type="button"
                onClick={this.handleAddHashtag}
                disabled={disabled}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                title="Add hashtags"
              >
                <HiHashtag size={18} />
              </button>

              {/* AI Enhance Button */}
              {onAIEnhance && (
                <button
                  type="button"
                  onClick={onAIEnhance}
                  disabled={disabled}
                  className="p-2 text-blue-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                  title="AI Enhance"
                >
                  <HiSparkles size={18} />
                </button>
              )}
            </div>

            {/* Character Count */}
            {maxLength && (
              <span
                className={cn(
                  "text-[10px] font-medium",
                  isOverLimit
                    ? "text-red-500"
                    : isNearLimit
                      ? "text-yellow-500"
                      : "text-slate-400",
                )}
              >
                {charCount}/{maxLength}
              </span>
            )}
          </div>
        </div>

        {/* Placeholder Picker Modal */}
        <PlaceholderPicker
          isOpen={showPlaceholderPicker}
          onClose={() => this.setState({ showPlaceholderPicker: false })}
          onSelect={this.handlePlaceholderSelect}
        />
      </div>
    );
  }
}

export default CaptionEditor;
