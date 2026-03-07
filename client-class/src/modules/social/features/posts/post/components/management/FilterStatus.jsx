import React from 'react';
import { HiXCircle } from "react-icons/hi2";
import { format } from "date-fns";
import { DATE_FORMATS } from '../../../../../constants/dateFormats';

/**
 * FilterStatus component for displaying error messages and active date range filters.
 */
const FilterStatus = ({
  error,
  startDate,
  endDate,
  onDismissError,
  onClearDateRange
}) => {
  if (!error && !startDate && !endDate) return null;

  return (
    <div className="space-y-4 mb-4">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <HiXCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-red-800 mb-1">
              Error Loading Posts
            </h4>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={onDismissError}
            className="text-red-600 hover:text-red-800 p-1"
            title="Dismiss"
          >
            <HiXCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      {(startDate || endDate) && (
        <div className="flex items-center gap-2 text-sm text-slate-500 px-1">
          <span>Filtering by date:</span>
          <span className="font-medium text-slate-700">
            {startDate ? format(new Date(startDate), DATE_FORMATS.SHORT_DATE) : "Start"}
            {" - "}
            {endDate ? format(new Date(endDate), DATE_FORMATS.SHORT_DATE) : "End"}
          </span>
          <button
            onClick={onClearDateRange}
            className="text-blue-600 hover:underline ml-2 text-xs"
          >
            Clear Date Filter
          </button>
        </div>
      )}
    </div>
  );
};

export default FilterStatus;
