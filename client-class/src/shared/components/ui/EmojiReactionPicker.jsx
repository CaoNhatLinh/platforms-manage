/**
 * EmojiReactionPicker
 *
 * Compact emoji reaction picker for approval comments.
 * Shows current reactions and allows adding/removing reactions.
 * Beautiful, minimal design matching the chat UI.
 */

import React, { Component, createRef } from "react";
import { HiPlus, HiFaceSmile } from "react-icons/hi2";

const EMOJI_LIST = ["👍", "❤️", "😄", "😮", "😢", "🎉", "🔥", "👏"];

class EmojiReactionPicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showPicker: props.inline || false,
    };
    this.pickerRef = createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (e) => {
    if (this.pickerRef.current && !this.pickerRef.current.contains(e.target)) {
      const { inline, onClose } = this.props;
      if (inline && onClose) {
        onClose();
      } else {
        this.setState({ showPicker: false });
      }
    }
  };

  handleEmojiClick = (emoji) => {
    const { onReact, onSelect, commentId, inline, onClose } = this.props;
    if (onSelect) {
      onSelect(emoji);
    } else if (onReact) {
      onReact(commentId, emoji);
    }

    if (inline && onClose) {
      onClose();
    } else {
      this.setState({ showPicker: false });
    }
  };

  render() {
    const { reactions = [], compact = false, inline = false } = this.props;
    const { showPicker } = this.state;

    // Group reactions by emoji
    const groupedReactions = reactions.reduce((acc, r) => {
      acc[r.emoji] = acc[r.emoji] || { count: 0, hasReacted: false, users: [] };
      acc[r.emoji].count = r.count;
      acc[r.emoji].hasReacted = r.hasReacted;
      acc[r.emoji].users = r.users || [];
      return acc;
    }, {});

    const hasReactions = Object.keys(groupedReactions).length > 0;

    if (inline) {
      return (
        <div
          className="bg-white rounded-xl shadow-lg border border-slate-200 p-2 flex gap-1 animate-in fade-in zoom-in-95 duration-150"
          ref={this.pickerRef}
        >
          {EMOJI_LIST.map((emoji) => {
            const isSelected = groupedReactions[emoji]?.hasReacted;
            return (
              <button
                key={emoji}
                onClick={() => this.handleEmojiClick(emoji)}
                className={`w-8 h-8 flex items-center justify-center rounded-lg text-lg transition-all hover:scale-110 ${
                  isSelected ? "bg-indigo-100" : "hover:bg-slate-100"
                }`}
              >
                {emoji}
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <div
        className="relative inline-flex items-center gap-1"
        ref={this.pickerRef}
      >
        {/* Existing reactions */}
        {hasReactions && (
          <div className="flex items-center gap-0.5 flex-wrap">
            {Object.entries(groupedReactions).map(([emoji, data]) => (
              <button
                key={emoji}
                onClick={() => this.handleEmojiClick(emoji)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs transition-all duration-150 ${
                  data.hasReacted
                    ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-transparent"
                }`}
                title={data.users.map((u) => u.userName).join(", ")}
              >
                <span>{emoji}</span>
                <span className="font-medium">{data.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* Add reaction button */}
        <button
          onClick={() => this.setState({ showPicker: !showPicker })}
          className={`p-1 rounded-full transition-all duration-150 ${
            compact ? "opacity-0 group-hover:opacity-100" : ""
          } ${
            showPicker
              ? "bg-slate-200 text-slate-700"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          }`}
          title="Add reaction"
        >
          {hasReactions ? (
            <HiPlus className="w-3.5 h-3.5" />
          ) : (
            <HiFaceSmile className="w-4 h-4" />
          )}
        </button>

        {/* Emoji picker popup */}
        {showPicker && (
          <div className="absolute bottom-full left-0 mb-2 z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-2 flex gap-1">
              {EMOJI_LIST.map((emoji) => {
                const isSelected = groupedReactions[emoji]?.hasReacted;
                return (
                  <button
                    key={emoji}
                    onClick={() => this.handleEmojiClick(emoji)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-lg transition-all hover:scale-110 ${
                      isSelected ? "bg-indigo-100" : "hover:bg-slate-100"
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default EmojiReactionPicker;
