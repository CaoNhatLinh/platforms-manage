import React, { Component } from "react";
import {
  FaBold,
  FaItalic,
  FaUnderline,
  FaStrikethrough,
  FaListUl,
  FaListOl,
  FaLink,
  FaUnlink,
} from "react-icons/fa";
import { placeholderService } from "@/shared/services/placeholderService";
import "./RichTextEditor.scss";

/**
 * RichTextEditor - Production-ready contentEditable editor
 *
 * Supports two usage patterns:
 * 1. Controlled via `initialValue` prop (BaseEditor pattern) - parent sets HTML once, editor manages internally
 * 2. Controlled via `value` prop (SmartCaptionEditor pattern) - parent owns state, editor syncs
 *
 * Public API (via ref):
 * - insertAtCursor(text)    : Insert plain text at cursor position
 * - insertHTMLAtCursor(html): Insert HTML at cursor position
 * - replaceSelection(html)  : Replace current selection with HTML
 * - setContent(html)        : Replace entire editor content
 * - getContent()            : Get current HTML content
 * - getPlainText()          : Get current plain text content
 * - focus()                 : Focus the editor
 */
class RichTextEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeFormats: new Set(),
      selectedText: "",
      selectionRange: null,
      // Placeholder autocomplete
      showAutocomplete: false,
      autocompleteItems: [],
      autocompleteIndex: 0,
      autocompletePosition: { top: 0, left: 0 },
      autocompleteQuery: "",
    };
    this.editorRef = React.createRef();
    this.autocompleteRef = React.createRef();
    // Track whether changes are internal (from user typing/API) to avoid
    // circular updates when parent sets value back
    this._isInternalChange = false;
    this._lastExternalValue = props.initialValue || props.value || "";
    this._highlightTimer = null;
  }

  componentDidMount() {
    document.addEventListener("selectionchange", this.handleSelectionChange);
    document.addEventListener("click", this._handleClickOutside);
    const initialContent = this.props.initialValue || this.props.value || "";
    if (initialContent && this.editorRef.current) {
      this.editorRef.current.innerHTML = initialContent;
      this._lastExternalValue = initialContent;
      // Highlight any existing placeholders
      this._scheduleHighlight();
    }
  }

  componentWillUnmount() {
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    document.removeEventListener("click", this._handleClickOutside);
    clearTimeout(this._highlightTimer);
  }

  componentDidUpdate(prevProps) {
    // Handle `initialValue` prop changes (BaseEditor pattern)
    if (
      this.props.initialValue !== undefined &&
      prevProps.initialValue !== this.props.initialValue
    ) {
      if (!this._isInternalChange && this.editorRef.current) {
        const newVal = this.props.initialValue || "";
        // Always update when the prop actually changed (parent explicitly set a new value)
        if (this.editorRef.current.innerHTML !== newVal) {
          this._lastExternalValue = newVal;
          this._preserveCursorAndSetContent(newVal);
        }
      }
    }

    // Handle `value` prop changes (SmartCaptionEditor / TemplateForm pattern)
    if (
      this.props.value !== undefined &&
      prevProps.value !== this.props.value
    ) {
      if (!this._isInternalChange && this.editorRef.current) {
        const newVal = this.props.value || "";
        // Always update when the prop actually changed - fixes template edit pre-fill bug
        // The old code also compared _lastExternalValue which could be stale from a
        // previous handleInput, causing the editor to skip the update
        if (this.editorRef.current.innerHTML !== newVal) {
          this._lastExternalValue = newVal;
          this._preserveCursorAndSetContent(newVal);
        }
      }
    }

    this._isInternalChange = false;
  }

  /**
   * Set innerHTML while trying to preserve cursor position
   */
  _preserveCursorAndSetContent = (html) => {
    if (!this.editorRef.current) return;

    // Save current cursor offset
    const selection = window.getSelection();
    let cursorOffset = -1;
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (this.editorRef.current.contains(range.commonAncestorContainer)) {
        // Get text offset before cursor
        const preRange = document.createRange();
        preRange.selectNodeContents(this.editorRef.current);
        preRange.setEnd(range.startContainer, range.startOffset);
        cursorOffset = preRange.toString().length;
      }
    }

    this.editorRef.current.innerHTML = html;

    // Restore cursor if possible
    if (cursorOffset >= 0 && selection) {
      try {
        this._setCursorAtTextOffset(cursorOffset);
      } catch {
        // Silently fail - cursor will be at start
      }
    }
  };

  /**
   * Set cursor at a given plain-text offset within the editor
   */
  _setCursorAtTextOffset = (offset) => {
    const editor = this.editorRef.current;
    if (!editor) return;

    const walker = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT,
      null,
    );
    let charCount = 0;
    let node;

    while ((node = walker.nextNode())) {
      const nodeLen = node.textContent.length;
      if (charCount + nodeLen >= offset) {
        const range = document.createRange();
        range.setStart(node, offset - charCount);
        range.collapse(true);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        return;
      }
      charCount += nodeLen;
    }

    // If offset is beyond content, place at end
    this._placeCursorAtEnd();
  };

  _placeCursorAtEnd = () => {
    if (!this.editorRef.current) return;
    const range = document.createRange();
    range.selectNodeContents(this.editorRef.current);
    range.collapse(false);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };

  // =================== PLACEHOLDER HIGHLIGHT ===================

  /**
   * Get the plain-text offset of the cursor within the editor
   */
  _getCursorTextOffset = () => {
    const editor = this.editorRef.current;
    if (!editor) return -1;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return -1;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return -1;
    try {
      const preRange = document.createRange();
      preRange.selectNodeContents(editor);
      preRange.setEnd(range.startContainer, range.startOffset);
      return preRange.toString().length;
    } catch {
      return -1;
    }
  };

  /**
   * Schedule a debounced placeholder highlight pass
   */
  _scheduleHighlight = () => {
    if (!this.props.enablePlaceholderHighlight) return;
    clearTimeout(this._highlightTimer);
    this._highlightTimer = setTimeout(() => {
      this._highlightPlaceholdersInDOM();
    }, 350);
  };

  /**
   * Walk DOM text nodes and wrap {placeholder} patterns in highlight spans.
   * Preserves cursor position via text-offset save/restore.
   */
  _highlightPlaceholdersInDOM = () => {
    const editor = this.editorRef.current;
    if (!editor) return;

    const cursorOffset = this._getCursorTextOffset();

    // 1. Unwrap existing placeholder-token spans back to plain text
    const existingSpans = editor.querySelectorAll(".placeholder-token");
    existingSpans.forEach((span) => {
      const parent = span.parentNode;
      while (span.firstChild) {
        parent.insertBefore(span.firstChild, span);
      }
      parent.removeChild(span);
    });
    editor.normalize(); // merge adjacent text nodes

    // 2. Collect text nodes that contain {key} patterns
    const walker = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT,
      null,
    );
    const toProcess = [];
    let node;
    while ((node = walker.nextNode())) {
      if (/{[a-zA-Z0-9_.]+}/.test(node.textContent)) {
        toProcess.push(node);
      }
    }

    // 3. Split and wrap each text node
    for (const textNode of toProcess) {
      const text = textNode.textContent;
      const regex = /{[a-zA-Z0-9_.]+}/g;
      let match;
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          fragment.appendChild(
            document.createTextNode(text.slice(lastIndex, match.index)),
          );
        }
        const span = document.createElement("span");
        span.className = "placeholder-token";
        span.textContent = match[0];
        fragment.appendChild(span);
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      textNode.parentNode.replaceChild(fragment, textNode);
    }

    // 4. Restore cursor
    if (cursorOffset >= 0) {
      try {
        this._setCursorAtTextOffset(cursorOffset);
      } catch {
        /* ok */
      }
    }
  };

  // =================== AUTOCOMPLETE ===================

  _handleClickOutside = (e) => {
    if (
      this.autocompleteRef.current &&
      !this.autocompleteRef.current.contains(e.target)
    ) {
      this.setState({ showAutocomplete: false });
    }
  };

  /**
   * Check if cursor is inside an opening { and show autocomplete
   */
  _checkAutocomplete = () => {
    if (!this.props.enablePlaceholderHighlight) {
      return;
    }

    const editor = this.editorRef.current;
    if (!editor) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      this.setState({ showAutocomplete: false });
      return;
    }

    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) {
      this.setState({ showAutocomplete: false });
      return;
    }

    // Get text before cursor in current text node
    let textBeforeCursor = "";
    const node = range.startContainer;
    if (node.nodeType === Node.TEXT_NODE) {
      textBeforeCursor = node.textContent.substring(0, range.startOffset);
    } else {
      this.setState({ showAutocomplete: false });
      return;
    }

    // Find latest unclosed {
    const openIdx = textBeforeCursor.lastIndexOf("{");
    const closeIdx = textBeforeCursor.lastIndexOf("}");

    if (openIdx >= 0 && openIdx > closeIdx) {
      const query = textBeforeCursor.substring(openIdx + 1);
      // Don't show for very long queries or spaces
      if (query.length > 30 || /\s/.test(query)) {
        this.setState({ showAutocomplete: false });
        return;
      }

      // Get suggestions from service
      let items = [];
      try {
        items = placeholderService.getSuggestions(query) || [];
      } catch {
        items = [];
      }

      if (items.length === 0) {
        this.setState({ showAutocomplete: false });
        return;
      }

      // Position dropdown near caret
      const caretRect = range.getBoundingClientRect();
      const editorRect = editor.getBoundingClientRect();
      const top = caretRect.bottom - editorRect.top + 4;
      const left = caretRect.left - editorRect.left;

      this.setState({
        showAutocomplete: true,
        autocompleteItems: items.slice(0, 8),
        autocompleteIndex: 0,
        autocompletePosition: { top, left },
        autocompleteQuery: query,
        _autocompleteOpenIdx: openIdx,
      });
    } else {
      this.setState({ showAutocomplete: false });
    }
  };

  /**
   * Insert a selected placeholder from autocomplete
   */
  _handleAutocompleteSelect = (item) => {
    const editor = this.editorRef.current;
    if (!editor) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return;

    const textBefore = node.textContent.substring(0, range.startOffset);
    const textAfter = node.textContent.substring(range.startOffset);
    const openIdx = textBefore.lastIndexOf("{");

    if (openIdx < 0) return;

    // Replace from { to cursor with the full placeholder token
    const key = item.key || item;
    const newTextBefore = textBefore.substring(0, openIdx) + `{${key}}`;
    node.textContent = newTextBefore + textAfter;

    // Place cursor after the inserted token
    const newCursorPos = newTextBefore.length;
    const newRange = document.createRange();
    newRange.setStart(node, newCursorPos);
    newRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(newRange);

    this.setState({ showAutocomplete: false });
    this.handleInput();
  };

  handleSelectionChange = () => {
    if (!this.editorRef.current) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);

    if (!this.editorRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    const selectedText = selection.toString();

    this.setState({
      selectedText,
      selectionRange: selectedText ? range.cloneRange() : null,
    });

    this.updateFormatState();

    if (this.props.onSelectionChange) {
      this.props.onSelectionChange(selectedText, range);
    }
  };

  updateFormatState = () => {
    if (!this.editorRef.current) return;
    const formats = new Set();
    if (document.queryCommandState("bold")) formats.add("bold");
    if (document.queryCommandState("italic")) formats.add("italic");
    if (document.queryCommandState("underline")) formats.add("underline");
    if (document.queryCommandState("strikeThrough"))
      formats.add("strikethrough");
    if (document.queryCommandState("insertUnorderedList"))
      formats.add("unorderedList");
    if (document.queryCommandState("insertOrderedList"))
      formats.add("orderedList");
    this.setState({ activeFormats: formats });
  };

  execCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    this.editorRef.current?.focus();
    this.updateFormatState();
    this.handleInput();
  };

  handleInput = () => {
    if (!this.editorRef.current) return;

    let html = this.editorRef.current.innerHTML;
    const plainText = this.editorRef.current.innerText;

    // Normalize &nbsp; to regular spaces in output
    if (html) {
      html = html.replace(/&nbsp;/g, " ");
    }

    // Strip placeholder-token spans from HTML for clean output
    if (html) {
      html = html.replace(
        /<span class="placeholder-token">(.*?)<\/span>/gi,
        "$1",
      );
    }

    // Mark as internal change to prevent componentDidUpdate from overwriting
    this._isInternalChange = true;
    this._lastExternalValue = html;

    if (this.props.onChange) {
      this.props.onChange(html, plainText);
    }

    // Trigger placeholder features
    this._scheduleHighlight();
    this._checkAutocomplete();
  };

  handleKeyDown = (e) => {
    // Autocomplete navigation
    if (this.state.showAutocomplete) {
      const { autocompleteItems, autocompleteIndex } = this.state;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          this.setState({
            autocompleteIndex:
              (autocompleteIndex + 1) % autocompleteItems.length,
          });
          return;
        case "ArrowUp":
          e.preventDefault();
          this.setState({
            autocompleteIndex:
              (autocompleteIndex - 1 + autocompleteItems.length) %
              autocompleteItems.length,
          });
          return;
        case "Enter":
        case "Tab":
          e.preventDefault();
          if (autocompleteItems[autocompleteIndex]) {
            this._handleAutocompleteSelect(
              autocompleteItems[autocompleteIndex],
            );
          }
          return;
        case "Escape":
          e.preventDefault();
          this.setState({ showAutocomplete: false });
          return;
        default:
          break;
      }
    }

    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case "b":
          e.preventDefault();
          this.execCommand("bold");
          break;
        case "i":
          e.preventDefault();
          this.execCommand("italic");
          break;
        case "u":
          e.preventDefault();
          this.execCommand("underline");
          break;
        default:
          break;
      }
    }
  };

  handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
  };

  promptLink = () => {
    const url = prompt("Enter URL:");
    if (url) {
      this.execCommand("createLink", url);
    }
  };

  // =================== PUBLIC API ===================

  /**
   * Replace current text selection with HTML content
   */
  replaceSelection = (newContent) => {
    const { selectionRange } = this.state;
    if (!selectionRange || !this.editorRef.current) return;

    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(selectionRange);

    document.execCommand("insertHTML", false, newContent);

    this.handleInput();
    this.setState({ selectedText: "", selectionRange: null });
  };

  /**
   * Insert plain text at the current cursor position.
   * If no cursor or editor is empty, places text and cursor at end.
   */
  insertAtCursor = (content) => {
    if (!this.editorRef.current) return;

    // Ensure editor is focused first
    this.editorRef.current.focus();

    // Small delay to ensure focus has taken effect (especially on empty editors)
    requestAnimationFrame(() => {
      const selection = window.getSelection();

      // If there's a valid selection inside the editor, insert at cursor
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (this.editorRef.current.contains(range.commonAncestorContainer)) {
          range.deleteContents();
          const textNode = document.createTextNode(content);
          range.insertNode(textNode);
          range.setStartAfter(textNode);
          range.setEndAfter(textNode);
          selection.removeAllRanges();
          selection.addRange(range);
          this.handleInput();
          return;
        }
      }

      // Fallback: place cursor at end and insert
      this._placeCursorAtEnd();
      const fallbackSelection = window.getSelection();
      if (fallbackSelection && fallbackSelection.rangeCount > 0) {
        const range = fallbackSelection.getRangeAt(0);
        const textNode = document.createTextNode(content);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        fallbackSelection.removeAllRanges();
        fallbackSelection.addRange(range);
      } else {
        // Last resort: just append
        this.editorRef.current.appendChild(document.createTextNode(content));
      }
      this.handleInput();
    });
  };

  /**
   * Insert HTML at the current cursor position.
   * If no cursor, appends to the end.
   */
  insertHTMLAtCursor = (html) => {
    if (!this.editorRef.current) return;

    this.editorRef.current.focus();
    const selection = window.getSelection();

    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (this.editorRef.current.contains(range.commonAncestorContainer)) {
        document.execCommand("insertHTML", false, html);
        this.handleInput();
        return;
      }
    }

    // Fallback: append to end
    this.editorRef.current.innerHTML += html;
    this.handleInput();
    this._placeCursorAtEnd();
  };

  /**
   * Replace entire editor content
   */
  setContent = (content) => {
    if (!this.editorRef.current) return;
    this.editorRef.current.innerHTML = content || "";
    this.handleInput();
  };

  /**
   * Get current HTML content
   */
  getContent = () => {
    return this.editorRef.current?.innerHTML || "";
  };

  /**
   * Get current plain text content
   */
  getPlainText = () => {
    return this.editorRef.current?.innerText || "";
  };

  /**
   * Focus the editor
   */
  focus = () => {
    this.editorRef.current?.focus();
  };

  render() {
    const {
      activeFormats,
      showAutocomplete,
      autocompleteItems,
      autocompleteIndex,
      autocompletePosition,
    } = this.state;
    const { placeholder } = this.props;

    return (
      <div className="rich-editor-container" style={{ position: "relative" }}>
        <div className="rich-editor-toolbar">
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("bold") ? "active" : ""}`}
            onClick={() => this.execCommand("bold")}
            title="Bold (Ctrl+B)"
          >
            <FaBold size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("italic") ? "active" : ""}`}
            onClick={() => this.execCommand("italic")}
            title="Italic (Ctrl+I)"
          >
            <FaItalic size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("underline") ? "active" : ""}`}
            onClick={() => this.execCommand("underline")}
            title="Underline (Ctrl+U)"
          >
            <FaUnderline size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("strikethrough") ? "active" : ""}`}
            onClick={() => this.execCommand("strikeThrough")}
            title="Strikethrough"
          >
            <FaStrikethrough size={18} />
          </button>
          <div className="toolbar-separator" />
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("unorderedList") ? "active" : ""}`}
            onClick={() => this.execCommand("insertUnorderedList")}
            title="Bullet List"
          >
            <FaListUl size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("orderedList") ? "active" : ""}`}
            onClick={() => this.execCommand("insertOrderedList")}
            title="Numbered List"
          >
            <FaListOl size={18} />
          </button>
          <div className="toolbar-separator" />
          <button
            type="button"
            className="toolbar-button"
            onClick={this.promptLink}
            title="Insert Link"
          >
            <FaLink size={18} />
          </button>
          <button
            type="button"
            className="toolbar-button"
            onClick={() => this.execCommand("unlink")}
            title="Remove Link"
          >
            <FaUnlink size={18} />
          </button>
        </div>
        <div
          ref={this.editorRef}
          className="editor-content"
          contentEditable
          onInput={this.handleInput}
          onKeyDown={this.handleKeyDown}
          onPaste={this.handlePaste}
          onMouseUp={this.handleSelectionChange}
          onKeyUp={this.handleSelectionChange}
          placeholder={placeholder}
          dir="auto"
          spellCheck
          role="textbox"
          aria-multiline="true"
          aria-label={placeholder || "Text editor"}
        />

        {/* Placeholder autocomplete dropdown */}
        {showAutocomplete && autocompleteItems.length > 0 && (
          <div
            ref={this.autocompleteRef}
            className="placeholder-autocomplete"
            style={{
              position: "absolute",
              top: autocompletePosition.top,
              left: autocompletePosition.left,
              zIndex: 100,
            }}
          >
            {autocompleteItems.map((item, idx) => (
              <div
                key={item.key || idx}
                className={`placeholder-autocomplete-item ${idx === autocompleteIndex ? "active" : ""}`}
                onMouseDown={(e) => {
                  e.preventDefault(); // prevent blur
                  this._handleAutocompleteSelect(item);
                }}
                onMouseEnter={() => this.setState({ autocompleteIndex: idx })}
              >
                <span className="placeholder-autocomplete-key">{`{${item.key}}`}</span>
                {item.label && (
                  <span className="placeholder-autocomplete-label">
                    {item.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
}
export default RichTextEditor;
