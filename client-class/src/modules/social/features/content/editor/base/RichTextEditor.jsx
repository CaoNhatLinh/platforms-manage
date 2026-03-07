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
import { placeholderService } from "../../../../services/placeholderService";
import "./RichTextEditor.scss";

class RichTextEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeFormats: new Set(),
      selectedText: "",
      selectionRange: null,
      showAutocomplete: false,
      autocompleteItems: [],
      autocompleteIndex: 0,
      autocompletePosition: { top: 0, left: 0 },
      autocompleteQuery: "",
    };
    this.editorRef = React.createRef();
    this.autocompleteRef = React.createRef();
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
      this._scheduleHighlight();
    }
  }

  componentWillUnmount() {
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    document.removeEventListener("click", this._handleClickOutside);
    clearTimeout(this._highlightTimer);
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.initialValue !== undefined &&
      prevProps.initialValue !== this.props.initialValue
    ) {
      if (!this._isInternalChange && this.editorRef.current) {
        const newVal = this.props.initialValue || "";
        if (this.editorRef.current.innerHTML !== newVal) {
          this._lastExternalValue = newVal;
          this._preserveCursorAndSetContent(newVal);
        }
      }
    }

    if (
      this.props.value !== undefined &&
      prevProps.value !== this.props.value
    ) {
      if (!this._isInternalChange && this.editorRef.current) {
        const newVal = this.props.value || "";
        if (this.editorRef.current.innerHTML !== newVal) {
          this._lastExternalValue = newVal;
          this._preserveCursorAndSetContent(newVal);
        }
      }
    }

    this._isInternalChange = false;
  }

  _preserveCursorAndSetContent = (html) => {
    if (!this.editorRef.current) return;

    const selection = window.getSelection();
    let cursorOffset = -1;
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (this.editorRef.current.contains(range.commonAncestorContainer)) {
        const preRange = document.createRange();
        preRange.selectNodeContents(this.editorRef.current);
        preRange.setEnd(range.startContainer, range.startOffset);
        cursorOffset = preRange.toString().length;
      }
    }

    this.editorRef.current.innerHTML = html;

    if (cursorOffset >= 0 && selection) {
      try {
        this._setCursorAtTextOffset(cursorOffset);
      } catch {
      }
    }
  };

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

  _scheduleHighlight = () => {
    if (!this.props.enablePlaceholderHighlight) return;
    clearTimeout(this._highlightTimer);
    this._highlightTimer = setTimeout(() => {
      this._highlightPlaceholdersInDOM();
    }, 350);
  };

  _highlightPlaceholdersInDOM = () => {
    const editor = this.editorRef.current;
    if (!editor) return;

    const cursorOffset = this._getCursorTextOffset();

    const existingSpans = editor.querySelectorAll(".placeholder-token");
    existingSpans.forEach((span) => {
      const parent = span.parentNode;
      while (span.firstChild) {
        parent.insertBefore(span.firstChild, span);
      }
      parent.removeChild(span);
    });
    editor.normalize();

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

    if (cursorOffset >= 0) {
      try {
        this._setCursorAtTextOffset(cursorOffset);
      } catch {
      }
    }
  };

  _handleClickOutside = (e) => {
    if (
      this.autocompleteRef.current &&
      !this.autocompleteRef.current.contains(e.target)
    ) {
      this.setState({ showAutocomplete: false });
    }
  };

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

    let textBeforeCursor = "";
    const node = range.startContainer;
    if (node.nodeType === Node.TEXT_NODE) {
      textBeforeCursor = node.textContent.substring(0, range.startOffset);
    } else {
      this.setState({ showAutocomplete: false });
      return;
    }

    const openIdx = textBeforeCursor.lastIndexOf("{");
    const closeIdx = textBeforeCursor.lastIndexOf("}");

    if (openIdx >= 0 && openIdx > closeIdx) {
      const query = textBeforeCursor.substring(openIdx + 1);
      if (query.length > 30 || /\s/.test(query)) {
        this.setState({ showAutocomplete: false });
        return;
      }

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

    const key = item.key || item;
    const newTextBefore = textBefore.substring(0, openIdx) + `{${key}}`;
    node.textContent = newTextBefore + textAfter;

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

    if (html) {
      html = html.replace(/&nbsp;/g, " ");
    }

    if (html) {
      html = html.replace(
        /<span class="placeholder-token">(.*?)<\/span>/gi,
        "$1",
      );
    }

    this._isInternalChange = true;
    this._lastExternalValue = html;

    if (this.props.onChange) {
      this.props.onChange(html, plainText);
    }

    this._scheduleHighlight();
    this._checkAutocomplete();
  };

  handleKeyDown = (e) => {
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

  insertAtCursor = (content) => {
    if (!this.editorRef.current) return;

    this.editorRef.current.focus();

    requestAnimationFrame(() => {
      const selection = window.getSelection();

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
        this.editorRef.current.appendChild(document.createTextNode(content));
      }
      this.handleInput();
    });
  };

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

    this.editorRef.current.innerHTML += html;
    this.handleInput();
    this._placeCursorAtEnd();
  };

  setContent = (content) => {
    if (!this.editorRef.current) return;
    this.editorRef.current.innerHTML = content || "";
    this.handleInput();
  };

  getContent = () => {
    return this.editorRef.current?.innerHTML || "";
  };

  getPlainText = () => {
    return this.editorRef.current?.innerText || "";
  };

  focus = () => {
    this.editorRef.current?.focus();
  };

  handleBold = () => this.execCommand("bold");

  handleItalic = () => this.execCommand("italic");

  handleUnderline = () => this.execCommand("underline");

  handleStrikethrough = () => this.execCommand("strikeThrough");

  handleBulletList = () => this.execCommand("insertUnorderedList");

  handleNumberedList = () => this.execCommand("insertOrderedList");

  handleUnlink = () => this.execCommand("unlink");

  handleAutocompleteMouseDown = (e) => {
    e.preventDefault();
    const index = Number(e.currentTarget.dataset.index);
    const item = this.state.autocompleteItems[index];
    if (item) this._handleAutocompleteSelect(item);
  };

  handleAutocompleteMouseEnter = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    this.setState({ autocompleteIndex: index });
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
            onClick={this.handleBold}
            title="Bold (Ctrl+B)"
          >
            <FaBold size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("italic") ? "active" : ""}`}
            onClick={this.handleItalic}
            title="Italic (Ctrl+I)"
          >
            <FaItalic size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("underline") ? "active" : ""}`}
            onClick={this.handleUnderline}
            title="Underline (Ctrl+U)"
          >
            <FaUnderline size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("strikethrough") ? "active" : ""}`}
            onClick={this.handleStrikethrough}
            title="Strikethrough"
          >
            <FaStrikethrough size={18} />
          </button>
          <div className="toolbar-separator" />
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("unorderedList") ? "active" : ""}`}
            onClick={this.handleBulletList}
            title="Bullet List"
          >
            <FaListUl size={18} />
          </button>
          <button
            type="button"
            className={`toolbar-button ${activeFormats.has("orderedList") ? "active" : ""}`}
            onClick={this.handleNumberedList}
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
            onClick={this.handleUnlink}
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
                data-index={idx}
                onMouseDown={this.handleAutocompleteMouseDown}
                onMouseEnter={this.handleAutocompleteMouseEnter}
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
