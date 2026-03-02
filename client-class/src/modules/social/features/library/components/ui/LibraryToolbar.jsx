import React, { Component } from "react";
import {
  AutocompleteSearchInput,
  Dropdown,
  Badge,
} from "@/shared/components/ui";
import {
  HiOutlineFunnel,
  HiOutlineArrowsUpDown,
  HiOutlineSquares2X2,
  HiOutlineViewColumns,
  HiOutlineTag,
  HiOutlineCheckCircle,
  HiCheckCircle,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import { mediaLibraryService } from "@/shared/services/mediaLibraryService";
import { cn } from "@/shared/utils/uiUtils";
import { TAG_DEFAULTS } from "@/shared/constants/library";
import { logError } from "@/shared/utils/logger";

/**
 * LibraryToolbar - Clean minimal toolbar matching reference style
 */
class LibraryToolbar extends Component {
  fetchTagSuggestions = async (query) => {
    try {
      const result = await mediaLibraryService.searchTags(query, 5);
      if (result && result.success && result.data) {
        return result.data.map((tag) => ({
          id: tag.id,
          name: tag.name,
          label: tag.name,
        }));
      }
      return [];
    } catch (error) {
      logError("Error fetching tag suggestions", error);
      return [];
    }
  };

  handleSuggestionSelect = (suggestion) => {
    const { onSearch } = this.props;
    if (onSearch && suggestion.name) {
      onSearch(suggestion.name);
    }
  };

  render() {
    const {
      viewMode,
      typeFilter,
      availableTags = [],
      tagFilter = [],
      accountGroups = [],
      groupFilter,
      onSearch,
      onTypeFilter,
      onSort,
      onViewModeChange,
      onTagClick,
      onGroupFilter,
      isSelectionMode,
      onToggleSelectionMode,
    } = this.props;

    const sortOptions = [
      { label: "Recently Added", value: "createdAt-desc" },
      { label: "Oldest First", value: "createdAt-asc" },
      { label: "Name A-Z", value: "fileName-asc" },
      { label: "Size", value: "fileSize-desc" },
      { label: "Most Used", value: "usageCount-desc" },
      { label: "Least Used", value: "usageCount-asc" },
    ];

    const typeOptions = [
      { label: "All Types", value: null },
      { label: "Images", value: "image" },
      { label: "Videos", value: "video" },
      { label: "GIFs", value: "gif" },
    ];

    return (
      <div className="flex flex-col gap-3 sticky top-0 z-20 bg-white py-4 border-b border-gray-100 px-6">
        <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
          {/* Left: Search & Filters */}
          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
            <div className="w-full sm:w-72">
              <AutocompleteSearchInput
                placeholder="Search by name or tags..."
                className="w-full"
                inputClassName="w-full text-sm rounded-lg border-gray-200 focus:border-slate-400 focus:ring-0 h-9 placeholder:text-slate-400 bg-slate-50 hover:bg-white transition-all"
                fetchSuggestions={this.fetchTagSuggestions}
                onSuggestionSelect={this.handleSuggestionSelect}
                onChange={onSearch}
                debounceMs={300}
                maxSuggestions={5}
              />
            </div>

            <div className="hidden sm:block w-px h-5 bg-gray-200" />

            <Dropdown
              trigger={
                <button className="flex items-center gap-2 px-3.5 py-2 bg-white text-slate-600 border border-gray-200 hover:border-slate-400 hover:text-slate-800 rounded-lg text-sm font-medium transition-all h-9">
                  <HiOutlineFunnel className="w-4 h-4" />
                  <span>
                    {typeOptions.find((t) => t.value === typeFilter)?.label ||
                      "All Types"}
                  </span>
                </button>
              }
              title="Filter by type"
              items={typeOptions.map((option) => ({
                ...option,
                onClick: () => onTypeFilter(option.value),
                active: typeFilter === option.value,
              }))}
              className="w-44"
            />

            <Dropdown
              trigger={
                <button className="flex items-center gap-2 px-3.5 py-2 bg-white text-slate-600 border border-gray-200 hover:border-slate-400 hover:text-slate-800 rounded-lg text-sm font-medium transition-all h-9">
                  <HiOutlineArrowsUpDown className="w-4 h-4" />
                  <span>Sort</span>
                </button>
              }
              title="Sort by"
              items={sortOptions.map((option) => ({
                ...option,
                onClick: () => {
                  const [field, direction] = option.value.split("-");
                  onSort(field, direction);
                },
                active: false, // You might want to pass current sort state to highlight active, but strictly optional based on current code
              }))}
              className="w-48"
            />
          </div>

          {/* Right: View Toggle & Selection */}
          <div className="flex items-center gap-3 w-full xl:w-auto justify-between xl:justify-end">
            <div className="flex items-center bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
              <button
                onClick={() => onViewModeChange("grid")}
                className={cn(
                  "p-1.5 rounded-md transition-all",
                  viewMode === "grid"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-50",
                )}
                title="Grid View"
              >
                <HiOutlineSquares2X2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onViewModeChange("list")}
                className={cn(
                  "p-1.5 rounded-md transition-all",
                  viewMode === "list"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-50",
                )}
                title="List View"
              >
                <HiOutlineViewColumns className="w-4 h-4 transform rotate-90" />
              </button>
            </div>

            <div className="hidden sm:block h-5 w-px bg-gray-200" />

            <button
              onClick={onToggleSelectionMode}
              className={cn(
                "flex items-center gap-2 h-9 px-4 rounded-lg border text-sm font-medium transition-all",
                isSelectionMode
                  ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                  : "bg-white border-gray-200 text-slate-600 hover:border-slate-400 hover:text-slate-800",
              )}
            >
              {isSelectionMode ? (
                <>
                  <HiCheckCircle className="w-4 h-4" />
                  <span>Done</span>
                </>
              ) : (
                <>
                  <HiOutlineCheckCircle className="w-4 h-4" />
                  <span>Select</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Tag Filters Row */}
        {availableTags.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center overflow-x-auto scrollbar-hide">
            <div className="flex items-center gap-1.5 mr-1">
              <HiOutlineTag className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-medium text-slate-400">Tags:</span>
            </div>
            {availableTags.slice(0, 12).map((tag) => {
              const isActive = tagFilter.includes(tag.id);
              const tagColor = tag.color || TAG_DEFAULTS.DEFAULT_COLOR;
              return (
                <button
                  key={tag.id}
                  onClick={() => onTagClick(tag.id)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-full transition-all border flex items-center gap-1.5",
                    isActive
                      ? "text-white border-transparent shadow-sm"
                      : "bg-white text-slate-600 border-gray-200 hover:border-slate-400 hover:text-slate-700",
                  )}
                  style={
                    isActive
                      ? { backgroundColor: tagColor, borderColor: tagColor }
                      : {}
                  }
                >
                  {!isActive && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: tagColor }}
                    />
                  )}
                  {tag.name}
                </button>
              );
            })}
            {availableTags.length > 12 && (
              <span className="text-xs text-slate-400">
                +{availableTags.length - 12} more
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default LibraryToolbar;
