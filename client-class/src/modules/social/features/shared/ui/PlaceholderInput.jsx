import React, { Component } from "react";

import {
  HiOutlineAtSymbol,
  HiOutlineBeaker,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineReceiptPercent,
  HiOutlineSparkles,
  HiOutlineTicket,
  HiOutlineUser,
  HiOutlineXMark,
} from "react-icons/hi2";

import { placeholderService } from "../../../services/placeholderService";
import { cn } from "../../../utils/uiUtils";

const ICON_MAP = {
  HiOutlineAtSymbol,
  HiOutlineBeaker,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineReceiptPercent,
  HiOutlineSparkles,
  HiOutlineTicket,
  HiOutlineUser,
};

const MAX_TRIGGER_LENGTH = 30;

class PlaceholderInput extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showSuggestions: false,
      searchText: "",
      selectedIndex: 0,
    };
    this.textareaRef = React.createRef();
    this.suggestionsRef = React.createRef();
  }

  async componentDidMount() {
    await placeholderService.loadPresets();
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (e) => {
    if (
      this.suggestionsRef.current &&
      !this.suggestionsRef.current.contains(e.target) &&
      !this.textareaRef.current.contains(e.target)
    ) {
      this.setState({ showSuggestions: false });
    }
  };

  handleChange = (e) => {
    const { value } = e.target;
    const { onChange } = this.props;

    onChange?.(value);
    this.checkForPlaceholderTrigger(value, e.target.selectionStart);
  };

  handleKeyDown = (e) => {
    const { showSuggestions, selectedIndex } = this.state;

    if (!showSuggestions) return;

    const suggestions = this.getSuggestions();

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        this.setState({
          selectedIndex: Math.min(selectedIndex + 1, suggestions.length - 1),
        });
        break;
      case "ArrowUp":
        e.preventDefault();
        this.setState({
          selectedIndex: Math.max(selectedIndex - 1, 0),
        });
        break;
      case "Enter":
        e.preventDefault();
        if (suggestions[selectedIndex]) {
          this.insertPlaceholder(suggestions[selectedIndex].key);
        }
        break;
      case "Escape":
        this.setState({ showSuggestions: false });
        break;
    }
  };

  checkForPlaceholderTrigger = (value, position) => {
    const beforeCursor = value.substring(0, position);
    const lastOpenBrace = beforeCursor.lastIndexOf("{");

    if (lastOpenBrace !== -1) {
      const afterBrace = beforeCursor.substring(lastOpenBrace + 1);
      const hasClosingBrace = value.substring(position).indexOf("}") !== -1;

      if (
        !hasClosingBrace &&
        afterBrace.length < MAX_TRIGGER_LENGTH &&
        !afterBrace.includes("{")
      ) {
        this.setState({
          showSuggestions: true,
          searchText: afterBrace,
          selectedIndex: 0,
        });
        return;
      }
    }

    this.setState({ showSuggestions: false, searchText: "" });
  };

  getSuggestions = () => {
    const { searchText } = this.state;
    return placeholderService.getSuggestions(searchText);
  };

  insertPlaceholder = (key) => {
    const { value, onChange } = this.props;
    const textarea = this.textareaRef.current;
    const cursorPos = textarea.selectionStart;

    const beforeCursor = value.substring(0, cursorPos);
    const lastOpenBrace = beforeCursor.lastIndexOf("{");

    const newValue =
      value.substring(0, lastOpenBrace) +
      `{${key}}` +
      value.substring(cursorPos);

    onChange?.(newValue);
    this.setState({ showSuggestions: false, searchText: "" });

    setTimeout(() => {
      const newCursorPos = lastOpenBrace + key.length + 2;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }, 0);
  };

  handleInsertPlaceholderFromData = (e) => {
    const key = e.currentTarget.dataset.placeholderKey;
    if (key) this.insertPlaceholder(key);
  };

  handleCloseSuggestions = () => {
    this.setState({ showSuggestions: false });
  };

  renderIcon = (iconName) => {
    const IconComponent = ICON_MAP[iconName];
    if (!IconComponent) return <HiOutlineSparkles className="w-4 h-4" />;
    return <IconComponent className="w-4 h-4" />;
  };

  renderSuggestions = () => {
    const { showSuggestions, selectedIndex } = this.state;
    if (!showSuggestions) return null;

    const suggestions = this.getSuggestions();

    if (suggestions.length === 0) {
      return (
        <div
          ref={this.suggestionsRef}
          className="absolute z-50 mt-1 w-full bg-white border border-black shadow-lg animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="p-3 text-center text-xs text-slate-400">
            NO PLACEHOLDERS FOUND
          </div>
        </div>
      );
    }

    // Group by category
    const grouped = suggestions.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});

    let globalIndex = 0;

    return (
      <div
        ref={this.suggestionsRef}
        className="absolute z-50 mt-1 w-full bg-white border border-black shadow-lg animate-in fade-in slide-in-from-top-2 duration-200"
      >
        <div className="px-3 py-2 bg-black text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineSparkles className="w-4 h-4" />
            <span className="text-xs font-semibold">Insert Variable</span>
          </div>
          <button
            onClick={this.handleCloseSuggestions}
            className="hover:bg-white/20 p-1 transition-colors"
          >
            <HiOutlineXMark className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 sticky top-0">
                <span className="text-xs font-medium text-slate-400">
                  {placeholderService.getCategoryLabels()[category] || category}
                </span>
              </div>
              {items.map((item) => {
                const currentIndex = globalIndex++;
                const isSelected = currentIndex === selectedIndex;

                return (
                  <button
                    key={item.key}
                    data-placeholder-key={item.key}
                    onClick={this.handleInsertPlaceholderFromData}
                    className={cn(
                      "w-full px-3 py-2.5 text-left transition-all group border-b border-slate-50",
                      isSelected
                        ? "bg-black text-white"
                        : "bg-white hover:bg-slate-50",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-8 h-8 flex items-center justify-center border transition-colors",
                          isSelected
                            ? "bg-white text-black border-white"
                            : "bg-slate-50 text-slate-400 border-slate-200 group-hover:bg-slate-100",
                        )}
                      >
                        {this.renderIcon(item.icon)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className={cn(
                            "text-xs font-semibold mb-0.5",
                            isSelected ? "text-white" : "text-black",
                          )}
                        >
                          {`{${item.key}}`}
                        </div>
                        <div
                          className={cn(
                            "text-xs",
                            isSelected ? "text-slate-300" : "text-slate-400",
                          )}
                        >
                          {item.label}
                        </div>
                      </div>
                      <div
                        className={cn(
                          "text-xs font-mono px-2 py-1 border shrink-0",
                          isSelected
                            ? "bg-white/10 text-slate-300 border-white/20"
                            : "bg-slate-50 text-slate-400 border-slate-200",
                        )}
                      >
                        {item.example}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="px-3 py-2 bg-slate-50 border-t border-slate-200">
          <p className="text-xs text-slate-400">
            ↑↓ Navigate • Enter Select • Esc Close
          </p>
        </div>
      </div>
    );
  };

  render() {
    const { value, placeholder, className, rows = 4, disabled } = this.props;

    return (
      <div className="relative">
        <textarea
          ref={this.textareaRef}
          value={value}
          onChange={this.handleChange}
          onKeyDown={this.handleKeyDown}
          disabled={disabled}
          placeholder={placeholder || "Type '{' to insert variables..."}
          className={cn(
            "w-full px-3 py-2 border border-slate-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all resize-none font-mono text-sm",
            disabled && "bg-slate-50 cursor-not-allowed",
            className,
          )}
          rows={rows}
        />

        {this.renderSuggestions()}
      </div>
    );
  }
}

export default PlaceholderInput;
