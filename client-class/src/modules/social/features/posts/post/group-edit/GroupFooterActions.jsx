import React from "react";
import {
  HiPause,
  HiPlay,
  HiTrash,
} from "react-icons/hi2";

const GroupFooterActions = ({ group, isSaving, isLoading, conflict, onTogglePause, onDelete, onSave, onClose }) => (
  <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
    <div>
      {group && group.status !== "completed" && (
        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePause}
            disabled={isSaving}
            className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
              group.status === "paused"
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
            }`}
          >
            {group.status === "paused" ? (
              <>
                <HiPlay size={16} />
                Resume Group
              </>
            ) : (
              <>
                <HiPause size={16} />
                Pause Group
              </>
            )}
          </button>

          <button
            onClick={onDelete}
            disabled={isSaving}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            title="Delete/Archive Group"
          >
            <HiTrash size={16} />
            Delete Group
          </button>
        </div>
      )}
    </div>
    <div className="flex items-center gap-3">
      <button
        onClick={onClose}
        className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
      >
        Cancel
      </button>
      <button
        onClick={onSave}
        disabled={isSaving || isLoading || !!conflict}
        className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      >
        {isSaving && (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
        )}
        Save Changes
      </button>
    </div>
  </div>
);

export default GroupFooterActions;
