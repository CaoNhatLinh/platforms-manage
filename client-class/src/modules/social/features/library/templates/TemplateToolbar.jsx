import React, { Component } from "react";

import {
  HiOutlineFunnel,
  HiOutlineMagnifyingGlass,
  HiOutlinePlus,
  HiOutlineStar,
  HiOutlineTag,
} from "react-icons/hi2";

import { cn } from "../../../utils/uiUtils";

class TemplateToolbar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchQuery: "",
      showFilters: false,
    };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.searchQuery !== this.props.searchQuery) {
      this.setState({ searchQuery: this.props.searchQuery });
    }
  }

  handleSearchChange = (e) => {
    const query = e.target.value;
    this.setState({ searchQuery: query });
    if (this.props.onSearch) {
      this.props.onSearch(query);
    }
  };

  handleSearchSubmit = (e) => {
    e.preventDefault();
    if (this.props.onSearch) {
      this.props.onSearch(this.state.searchQuery);
    }
  };

  handleToggleFavorites = () => {
    if (this.props.onToggleFavorites) {
      this.props.onToggleFavorites();
    }
  };

  handleCategoryFilter = (category) => {
    if (this.props.onCategoryFilter) {
      this.props.onCategoryFilter(category);
    }
  };

  handleClearCategoryFilter = () => {
    this.handleCategoryFilter(null);
  };

  handleCategoryFilterFromData = (e) => {
    const category = e.currentTarget.dataset.category;
    this.handleCategoryFilter(category);
  };

  handleClearFilters = () => {
    this.setState({ searchQuery: "" });
    if (this.props.onClearFilters) {
      this.props.onClearFilters();
    }
  };

  handleCreateNew = () => {
    if (this.props.onCreateNew) {
      this.props.onCreateNew();
    }
  };

  handleCategoryManagement = () => {
    if (this.props.onCategoryManagementOpen) {
      this.props.onCategoryManagementOpen();
    }
  };

  handleToggleFilters = () => {
    this.setState((prev) => ({ showFilters: !prev.showFilters }));
  };

  handleSortChange = (e) => {
    const sortKey = e.currentTarget.dataset.sortKey;
    if (this.props.onSortChange) {
      this.props.onSortChange(sortKey);
    }
  };

  render() {
    const {
      categories = [],
      showFavoritesOnly = false,
      categoryFilter = null,
      totalCount = 0,
      filteredCount = 0,
    } = this.props;

    const { searchQuery, showFilters } = this.state;
    const hasActiveFilters = searchQuery || showFavoritesOnly || categoryFilter;

    return (
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <form
              onSubmit={this.handleSearchSubmit}
              className="flex-1 max-w-md relative"
            >
              <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={this.handleSearchChange}
                className="w-full h-9 pl-10 pr-4 bg-slate-50 border border-gray-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-all"
              />
            </form>

            <div className="flex items-center bg-white p-0.5 rounded-lg border border-gray-200">
              <button
                onClick={this.handleToggleFavorites}
                className={cn(
                  "p-1.5 rounded-md transition-all",
                  showFavoritesOnly
                    ? "bg-amber-50 text-amber-600"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-50",
                )}
                title="Favorites"
              >
                <HiOutlineStar
                  className={cn(
                    "w-4 h-4",
                    showFavoritesOnly ? "fill-amber-500" : "",
                  )}
                />
              </button>

              <button
                onClick={this.handleToggleFilters}
                className={cn(
                  "p-1.5 rounded-md transition-all",
                  showFilters
                    ? "bg-slate-900 text-white"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-50",
                )}
                title="Filters"
              >
                <HiOutlineFunnel className="w-4 h-4" />
              </button>
            </div>

            {hasActiveFilters && (
              <button
                onClick={this.handleClearFilters}
                className="text-xs font-medium text-slate-400 hover:text-rose-500 transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              {filteredCount !== totalCount
                ? `${filteredCount} / ${totalCount}`
                : `${totalCount} total`}
            </span>

            <button
              onClick={this.handleCategoryManagement}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-slate-600 hover:border-slate-400 hover:text-slate-800 rounded-lg text-sm font-medium transition-all"
            >
              <HiOutlineTag className="w-4 h-4" />
              Categories
            </button>

            <button
              onClick={this.handleCreateNew}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-medium transition-all shadow-sm"
            >
              <HiOutlinePlus className="w-4 h-4" />
              New Template
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 p-4 bg-slate-50 border border-gray-200 rounded-xl animate-in slide-in-from-top-2 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Category
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={this.handleClearCategoryFilter}
                    className={cn(
                      "px-3 py-1 text-xs font-medium rounded-full border transition-all",
                      categoryFilter === null
                        ? "bg-slate-900 border-slate-900 text-white"
                        : "bg-white border-gray-200 text-slate-500 hover:border-slate-400 hover:text-slate-700",
                    )}
                  >
                    All
                  </button>

                  {categories.map((cat) => (
                    <button
                      key={cat}
                      data-category={cat}
                      onClick={this.handleCategoryFilterFromData}
                      className={cn(
                        "px-3 py-1 text-xs font-medium rounded-full border transition-all",
                        categoryFilter === cat
                          ? "bg-slate-900 border-slate-900 text-white"
                          : "bg-white border-gray-200 text-slate-500 hover:border-slate-400 hover:text-slate-700",
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Sort by
                </h4>
                <div className="flex items-center bg-white p-0.5 rounded-lg border border-gray-200 max-w-fit">
                  {[
                    { label: "Created", key: "createdAt" },
                    { label: "Updated", key: "updatedAt" },
                    { label: "Name", key: "name" },
                    { label: "Usage", key: "usageCount" },
                  ].map((item) => (
                    <button
                      key={item.key}
                      data-sort-key={item.key}
                      onClick={this.handleSortChange}
                      className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-md transition-all"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default TemplateToolbar;
