import React from "react";
import {
  HiArrowPath,
  HiCheck,
  HiExclamationTriangle,
} from "react-icons/hi2";

const GroupConflictBanner = ({ conflict, isSaving, onResolve }) => {
  if (!conflict) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <HiExclamationTriangle
          className="text-amber-500 flex-shrink-0 mt-0.5"
          size={20}
        />
        <div className="flex-1">
          <h4 className="font-medium text-amber-800">Conflict Detected</h4>
          <p className="text-sm text-amber-600 mt-1">
            {conflict.message || "This group was modified by another session."}
          </p>
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => onResolve("discard")}
              disabled={isSaving}
              className="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200"
            >
              <HiArrowPath className="inline mr-1" size={14} />
              Reload Latest
            </button>
            <button
              onClick={() => onResolve("reapply")}
              disabled={isSaving}
              className="px-3 py-1.5 text-sm bg-amber-500 text-white rounded-md hover:bg-amber-600"
            >
              <HiCheck className="inline mr-1" size={14} />
              Apply My Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupConflictBanner;
