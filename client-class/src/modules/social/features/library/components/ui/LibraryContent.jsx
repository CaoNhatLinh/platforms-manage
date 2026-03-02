import React, { Component } from "react";
import { Button, Skeleton } from "@/shared/components/ui";
import { HiPhoto, HiXMark } from "react-icons/hi2";

// Sub-components
import MediaGrid from "../features/MediaGrid";
import CaptionTemplatesTab from "../features/CaptionTemplatesTab";
import PaginationFooter from "../features/PaginationFooter";

/**
 * LibraryContent - Main Assets Display Engine
 */
class LibraryContent extends Component {
  render() {
    const {
      activeTab,
      assets,
      availableTags,
      isLoading,
      viewMode,
      selectedAsset,
      selectedAssets,
      page,
      total,
      totalPages,
      selectedCaptionCategory,
      onCaptionCategorySelect,
      onAssetSelect,
      onMultiSelect,
      onDeleteAsset,
      onRestoreAsset,
      onPageChange,
      onBatchArchive,
      onBatchDelete,
      onUploadClick,
      onMoveModalOpen,
    } = this.props;

    if (activeTab === "captions") {
      return (
        <div className="flex-1 overflow-y-auto min-h-0 bg-white animate-in fade-in duration-700">
          <CaptionTemplatesTab
            categoryFilter={selectedCaptionCategory}
            onCategoryFilterChange={onCaptionCategorySelect}
          />
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col min-h-0 relative bg-white">
        <div className="flex-1 overflow-y-auto min-h-0 p-10 custom-scrollbar flex flex-col">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8 pt-4">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="flex flex-col gap-4 animate-pulse">
                  <div className="aspect-square w-full bg-slate-50 border border-slate-100" />
                  <div className="space-y-3">
                    <div className="h-3 w-3/4 bg-slate-50" />
                    <div className="h-2 w-1/2 bg-slate-50" />
                  </div>
                </div>
              ))}
            </div>
          ) : assets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-20 text-center animate-in fade-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center mb-6">
                <HiPhoto className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                No assets found
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mb-8 leading-relaxed">
                Upload images, videos, or GIFs to get started with your media
                library.
              </p>
              <button
                onClick={onUploadClick}
                className="px-6 h-10 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-black transition-all active:scale-95 shadow-sm"
              >
                Upload Files
              </button>
            </div>
          ) : (
            <MediaGrid
              assets={assets}
              availableTags={availableTags}
              viewMode={viewMode}
              selectedAsset={selectedAsset}
              selectedAssets={selectedAssets}
              onSelect={onAssetSelect}
              onMultiSelect={onMultiSelect}
              onDelete={onDeleteAsset}
              onRestore={onRestoreAsset}
            />
          )}
        </div>

        {/* Pagination Status Bar */}
        {total > 0 && (
          <div className="border-t border-slate-100 bg-white/80 backdrop-blur-md px-6 py-3 flex items-center justify-between sticky bottom-0 z-10 shrink-0">
            <div className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-medium text-slate-700">
                {assets.length > 0 ? (page - 1) * 20 + 1 : 0}–
                {Math.min(page * 20, total)}
              </span>{" "}
              of <span className="font-medium text-slate-700">{total}</span>{" "}
              items
            </div>
            <PaginationFooter
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={onPageChange}
            />
          </div>
        )}

        {/* Selection Action Bar */}
        {selectedAssets.length > 0 && (
          <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-40 flex items-center bg-slate-900 text-white rounded-xl shadow-2xl animate-in fade-in slide-in-from-bottom-6 duration-300 p-1.5 ring-1 ring-white/10">
            <div className="px-4 py-2 flex items-center gap-2">
              <span className="text-sm font-semibold">
                {selectedAssets.length}
              </span>
              <span className="text-xs text-slate-400">selected</span>
            </div>

            <div className="w-px h-6 bg-slate-700" />

            <div className="flex items-center gap-0.5 px-1">
              <button
                className="px-4 h-9 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                onClick={onMoveModalOpen}
              >
                Move
              </button>
              <button
                className="px-4 h-9 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                onClick={onBatchArchive}
              >
                Archive
              </button>
              <div className="w-px h-6 bg-slate-700 mx-0.5" />
              <button
                className="px-4 h-9 text-sm font-medium text-rose-400 hover:text-white hover:bg-rose-600 rounded-lg transition-all"
                onClick={onBatchDelete}
              >
                Delete
              </button>
            </div>

            <div className="w-px h-6 bg-slate-700" />

            <button
              onClick={() => onMultiSelect?.([])}
              className="w-9 h-9 flex items-center justify-center hover:bg-white/10 rounded-lg transition-colors ml-0.5"
            >
              <HiXMark className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        )}
      </div>
    );
  }
}

export default LibraryContent;
