import React, { Component } from "react";
import {
  HiOutlinePlus,
  HiOutlineCloudArrowUp,
  HiMagnifyingGlass as HiSearch,
} from "react-icons/hi2";

// Sub-components
import FolderTree from "../features/FolderTree";
import CaptionSidebar from "../features/CaptionSidebar";
import { cn } from "@/shared/utils/uiUtils";

/**
 * LibrarySidebar - Clean minimal sidebar matching reference style
 */
class LibrarySidebar extends Component {
  render() {
    const {
      activeTab,
      folders,
      selectedFolder,
      captionCategories,
      selectedCaptionCategory,
      onSearch,
      onFolderSelect,
      onCreateFolder,
      onCaptionCategorySelect,
      onUploadClick,
      onFolderReload,
      onCreateSubfolder,
      onManageCategories,
      onEditCategory,
      onDeleteCategory,
    } = this.props;

    return (
      <div className="w-[280px] lg:w-[300px] flex-shrink-0 flex flex-col bg-white border-r border-gray-200 h-full overflow-hidden">
        {/* Search */}
        <div className="p-4 border-b border-gray-100">
          <div className="relative">
            <HiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={
                activeTab === "media"
                  ? "Search folders..."
                  : "Search categories..."
              }
              className="w-full h-9 pl-10 pr-4 bg-slate-50 border border-gray-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-all"
              onChange={(e) => onSearch?.(e.target.value)}
            />
          </div>
        </div>

        {/* Section Header */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {activeTab === "media" ? "Folders" : "Categories"}
            </span>
            {activeTab === "media" && (
              <button
                onClick={onCreateFolder}
                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                title="Create folder"
              >
                <HiOutlinePlus className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin scrollbar-thumb-slate-200">
            {activeTab === "media" ? (
              <FolderTree
                folders={folders}
                selectedFolder={selectedFolder}
                onSelect={onFolderSelect}
                onRename={onFolderReload}
                onDelete={onFolderReload}
                onMove={onFolderReload}
                onCreateSubfolder={onCreateSubfolder}
                onCreateFolder={onCreateFolder}
              />
            ) : (
              <CaptionSidebar
                categories={captionCategories}
                selectedCategory={selectedCaptionCategory}
                onSelectCategory={onCaptionCategorySelect}
                onManageCategories={onManageCategories}
                onEditCategory={onEditCategory}
                onDeleteCategory={onDeleteCategory}
              />
            )}
          </div>
        </div>

        {/* Upload Button */}
        {activeTab === "media" && (
          <div className="p-4 border-t border-gray-100">
            <button
              onClick={onUploadClick}
              className="w-full h-10 bg-slate-900 text-white flex items-center justify-center gap-2.5 rounded-lg hover:bg-slate-800 transition-all active:scale-[0.98] shadow-sm text-sm font-medium"
            >
              <HiOutlineCloudArrowUp className="w-5 h-5" />
              <span>Upload Media</span>
            </button>
          </div>
        )}
      </div>
    );
  }
}

export default LibrarySidebar;
