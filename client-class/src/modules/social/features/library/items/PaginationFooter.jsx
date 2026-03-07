import React, { Component } from "react";

import { HiOutlineChevronLeft, HiOutlineChevronRight } from "react-icons/hi2";

import { cn } from "../../../utils/uiUtils";

class PaginationFooter extends Component {
  handlePrevPage = () => {
    const { page, onPageChange } = this.props;
    if (page > 1) {
      onPageChange?.(page - 1);
    }
  };

  handleNextPage = () => {
    const { page, totalPages, onPageChange } = this.props;
    if (page < totalPages) {
      onPageChange?.(page + 1);
    }
  };

  render() {
    const { page = 1, totalPages = 1, total = 0, onPageChange } = this.props;

    if (total === 0) return null;

    const canGoPrev = page > 1;
    const canGoNext = page < totalPages;

    return (
      <div className="flex items-center justify-end gap-4 py-2 mt-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-400">
            {page} <span className="mx-1 pb-1 text-slate-200">/</span>{" "}
            {totalPages}
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={this.handlePrevPage}
              disabled={!canGoPrev}
              className={cn(
                "flex items-center justify-center w-8 h-8 transition-all rounded-lg border",
                canGoPrev
                  ? "text-slate-700 border-slate-200 hover:bg-slate-50 active:scale-95"
                  : "text-slate-300 border-slate-100 cursor-not-allowed",
              )}
            >
              <HiOutlineChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={this.handleNextPage}
              disabled={!canGoNext}
              className={cn(
                "flex items-center justify-center w-8 h-8 transition-all rounded-lg border",
                canGoNext
                  ? "text-slate-700 border-slate-200 hover:bg-slate-50 active:scale-95"
                  : "text-slate-300 border-slate-100 cursor-not-allowed",
              )}
            >
              <HiOutlineChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default PaginationFooter;
