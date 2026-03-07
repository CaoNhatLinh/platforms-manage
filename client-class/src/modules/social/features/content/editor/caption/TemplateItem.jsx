import React, { Component } from "react";

import {
  HiChartBar,
  HiOutlineStar,
  HiPencil,
  HiStar,
  HiTrash,
} from "react-icons/hi2";

import { cn } from "../../../../utils/uiUtils";
import { formatDate } from "../../../../utils/dateUtils";

/**
 * TemplateItem — Renders a single caption template in either grid-card or list-row form.
 *
 * Props:
 *   template            - Template data object
 *   viewMode            - "grid" | "list"
 *   onItemClick         - Click handler for the item (data-template-id on element)
 *   onContextMenu       - Right-click handler
 *   onEditClick         - Edit button click handler
 *   onDeleteClick       - Delete button click handler
 */
class TemplateItem extends Component {
  renderListView() {
    const { template, onItemClick, onContextMenu, onEditClick, onDeleteClick } =
      this.props;

    return (
      <div
        key={template.id}
        data-template-id={template.id}
        onClick={onItemClick}
        onContextMenu={onContextMenu}
        className="group flex items-center gap-4 p-3 bg-white border border-slate-200 cursor-pointer transition-all mb-2 hover:border-slate-400"
      >
        <div className="w-10 h-10 bg-slate-50 flex items-center justify-center shrink-0 text-slate-400 font-bold text-xs uppercase border border-slate-100 italic">
          {template.name.substring(0, 2)}
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900 text-sm truncate uppercase tracking-tight">
              {template.name}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                <HiChartBar size={10} className="text-slate-300" />{" "}
                {template.usageCount || 0} DEPLOYS
              </span>
              <span className="text-[10px] font-medium text-slate-300 shrink-0">
                {formatDate(template.createdAt)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-1">
            {template.category && (
              <span className="text-xs font-medium text-slate-400 shrink-0">
                {template.category}
              </span>
            )}
            <span className="text-xs text-slate-500 truncate font-medium flex-1 opacity-80">
              {template.content}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all pl-3 border-l border-slate-50 shrink-0">
          <button
            data-template-id={template.id}
            onClick={onEditClick}
            className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
          >
            <HiPencil size={14} />
          </button>
          <button
            data-template-id={template.id}
            onClick={onDeleteClick}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
          >
            <HiTrash size={14} />
          </button>
        </div>
      </div>
    );
  }

  renderGridView() {
    const { template, onItemClick, onContextMenu, onEditClick, onDeleteClick } =
      this.props;

    return (
      <div
        key={template.id}
        data-template-id={template.id}
        onClick={onItemClick}
        onContextMenu={onContextMenu}
        className="group p-4 bg-white border border-slate-200 cursor-pointer transition-all flex flex-col h-[200px] relative font-sans hover:border-slate-400"
      >
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-slate-900 text-[13px] leading-tight truncate uppercase tracking-tight">
              {template.name}
            </h4>
            {template.category && (
              <div className="mt-1 text-xs font-medium text-slate-400">
                {template.category}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {template.isFavorite ? (
              <HiStar className="w-3.5 h-3.5 text-amber-500 fill-current" />
            ) : (
              <HiOutlineStar className="w-3.5 h-3.5 text-slate-200 group-hover:text-slate-400 transition-colors" />
            )}
          </div>
        </div>

        <div className="flex-1 mb-4 overflow-hidden pt-1">
          <p className="text-slate-500 text-[11px] line-clamp-4 leading-relaxed font-medium">
            {template.content}
          </p>
        </div>

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-50">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
              <HiChartBar className="w-3 h-3 text-slate-300" />
              <span>{template.usageCount || 0} DEPLOYS</span>
            </div>
            <div className="text-[10px] font-medium text-slate-300">
              {formatDate(template.createdAt)}
            </div>
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all pl-2">
            <button
              data-template-id={template.id}
              onClick={onEditClick}
              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
            >
              <HiPencil size={14} />
            </button>
            <button
              data-template-id={template.id}
              onClick={onDeleteClick}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            >
              <HiTrash size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  render() {
    const { viewMode } = this.props;
    if (viewMode === "list") {
      return this.renderListView();
    }
    return this.renderGridView();
  }
}

export default TemplateItem;
