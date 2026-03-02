import React, { Component } from "react";
import {
  HiOutlineSparkles,
  HiOutlineXMark,
  HiOutlineMagnifyingGlass,
  HiOutlineUser,
  HiOutlineAtSymbol,
  HiOutlineEnvelope,
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
  HiOutlineTicket,
  HiOutlineReceiptPercent,
  HiOutlineBeaker,
} from "react-icons/hi2";
import { placeholderService } from "@/shared/services/placeholderService";
import { cn } from "@/shared/utils/uiUtils";

const ICON_MAP = {
  HiOutlineUser,
  HiOutlineAtSymbol,
  HiOutlineEnvelope,
  HiOutlineSparkles,
  HiOutlineGlobeAlt,
  HiOutlinePhone,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
  HiOutlineTicket,
  HiOutlineReceiptPercent,
  HiOutlineBeaker,
};

class PlaceholderPicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchText: "",
      selectedCategory: "all",
      isLoading: true,
      categoryLabels: {},
    };
  }

  async componentDidMount() {
    // Load presets từ backend
    await placeholderService.loadPresets();
    this.setState(
      {
        isLoading: false,
        categoryLabels: placeholderService.getCategoryLabels(),
      },
      this.updateFilteredData,
    );
  }

  handleSelect = (key) => {
    const { onSelect, onClose } = this.props;
    onSelect?.(key);
    onClose?.();
  };

  renderIcon = (iconName) => {
    const IconComponent = ICON_MAP[iconName];
    if (!IconComponent) return <HiOutlineSparkles className="w-4 h-4" />;
    return <IconComponent className="w-4 h-4" />;
  };

  updateFilteredData = () => {
    const { searchText, selectedCategory } = this.state;

    // Get original suggestions
    let filtered = placeholderService.getSuggestions(searchText);

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter((item) => item.category === selectedCategory);
    }

    // Performance (Rule 7): Group data once and cache it
    const grouped = filtered.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});

    this.setState({
      filteredPlaceholders: filtered,
      groupedData: grouped,
      categories: Object.keys(grouped),
    });
  };

  handleSearchChange = (e) => {
    this.setState({ searchText: e.target.value }, this.updateFilteredData);
  };

  handleCategoryChange = (category) => {
    this.setState({ selectedCategory: category }, this.updateFilteredData);
  };

  render() {
    const { isOpen, onClose } = this.props;
    const {
      searchText,
      selectedCategory,
      isLoading,
      categoryLabels,
      filteredPlaceholders = [],
      groupedData = {},
      categories = [],
    } = this.state;

    if (!isOpen) return null;

    // Hiển thị loading khi đang fetch presets từ backend
    if (isLoading) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white border border-black shadow-2xl p-8 flex flex-col items-center gap-3">
            <div className="w-6 h-6 border-2 border-slate-300 border-t-black rounded-full animate-spin" />
            <span className="text-xs font-medium text-slate-500">
              Loading variables...
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white border border-black shadow-2xl w-full max-w-2xl max-h-[600px] flex flex-col animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-4 py-3 bg-black text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <HiOutlineSparkles className="w-5 h-5" />
              <h3 className="text-sm font-semibold">Insert Variable</h3>
            </div>
            <button
              onClick={onClose}
              className="hover:bg-white/20 p-1.5 transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="px-4 py-3 border-b border-slate-200 shrink-0">
            <div className="relative">
              <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search variables..."
                value={searchText}
                onChange={this.handleSearchChange}
                className="w-full pl-10 pr-3 py-2 border border-slate-200 focus:border-black focus:ring-1 focus:ring-black outline-none text-sm"
                autoFocus
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => this.handleCategoryChange("all")}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium transition-all border",
                  selectedCategory === "all"
                    ? "bg-black text-white border-black"
                    : "bg-white text-slate-400 hover:text-black border-slate-200 hover:border-black",
                )}
              >
                ALL
              </button>
              {Object.keys(categoryLabels).map((category) => (
                <button
                  key={category}
                  onClick={() => this.handleCategoryChange(category)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium transition-all border",
                    selectedCategory === category
                      ? "bg-black text-white border-black"
                      : "bg-white text-slate-400 hover:text-black border-slate-200 hover:border-black",
                  )}
                >
                  {categoryLabels[category]}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filteredPlaceholders.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-slate-400">No variables found</p>
              </div>
            ) : (
              categories.map((category) => (
                <div key={category}>
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 sticky top-0">
                    <span className="text-xs font-medium text-slate-400">
                      {categoryLabels[category] || category}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {groupedData[category].map((item) => (
                      <button
                        key={item.key}
                        onClick={() => this.handleSelect(item.key)}
                        className="w-full px-4 py-3 text-left transition-all hover:bg-slate-50 group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 flex items-center justify-center bg-slate-50 border border-slate-200 text-slate-400 group-hover:bg-slate-100 group-hover:border-black group-hover:text-black transition-all">
                            {this.renderIcon(item.icon)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold mb-1 text-black">
                              {`{${item.key}}`}
                            </div>
                            <div className="text-xs text-slate-400">
                              {item.label}
                            </div>
                          </div>
                          <div className="text-xs font-mono text-slate-400 bg-slate-50 px-2.5 py-1.5 border border-slate-200 shrink-0">
                            {item.example}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 shrink-0">
            <p className="text-xs text-slate-400 text-center">
              Click a variable to insert • ESC to close
            </p>
          </div>
        </div>
      </div>
    );
  }
}

export default PlaceholderPicker;
