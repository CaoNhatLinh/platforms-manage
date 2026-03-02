import React, { Component } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { HiPlus } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";
import DraggableMediaRow from "./DraggableMediaRow";

class DraggableMediaList extends Component {
  handleMove = (dragIndex, hoverIndex) => {
    const { items, onReorder } = this.props;
    const newItems = [...items];
    const [draggedItem] = newItems.splice(dragIndex, 1);
    newItems.splice(hoverIndex, 0, draggedItem);
    onReorder(newItems);
  };

  handleToggleCheckByIndex = (index) => {
    const { items, onToggleCheck } = this.props;
    const item = items[index];
    if (item) {
      onToggleCheck(item.id);
    }
  };

  handleToggleAll = () => {
    const { items, checkedIds, onToggleCheck } = this.props;
    const allChecked = this.getAllChecked();

    items.forEach((item) => {
      if (allChecked) {
        if (checkedIds.has(item.id)) {
          onToggleCheck(item.id);
        }
      } else {
        if (!checkedIds.has(item.id)) {
          onToggleCheck(item.id);
        }
      }
    });
  };

  getAllChecked = () => {
    const { items, checkedIds } = this.props;
    return items.length > 0 && items.every((item) => checkedIds.has(item.id));
  };

  render() {
    const {
      items,
      selectedIndex,
      checkedIds,
      onSelect,
      onEdit,
      onRemove,
      onAdd,
      variant = "reel",
      maxItems = Infinity,
    } = this.props;

    const allChecked = this.getAllChecked();
    const accentClass =
      variant === "reel"
        ? "text-blue-600 focus:ring-blue-500"
        : "text-pink-600 focus:ring-pink-500";

    return (
      <DndProvider backend={HTML5Backend}>
        <div className="space-y-2">
          {/* Header */}
          <div className="flex items-center justify-between px-1 mb-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={allChecked}
                onChange={this.handleToggleAll}
                className={cn(
                  "rounded border-slate-300 focus:ring-offset-0",
                  accentClass,
                )}
              />
              Select All
            </label>
            <span className="text-xs text-slate-400">
              {items.length} {variant === "reel" ? "videos" : "items"}
              {checkedIds.size > 0 && ` • ${checkedIds.size} selected`}
            </span>
          </div>

          {/* Media List */}
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
            {items.map((item, index) => (
              <DraggableMediaRow
                key={item.id}
                item={item}
                index={index}
                isSelected={index === selectedIndex}
                isChecked={checkedIds.has(item.id)}
                onSelect={onSelect}
                onToggleCheck={this.handleToggleCheckByIndex}
                onEdit={onEdit}
                onRemove={onRemove}
                onMove={this.handleMove}
                variant={variant}
              />
            ))}
          </div>

          {/* Add Button */}
          {items.length < maxItems && (
            <button
              onClick={onAdd}
              className={cn(
                "w-full py-3 rounded-lg border-2 border-dashed flex items-center justify-center gap-2 text-sm font-medium transition-all",
                variant === "reel"
                  ? "border-slate-200 text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/50"
                  : "border-slate-200 text-slate-400 hover:border-pink-400 hover:text-pink-500 hover:bg-pink-50/50",
              )}
            >
              <HiPlus size={18} />
              Add {variant === "reel" ? "Video" : "Media"}
            </button>
          )}
        </div>
      </DndProvider>
    );
  }
}

export default DraggableMediaList;
