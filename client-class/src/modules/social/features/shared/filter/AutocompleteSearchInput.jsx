import React, { Component } from "react";

import { HiMagnifyingGlass, HiXMark } from "react-icons/hi2";

import { logError } from "../../../utils/logger";
import { cn } from "../../../utils/uiUtils";

class AutocompleteSearchInput extends Component {
  constructor(props) {
    super(props);
    this.state = {
      suggestions: [],
      isLoading: false,
      showDropdown: false,
      selectedIndex: -1,
    };
    this.inputRef = React.createRef();
    this.dropdownRef = React.createRef();
    this.debounceTimer = null;

    this.sizeClasses = {
      sm: "py-1 pl-8 pr-8 text-xs",
      md: "py-1.5 pl-9 pr-9 text-sm",
      lg: "py-2 pl-10 pr-10 text-base",
    };

    this.iconSizes = {
      sm: 14,
      md: 16,
      lg: 18,
    };

    this.iconPositions = {
      sm: "left-2.5",
      md: "left-3",
      lg: "left-3.5",
    };
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
  }

  handleClickOutside = (event) => {
    if (
      this.inputRef.current &&
      !this.inputRef.current.contains(event.target) &&
      this.dropdownRef.current &&
      !this.dropdownRef.current.contains(event.target)
    ) {
      this.setState({
        showDropdown: false,
        selectedIndex: -1,
      });
    }
  };

  debouncedSearch = (query) => {
    const { fetchSuggestions, debounceMs = 300 } = this.props;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    if (!query.trim()) {
      this.setState({
        suggestions: [],
        showDropdown: false,
      });
      return;
    }

    this.debounceTimer = setTimeout(async () => {
      this.setState({ isLoading: true });
      try {
        const results = await fetchSuggestions(query);
        this.setState({
          suggestions: results || [],
          showDropdown: true,
          selectedIndex: -1,
        });
      } catch (error) {
        logError("Error fetching suggestions", error);
        this.setState({ suggestions: [] });
      } finally {
        this.setState({ isLoading: false });
      }
    }, debounceMs);
  };

  handleInputChange = (newValue) => {
    const { onChange } = this.props;
    onChange && onChange(newValue);
    this.debouncedSearch(newValue);
  };

  handleKeyDown = (e) => {
    const { onSubmit } = this.props;
    const { showDropdown, suggestions, selectedIndex } = this.state;

    if (!showDropdown || suggestions.length === 0) {
      if (e.key === "Enter" && onSubmit) {
        onSubmit();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        this.setState((prev) => ({
          selectedIndex:
            prev.selectedIndex < suggestions.length - 1
              ? prev.selectedIndex + 1
              : prev.selectedIndex,
        }));
        break;
      case "ArrowUp":
        e.preventDefault();
        this.setState((prev) => ({
          selectedIndex: prev.selectedIndex > 0 ? prev.selectedIndex - 1 : -1,
        }));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          this.handleSuggestionClick(suggestions[selectedIndex]);
        } else if (onSubmit) {
          onSubmit();
        }
        break;
      case "Escape":
        this.setState({
          showDropdown: false,
          selectedIndex: -1,
        });
        this.inputRef.current?.blur();
        break;
    }
  };

  handleSuggestionClick = (suggestion) => {
    const { onSuggestionSelect } = this.props;
    onSuggestionSelect && onSuggestionSelect(suggestion);
    this.setState({
      showDropdown: false,
      selectedIndex: -1,
    });
    this.inputRef.current?.focus();
  };

  handleClear = () => {
    const { onChange } = this.props;
    onChange && onChange("");
    this.setState({
      suggestions: [],
      showDropdown: false,
      selectedIndex: -1,
    });
  };

  handleFocus = () => {
    const { value = "" } = this.props;
    const { suggestions } = this.state;
    if (suggestions.length > 0 && value.trim()) {
      this.setState({ showDropdown: true });
    }
  };

  handleInputChangeEvent = (e) => {
    this.handleInputChange(e.target.value);
  };

  handleSuggestionClickFromData = (e) => {
    const index = parseInt(e.currentTarget.dataset.index, 10);
    const { suggestions } = this.state;
    if (suggestions[index]) {
      this.handleSuggestionClick(suggestions[index]);
    }
  };

  render() {
    const {
      value = "",
      placeholder = "Search...",
      className = "",
      inputClassName = "",
      size = "md",
      showClearButton = true,
      maxSuggestions = 5,
      loadingText = "Searching...",
      noResultsText = "No results found",
    } = this.props;

    const { suggestions, isLoading, showDropdown, selectedIndex } = this.state;

    return (
      <div className={cn("relative", className)}>
        <HiMagnifyingGlass
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-slate-400",
            this.iconPositions[size],
          )}
          size={this.iconSizes[size]}
        />
        <input
          ref={this.inputRef}
          type="text"
          value={value}
          onChange={this.handleInputChangeEvent}
          onKeyDown={this.handleKeyDown}
          onFocus={this.handleFocus}
          placeholder={placeholder}
          className={cn(
            "w-full border border-slate-200 rounded-md focus:outline-none transition-all",
            this.sizeClasses[size],
            inputClassName,
          )}
        />
        {showClearButton && value && (
          <button
            onClick={this.handleClear}
            className={cn(
              "absolute top-1/2 -translate-y-1/2 right-2.5 text-slate-400 hover:text-slate-600",
            )}
          >
            <HiXMark size={this.iconSizes[size]} />
          </button>
        )}

        {showDropdown && (
          <div
            ref={this.dropdownRef}
            className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto"
          >
            {isLoading ? (
              <div className="px-3 py-2 text-sm text-slate-500">
                {loadingText}
              </div>
            ) : suggestions.length > 0 ? (
              suggestions.slice(0, maxSuggestions).map((suggestion, index) => (
                <button
                  key={index}
                  data-index={index}
                  onClick={this.handleSuggestionClickFromData}
                  className={cn(
                    "w-full text-left px-3 py-2 text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none",
                    selectedIndex === index && "bg-blue-50 text-blue-700",
                  )}
                >
                  {typeof suggestion === "string"
                    ? suggestion
                    : suggestion.label || suggestion.name || suggestion}
                </button>
              ))
            ) : value.trim() && !isLoading ? (
              <div className="px-3 py-2 text-sm text-slate-500">
                {noResultsText}
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  }
}

export default AutocompleteSearchInput;
