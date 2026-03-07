import React, { Component } from "react";

import {
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineEllipsisVertical,
  HiOutlineFolder,
  HiOutlineFolderOpen,
} from "react-icons/hi2";

import { Dropdown } from "../../shared/ui";
import { ITEM_TYPES, withDragDrop } from "../../../hoc/dndHoc";
import { cn } from "../../../utils/uiUtils";

const FOLDER_DND_TYPE = ITEM_TYPES.FOLDER || "folder";
const HOVER_EXPAND_DELAY_MS = 800;
const DEPTH_INDENT_PX = 16;
const DEPTH_PADDING_BASE_PX = 8;

class FolderItemComponent extends Component {
  constructor(props) {
    super(props);
    this.hoverTimeout = null;
  }

  componentWillUnmount() {
    if (this.hoverTimeout) clearTimeout(this.hoverTimeout);
  }

  handleMouseEnter = () => {
    const { folder, isExpanded, hasChildren, onToggleExpand, isDragging } =
      this.props;
    if (isDragging) return;

    if (hasChildren && !isExpanded) {
      this.hoverTimeout = setTimeout(() => {
        onToggleExpand(folder.id, null);
      }, HOVER_EXPAND_DELAY_MS);
    }
  };

  handleMouseLeave = () => {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
  };

  handleSelect = () => {
    this.props.onSelect(this.props.folder.id);
  };

  handleContextMenuEvent = (e) => {
    this.props.onContextMenu(e, this.props.folder);
  };

  handleToggleExpand = (e) => {
    this.props.onToggleExpand(this.props.folder.id, e);
  };

  handleRenameBlur = () => {
    this.props.onRenameSubmit(this.props.folder.id);
  };

  handleRenameKeyDown = (e) => {
    this.props.onRenameKeyDown(e, this.props.folder.id);
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  renderDropIndicator = () => {
    const { isOver, folder, canDrop, isSortableOver, sortPosition } =
      this.props;

    if (!isOver || !canDrop) return null;

    if (
      isSortableOver &&
      (sortPosition === "before" || sortPosition === "after")
    ) {
      const isTop = sortPosition === "before";
      return (
        <div
          className={cn(
            "absolute left-0 right-0 h-0.5 bg-indigo-500 z-50 pointer-events-none transition-all",
            isTop ? "-top-[1px]" : "-bottom-[1px]",
          )}
        >
          <div
            className={cn(
              "absolute w-2.5 h-2.5 bg-indigo-500 rounded-full -left-1",
              isTop ? "-top-[4px]" : "-bottom-[4px]",
            )}
          />
          <div
            className={cn(
              "absolute w-2.5 h-2.5 bg-indigo-500 rounded-full -right-1",
              isTop ? "-top-[4px]" : "-bottom-[4px]",
            )}
          />
        </div>
      );
    }

    return (
      <>
        <div className="absolute inset-0 bg-indigo-50/60 border-2 border-indigo-500 rounded-lg pointer-events-none z-10" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-indigo-600 text-[10px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap z-20 pointer-events-none shadow-xl border border-indigo-100 animate-in zoom-in-95 duration-200 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          Move into {folder.name}
        </div>
      </>
    );
  };

  render() {
    const {
      folder,
      depth,
      isSelected,
      isExpanded,
      hasChildren,
      isRenaming,
      renameValue,
      onRenameChange,
      dragDropRef,
      isDragging,
    } = this.props;

    return (
      <div
        ref={dragDropRef}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        style={{
          paddingLeft: `${depth * DEPTH_INDENT_PX + DEPTH_PADDING_BASE_PX}px`,
          opacity: isDragging ? 0.3 : 1,
        }}
        className={cn(
          "flex items-center gap-2 px-3 py-2 cursor-pointer transition-all duration-200 group relative border rounded-md mx-2",
          isSelected
            ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm z-10"
            : "hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-transparent",
        )}
        onClick={this.handleSelect}
        onContextMenu={this.handleContextMenuEvent}
      >
        {this.renderDropIndicator()}

        <button
          className={cn(
            "w-5 h-5 flex items-center justify-center transition-colors rounded-full hover:bg-black/5",
            hasChildren ? "visible" : "invisible",
            isSelected ? "text-blue-500" : "text-slate-400",
          )}
          onClick={this.handleToggleExpand}
        >
          {isExpanded ? (
            <HiOutlineChevronDown className="w-3 h-3 stroke-[2]" />
          ) : (
            <HiOutlineChevronRight className="w-3 h-3 stroke-[2]" />
          )}
        </button>

        <div
          className={cn(
            "transition-all duration-300 transform shrink-0",
            isSelected
              ? "text-indigo-500"
              : "text-slate-400 group-hover:text-indigo-500",
          )}
        >
          {isExpanded ? (
            <HiOutlineFolderOpen className="w-5 h-5" />
          ) : (
            <HiOutlineFolder className="w-5 h-5" />
          )}
        </div>

        {isRenaming ? (
          <input
            type="text"
            value={renameValue}
            onChange={onRenameChange}
            onBlur={this.handleRenameBlur}
            onKeyDown={this.handleRenameKeyDown}
            className="flex-1 text-sm font-medium bg-white border border-indigo-500 rounded px-2 py-0.5 text-slate-900 focus:ring-2 focus:ring-indigo-200 outline-none"
            autoFocus
            onClick={this.handleStopPropagation}
          />
        ) : (
          <span
            className={cn(
              "flex-1 text-sm font-medium truncate",
              isSelected ? "text-indigo-700" : "text-slate-700",
            )}
          >
            {folder.name}
          </span>
        )}

        {folder.assetCount > 0 && (
          <span
            className={cn(
              "text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all",
              isSelected
                ? "bg-indigo-100 text-indigo-700"
                : "bg-gray-100 text-slate-500",
            )}
          >
            {folder.assetCount}
          </span>
        )}

        <div
          className={cn(
            "opacity-0 group-hover:opacity-100 transition-all ml-1",
            isSelected && "opacity-100",
          )}
        >
          <Dropdown
            trigger={
              <button
                className={cn(
                  "w-7 h-7 flex items-center justify-center transition-all rounded-md hover:bg-black/5",
                  isSelected
                    ? "text-indigo-500 hover:text-indigo-700 hover:bg-indigo-100"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <HiOutlineEllipsisVertical className="w-4 h-4" />
              </button>
            }
            items={folder.menuItems}
          />
        </div>
      </div>
    );
  }
}

const FolderItem = withDragDrop(FolderItemComponent, FOLDER_DND_TYPE);

export default FolderItem;
