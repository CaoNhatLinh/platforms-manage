import React from "react";
import { HiXMark, HiListBullet, HiCalendar, HiCog6Tooth, HiChartBar } from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";
import { SearchInput } from "../../../../shared/filter";
import PostsFilter from "../../filters/PostsFilter";
import { Button } from "../../../../shared/ui";

const PostManagementToolbar = ({
  activeTab,
  viewMode,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  accounts,
  filterAccountIds,
  filterPlatform,
  onFilterApply,
  onClearFilters,
  onSetViewMode,
  selectedPostIds,
  onClearSelection,
  renderBulkActionButtons,
  isSettingsDropdownOpen,
  onToggleSettingsDropdown,
  shouldIncludeStats,
  onToggleIncludeStats,
  settingsRef
}) => {
  const hasSelection = selectedPostIds.size > 0;
  const hasActiveFilters = filterAccountIds.length > 0 || filterPlatform || searchQuery;

  return (
    <div className="flex flex-col gap-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex bg-white p-0.5 rounded-md border border-gray-200 shadow-sm items-center h-9">
          <button
            data-view-mode="list"
            onClick={onSetViewMode}
            className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "list" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
          >
            <HiListBullet size={18} />
          </button>
          <div className="w-px h-4 bg-gray-200 mx-0.5"></div>
          {activeTab === "queued" ? (
            <button
              data-view-mode="calendar"
              onClick={onSetViewMode}
              className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "calendar" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
            >
              <HiCalendar size={18} />
            </button>
          ) : (
            <button
              data-view-mode="grid"
              onClick={onSetViewMode}
              className={`h-8 w-8 flex items-center justify-center rounded-sm transition-all ${viewMode === "grid" ? "bg-slate-100 text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600 hover:bg-gray-50"}`}
            >
              <MdAutoAwesomeMotion size={18} />
            </button>
          )}
        </div>

        {activeTab === "delivered" && (
          <div className="relative" ref={settingsRef}>
            <button
              onClick={onToggleSettingsDropdown}
              className={`h-9 w-9 flex items-center justify-center rounded-md border transition-colors shadow-sm ${isSettingsDropdownOpen ? "bg-slate-900 text-white" : "bg-white text-slate-500 border-gray-200 hover:text-slate-900"}`}
              title="Settings"
            >
              <HiCog6Tooth className="w-5 h-5" />
            </button>

            {isSettingsDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 p-0 z-50 animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                <div className="bg-slate-50 border-b border-gray-100 px-4 py-3 text-left">
                  <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                    Display Settings
                  </h4>
                </div>

                <div className="p-4">
                  <label className="flex items-center justify-between cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-lg group-hover:border-slate-300 transition-colors">
                        <HiChartBar className="w-4 h-4 text-slate-400 group-hover:text-black transition-colors" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-sm font-semibold text-slate-900">
                          Analytics Data
                        </span>
                        <span className="text-xs text-slate-500 text-left">
                          Include impression stats
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={shouldIncludeStats}
                        onChange={onToggleIncludeStats}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
                    </div>
                  </label>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <SearchInput
            value={searchQuery}
            onChange={onSearchChange}
            onSubmit={onSearchSubmit}
            placeholder="Search posts..."
            className="w-full sm:w-64"
            inputClassName="rounded-full border-gray-200 focus:ring-slate-900 focus:border-slate-900"
          />

          <PostsFilter
            accounts={accounts}
            selectedAccountIds={filterAccountIds}
            selectedPlatform={filterPlatform}
            onApply={onFilterApply}
            triggerClassName="rounded-full border-gray-200"
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="text-slate-400 hover:text-rose-500 font-bold px-3"
            >
              <HiXMark className="w-4 h-4 mr-1" />
              Clear Filters
            </Button>
          )}
        </div>

        {hasSelection && (
          <div className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-full shadow-lg animate-in slide-in-from-right-4 duration-300">
            <span className="text-xs font-semibold">
              {selectedPostIds.size} selected
            </span>
            <div className="h-4 w-px bg-slate-700" />
            <div className="flex items-center gap-1">
              {renderBulkActionButtons()}
            </div>
            <button
              onClick={onClearSelection}
              className="p-1 hover:bg-slate-800 rounded-full transition-colors"
            >
              <HiXMark className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PostManagementToolbar;
