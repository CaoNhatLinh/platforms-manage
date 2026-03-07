import React, { Component } from "react";

import {
  HiOutlineBolt,
  HiOutlineCheck,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineXMark,
} from "react-icons/hi2";

import { PLACEHOLDER_TYPES } from "../../constants/placeholder";
import { cn } from "../../utils/uiUtils";

/**
 * PlaceholderCard — Renders a single placeholder card with inline editing.
 *
 * Props:
 *   placeholder   - Placeholder data object { id, key, label, type, value, sampleValue, description }
 *   isEditing     - Whether this card is currently being edited
 *   editingValue  - Current editing value string
 *   onEditValueChange   - (e) => void
 *   onEditKeyDown       - (e) => void
 *   onEditSaveClick     - (e) => void
 *   onEditStartClick    - (e) => void
 *   onEditCancel        - () => void
 *   onDeleteClick       - (e) => void
 */
class PlaceholderCard extends Component {
  render() {
    const {
      placeholder,
      isEditing,
      editingValue,
      onEditValueChange,
      onEditKeyDown,
      onEditSaveClick,
      onEditStartClick,
      onEditCancel,
      onDeleteClick,
    } = this.props;

    return (
      <div
        className={cn(
          "group relative bg-white border transition-all duration-200",
          placeholder.type === PLACEHOLDER_TYPES.DYNAMIC
            ? "border-indigo-200 hover:border-indigo-400"
            : "border-slate-200 hover:border-slate-300",
          isEditing && "ring-2 ring-slate-400 border-slate-400",
        )}
      >
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <code className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded-md">
                {`{${placeholder.key}}`}
              </code>
              {placeholder.type === PLACEHOLDER_TYPES.DYNAMIC && (
                <HiOutlineBolt
                  className="w-3.5 h-3.5 text-indigo-500"
                  title="Dynamic"
                />
              )}
            </div>

            <button
              onClick={onDeleteClick}
              data-placeholder-id={placeholder.id}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all"
              title="Delete"
            >
              <HiOutlineTrash className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-xs font-bold text-slate-600 mb-2">
            {placeholder.label}
          </p>

          {isEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editingValue}
                onChange={onEditValueChange}
                className="flex-1 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium focus:border-slate-400 focus:ring-1 focus:ring-slate-400/30 outline-none"
                autoFocus
                disabled={placeholder.type === PLACEHOLDER_TYPES.DYNAMIC}
                onKeyDown={onEditKeyDown}
              />
              <button
                onClick={onEditSaveClick}
                data-placeholder-id={placeholder.id}
                className="p-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
              >
                <HiOutlineCheck className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onEditCancel}
                className="p-1.5 bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
              >
                <HiOutlineXMark className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div
              onClick={onEditStartClick}
              data-placeholder-id={placeholder.id}
              className={cn(
                "flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 transition-all group/edit",
                placeholder.type === PLACEHOLDER_TYPES.STATIC &&
                  "cursor-pointer hover:bg-slate-100 hover:border-slate-300",
              )}
            >
              <span className="text-sm text-slate-700 font-medium">
                {placeholder.sampleValue ||
                  placeholder.value ||
                  "[No value yet]"}
              </span>
              {placeholder.type === PLACEHOLDER_TYPES.STATIC && (
                <HiOutlinePencilSquare className="w-4 h-4 text-slate-300 group-hover/edit:text-slate-500 transition-colors" />
              )}
            </div>
          )}

          {placeholder.description && (
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              {placeholder.description}
            </p>
          )}
        </div>
      </div>
    );
  }
}

export default PlaceholderCard;
