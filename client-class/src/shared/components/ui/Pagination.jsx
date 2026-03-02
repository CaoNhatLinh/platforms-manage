import React from "react";
import Button from "./Button";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

/**
 * Pagination - Modern pagination component
 * @param {number} currentPage
 * @param {number} totalPages
 * @param {Function} onPageChange
 * @param {boolean} disabled
 */
const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  disabled = false,
  className = "",
}) => {
  if (totalPages <= 1) return null;

  return (
    <div
      className={`flex items-center justify-between px-4 py-3 border-t border-slate-200/60 bg-slate-50/50 ${className}`}
    >
      <div className="flex-1 flex justify-between sm:hidden">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 1 || disabled}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === totalPages || disabled}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </Button>
      </div>
      <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-700">
            Page <span className="font-medium">{currentPage}</span> of{" "}
            <span className="font-medium">{totalPages}</span>
          </p>
        </div>
        <div>
          <nav
            className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px"
            aria-label="Pagination"
          >
            <Button
              variant="ghost"
              size="sm"
              className="rounded-l-md"
              disabled={currentPage === 1 || disabled}
              onClick={() => onPageChange(currentPage - 1)}
              icon={<HiChevronLeft className="h-5 w-5" />}
            >
              <span className="sr-only">Previous</span>
              Previous
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="rounded-r-md"
              disabled={currentPage === totalPages || disabled}
              onClick={() => onPageChange(currentPage + 1)}
              icon={<HiChevronRight className="h-5 w-5" />}
            >
              Next
              <span className="sr-only">Next</span>
            </Button>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default Pagination;
