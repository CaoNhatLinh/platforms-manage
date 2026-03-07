import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { HiOutlineCheck, HiOutlinePlus, HiOutlineXMark } from "react-icons/hi2";

import { mediaLibraryService } from "../../../services/mediaLibraryService";
import { logError } from "../../../utils/logger";
import { TAG_COLORS } from '../../../constants/colors';

const DEBOUNCE_DELAY_MS = 300;

class TagInput extends Component {
  constructor(props) {
    super(props);
    this.state = {
      inputValue: "",
      suggestions: [],
      showSuggestions: false,
      showColorPicker: false,
      selectedColor: TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)],
      isLoading: false,
      isCreating: false,
    };
    this.wrapperRef = React.createRef();
    this.debounceTimeout = null;
    this.isCreatingRef = false;
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }
    this.isCreatingRef = false;
  }

  handleClickOutside = (event) => {
    if (
      this.wrapperRef.current &&
      !this.wrapperRef.current.contains(event.target)
    ) {
      this.setState({
        showSuggestions: false,
        showColorPicker: false,
      });
    }
  };

  fetchSuggestions = async () => {
    const { inputValue } = this.state;
    const { tags = [] } = this.props;

    if (!inputValue.trim()) {
      this.setState({ suggestions: [] });
      return;
    }

    this.setState({ isLoading: true });

    const localMatches = tags.filter((tag) =>
      tag.name.toLowerCase().includes(inputValue.trim().toLowerCase()),
    );

    if (localMatches.length > 0) {
      this.setState({ suggestions: localMatches, isLoading: false });
      return;
    }

    try {
      const response = await mediaLibraryService.searchTags(inputValue.trim());
      if (response && response.success) {
        this.setState({ suggestions: response.data || [] });
      } else {
        this.setState({ suggestions: [] });
      }
    } catch (error) {
      logError("Failed to search tags", error);
    } finally {
      this.setState({ isLoading: false });
    }
  };

  handleInputChange = (e) => {
    const newValue = e.target.value;
    this.setState({
      inputValue: newValue,
      showSuggestions: true,
      showColorPicker: false,
    });

    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    this.debounceTimeout = setTimeout(this.fetchSuggestions, DEBOUNCE_DELAY_MS);
  };

  handleKeyDown = (e) => {
    const { inputValue, suggestions, showColorPicker } = this.state;
    const { selectedTags, onRemoveTag } = this.props;

    if (e.key === "Enter") {
      e.preventDefault();
      if (inputValue.trim() && !showColorPicker) {
        const exactMatch = suggestions.find(
          (s) => s.name.toLowerCase() === inputValue.trim().toLowerCase(),
        );
        if (exactMatch) {
          this.handleAddExistingTag(exactMatch);
        } else {
          this.setState({
            showSuggestions: false,
            showColorPicker: true,
          });
        }
      }
    } else if (
      e.key === "Backspace" &&
      !inputValue &&
      selectedTags.length > 0
    ) {
      onRemoveTag?.(selectedTags[selectedTags.length - 1]);
    }
  };

  handleAddExistingTag = (tag) => {
    const { onAddTag } = this.props;
    onAddTag?.(tag);
    this.setState({
      inputValue: "",
      showSuggestions: false,
      suggestions: [],
    });
  };

  handleCreateNewTag = async () => {
    const { inputValue, selectedColor } = this.state;
    const { onAddTag } = this.props;

    if (!inputValue.trim() || this.isCreatingRef) {
      return;
    }

    this.isCreatingRef = true;
    this.setState({ isCreating: true, isLoading: true });
    try {
      const newTag = await mediaLibraryService.createTag(
        inputValue.trim(),
        selectedColor,
      );
      if (newTag) {
        onAddTag?.(newTag.data);
        this.setState({
          inputValue: "",
          showColorPicker: false,
        });
      }
    } catch (error) {
      logError("Failed to create tag", error);
      toast.error(error?.message || "Failed to create tag");
    } finally {
      this.isCreatingRef = false;
      this.setState({ isCreating: false, isLoading: false });
    }
  };

  handleColorSelect = (color) => {
    this.setState({ selectedColor: color });
  };

  handleColorSelectFromData = (e) => {
    const color = e.currentTarget.dataset.color;
    if (color) this.handleColorSelect(color);
  };

  handleInputFocus = () => {
    this.setState({ showSuggestions: true });
  };

  handleShowColorPicker = () => {
    this.setState({
      showSuggestions: false,
      showColorPicker: true,
    });
  };

  handleHideColorPicker = () => {
    this.setState({ showColorPicker: false });
  };

  handleCreateTagClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    this.handleCreateNewTag();
  };

  handleAddExistingTagFromData = (e) => {
    const tagId = e.currentTarget.dataset.tagId;
    const { suggestions } = this.state;
    const tag = suggestions.find((t) => String(t.id) === tagId);
    if (tag) this.handleAddExistingTag(tag);
  };

  handleRemoveTagFromData = (e) => {
    const index = Number(e.currentTarget.dataset.tagIndex);
    const { selectedTags, onRemoveTag } = this.props;
    const tag = selectedTags[index];
    if (tag != null) onRemoveTag?.(tag);
  };

  render() {
    const { selectedTags, placeholder = "Add tag..." } = this.props;
    const {
      inputValue,
      suggestions,
      showSuggestions,
      showColorPicker,
      selectedColor,
      isLoading,
    } = this.state;

    return (
      <div className="w-full relative" ref={this.wrapperRef}>
        <div className="flex flex-wrap gap-2 p-2 border border-[var(--color-border)] rounded-[var(--radius-md)] bg-[var(--color-surface)] min-h-[42px] transition-colors focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]">
          {selectedTags.map((tag, index) => {
            const tagName = typeof tag === "string" ? tag : tag.name;
            const tagColor = typeof tag === "object" ? tag.color : null;

            return (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 rounded-[var(--radius-sm)] text-xs font-medium text-white shadow-sm"
                style={{ backgroundColor: tagColor || "#64748B" }}
              >
                {tagName}
                <button
                  data-tag-index={index}
                  onClick={this.handleRemoveTagFromData}
                  className="ml-1 hover:text-white/80"
                >
                  <HiOutlineXMark className="w-3 h-3" />
                </button>
              </span>
            );
          })}

          <input
            type="text"
            value={inputValue}
            onChange={this.handleInputChange}
            onKeyDown={this.handleKeyDown}
            onFocus={this.handleInputFocus}
            placeholder={selectedTags.length === 0 ? placeholder : ""}
            className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-[var(--color-text-main)] placeholder-[var(--color-text-muted)]"
          />
        </div>

        {showSuggestions && inputValue && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-md z-50 max-h-60 overflow-y-auto">
            {isLoading ? (
              <div className="p-2 text-xs text-[var(--color-text-muted)]">
                Loading...
              </div>
            ) : (
              <>
                {suggestions.map((tag) => (
                  <button
                    key={tag.id}
                    data-tag-id={tag.id}
                    onClick={this.handleAddExistingTagFromData}
                    className="w-full text-left px-3 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-secondary)] flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shadow-sm ring-1 ring-black/10"
                        style={{ backgroundColor: tag.color || "#ccc" }}
                      ></span>
                      {tag.name}
                    </span>
                    {selectedTags.some((t) =>
                      typeof t === "string" ? t === tag.name : t.id === tag.id,
                    ) && (
                      <HiOutlineCheck className="w-4 h-4 text-[var(--color-primary)]" />
                    )}
                  </button>
                ))}

                {!suggestions.some(
                  (s) =>
                    s.name.toLowerCase() === inputValue.trim().toLowerCase(),
                ) && (
                  <button
                    onClick={this.handleShowColorPicker}
                    className="w-full text-left px-3 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-secondary)] border-t border-[var(--color-border)] flex items-center gap-2 font-medium"
                  >
                    <HiOutlinePlus className="w-4 h-4" />
                    Create "{inputValue}"
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {showColorPicker && (
          <div
            className={`absolute ${this.props.placement === "top" ? "bottom-full mb-1" : "top-full mt-1"} left-0 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-md z-50 p-3 w-64`}
          >
            <div className="text-xs font-semibold text-[var(--color-text-secondary)] mb-2">
              Pick a color for "{inputValue}"
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {TAG_COLORS.map((color) => (
                <button
                  key={color}
                  data-color={color}
                  onClick={this.handleColorSelectFromData}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 shadow-sm ${selectedColor === color ? "border-[var(--color-text-main)] ring-1 ring-[var(--color-text-main)]" : "border-transparent"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={this.handleHideColorPicker}
                className="px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)]"
              >
                Cancel
              </button>
              <button
                onClick={this.handleCreateTagClick}
                disabled={isLoading}
                className="px-3 py-1.5 text-xs font-medium bg-[var(--color-primary)] text-[var(--color-primary-foreground)] rounded-[var(--radius-sm)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
              >
                {isLoading ? "Creating..." : "Create Tag"}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default TagInput;
