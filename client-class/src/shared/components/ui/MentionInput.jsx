/**
 * MentionInput
 *
 * A textarea component that supports @mentions with autocomplete.
 * Fixed for pixel-perfect cursor sync by using readable text in textarea
 * and mapping metadata for submissions.
 */

import React, { Component, createRef } from "react";
import { HiAtSymbol } from "react-icons/hi2";
import AccountAvatar from "./AccountAvatar";

class MentionInput extends Component {
  constructor(props) {
    super(props);
    this.state = {
      text: "", // Readable text (e.g., "Hello @John ")
      mentions: [], // Array of { id, name, start, length }
      showSuggestions: false,
      filteredUsers: [],
      selectedIndex: 0,
      mentionStartIndex: -1,
      mentionQuery: "",
    };
    this.textareaRef = createRef();
  }

  componentDidMount() {
    if (this.props.value) {
      this.handleInitialValue(this.props.value);
    }
  }

  // Convert markup: @[Name](id) -> Readable: @Name
  handleInitialValue = (markup) => {
    if (!markup) return;
    const regex = /@\[([^\]]+)\]\(([^)]+)\)/g;
    let match;
    let plainText = markup;
    const mentions = [];
    let offset = 0;

    while ((match = regex.exec(markup)) !== null) {
      const [fullMatch, name, id] = match;
      const displayName = `@${name}`;
      const start = match.index - offset;

      mentions.push({ id, name, start, length: displayName.length });

      plainText = plainText.replace(fullMatch, displayName);
      offset += fullMatch.length - displayName.length;
    }

    this.setState({ text: plainText, mentions });
  };

  // Convert Readable + Metadata -> Markup for parent
  getMarkupText = (text, mentions) => {
    let result = text;
    // Sort mentions by start index descending to replace without breaking indices
    const sorted = [...mentions].sort((a, b) => b.start - a.start);

    sorted.forEach((m) => {
      const markup = `@[${m.name}](${m.id})`;
      result =
        result.substring(0, m.start) +
        markup +
        result.substring(m.start + m.length);
    });

    return result;
  };

  handleChange = (e) => {
    const newText = e.target.value;
    const { text: oldText, mentions: oldMentions } = this.state;
    const cursorPos = e.target.selectionStart;

    // Calculate diff to update mention positions
    const diff = newText.length - oldText.length;
    const changePos =
      e.nativeEvent.inputType === "deleteContentBackward"
        ? cursorPos
        : cursorPos - diff;

    const newMentions = [];
    for (const m of oldMentions) {
      // If change is inside mention, delete the mention
      if (changePos >= m.start && changePos < m.start + m.length) {
        continue;
      }

      // If change is before mention, shift it
      if (changePos <= m.start) {
        newMentions.push({ ...m, start: m.start + diff });
      } else {
        newMentions.push(m);
      }
    }

    this.setState({ text: newText, mentions: newMentions }, () => {
      this.checkForMention(newText, cursorPos);
      const markup = this.getMarkupText(newText, newMentions);
      const ids = newMentions.map((m) => m.id);
      this.props.onChange?.(markup, ids);
    });
  };

  checkForMention = (text, cursorPos) => {
    let mentionStart = -1;
    for (let i = cursorPos - 1; i >= 0; i--) {
      const char = text[i];
      if (char === "@") {
        mentionStart = i;
        break;
      }
      if (/\s/.test(char)) break;
    }

    if (mentionStart >= 0) {
      const query = text.substring(mentionStart + 1, cursorPos).toLowerCase();
      const { users = [] } = this.props;
      const filtered = users
        .filter(
          (u) =>
            (u.userName || u.displayName || "").toLowerCase().includes(query) ||
            u.email?.toLowerCase().includes(query),
        )
        .slice(0, 6);

      this.setState({
        showSuggestions: filtered.length > 0,
        filteredUsers: filtered,
        selectedIndex: 0,
        mentionStartIndex: mentionStart,
        mentionQuery: query,
      });
    } else {
      this.setState({
        showSuggestions: false,
        filteredUsers: [],
        mentionStartIndex: -1,
      });
    }
  };

  handleKeyDown = (e) => {
    const { showSuggestions, selectedIndex, filteredUsers } = this.state;

    if (showSuggestions && filteredUsers.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.setState((prev) => ({
          selectedIndex: (prev.selectedIndex + 1) % prev.filteredUsers.length,
        }));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.setState((prev) => ({
          selectedIndex:
            (prev.selectedIndex - 1 + prev.filteredUsers.length) %
            prev.filteredUsers.length,
        }));
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        this.selectMention(filteredUsers[selectedIndex]);
      } else if (e.key === "Escape") {
        this.setState({ showSuggestions: false });
      }
    } else {
      this.props.onKeyDown?.(e);
    }
  };

  selectMention = (user) => {
    if (!user) return;
    const { text, mentionStartIndex, mentions } = this.state;
    const name = user.userName || user.displayName || "Unknown";
    const id = user.userId || user.id;

    const displayName = `@${name}`;
    const before = text.substring(0, mentionStartIndex);
    const after = text.substring(
      this.textareaRef.current.selectionStart || text.length,
    );

    const newText = `${before}${displayName} ${after}`;
    const newMention = {
      id,
      name,
      start: mentionStartIndex,
      length: displayName.length,
    };
    const newMentions = [...mentions, newMention];

    this.setState(
      {
        text: newText,
        mentions: newMentions,
        showSuggestions: false,
        filteredUsers: [],
        mentionStartIndex: -1,
      },
      () => {
        const newCursorPos = mentionStartIndex + displayName.length + 1;
        this.textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        this.textareaRef.current.focus();

        const markup = this.getMarkupText(newText, newMentions);
        this.props.onChange?.(
          markup,
          newMentions.map((m) => m.id),
        );
      },
    );
  };

  renderHighlighter = () => {
    const { text, mentions } = this.state;
    if (!text) return null;

    const sortedMentions = [...mentions].sort((a, b) => a.start - b.start);
    const elements = [];
    let lastIdx = 0;

    sortedMentions.forEach((m, i) => {
      // Plain text before mention
      if (m.start > lastIdx) {
        elements.push(
          <span key={`t-${i}`} className="text-slate-700">
            {text.substring(lastIdx, m.start)}
          </span>,
        );
      }
      // Mention tag
      elements.push(
        <span
          key={`m-${i}`}
          className="inline-flex items-baseline px-1.5 py-0.5 rounded-md font-semibold text-[13px] bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/60 mx-0.5 shadow-sm"
        >
          <span className="opacity-70 mr-0.5">@</span>
          {m.name}
        </span>,
      );
      lastIdx = m.start + m.length;
    });

    // Remaining text
    if (lastIdx < text.length) {
      elements.push(
        <span key="t-last" className="text-slate-700">
          {text.substring(lastIdx)}
        </span>,
      );
    }

    return (
      <div
        className="absolute inset-0 px-3 py-2 text-sm pointer-events-none whitespace-pre-wrap break-words overflow-hidden border border-transparent"
        style={{
          fontFamily: "inherit",
          fontSize: "inherit",
          lineHeight: "inherit",
          letterSpacing: "inherit",
        }}
        aria-hidden="true"
      >
        {elements}
        <span className="text-transparent"> </span>
      </div>
    );
  };

  render() {
    const {
      placeholder = "Type a message...",
      className = "",
      rows = 1,
      maxRows = 4,
      disabled = false,
    } = this.props;
    const { text, showSuggestions, filteredUsers, selectedIndex } = this.state;

    return (
      <div
        className={`relative w-full rounded-lg border border-slate-200 bg-white focus-within:ring-1 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-all ${className}`}
      >
        {this.renderHighlighter()}
        <textarea
          ref={this.textareaRef}
          value={text}
          onChange={this.handleChange}
          onKeyDown={this.handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
          className="relative w-full px-3 py-2 text-sm bg-transparent border-none focus:ring-0 focus:outline-none resize-none placeholder:text-slate-400 z-10"
          style={{
            maxHeight: `${maxRows * 1.5}rem`,
            color: "transparent",
            caretColor: "#4f46e5",
          }}
        />

        {showSuggestions && (
          <div className="absolute bottom-full left-0 w-full max-w-xs mb-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-xs font-medium text-slate-500 flex items-center gap-1">
              <HiAtSymbol className="w-3 h-3" /> Mention someone
            </div>
            <div className="max-h-48 overflow-y-auto">
              {filteredUsers.map((user, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => this.selectMention(user)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${idx === selectedIndex ? "bg-indigo-50" : "hover:bg-slate-50"}`}
                >
                  <AccountAvatar
                    name={user.userName || user.displayName}
                    src={user.userAvatar || user.avatar}
                    size="xs"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {user.userName || user.displayName}
                    </p>
                    {user.email && (
                      <p className="text-xs text-slate-400 truncate">
                        {user.email}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default MentionInput;
