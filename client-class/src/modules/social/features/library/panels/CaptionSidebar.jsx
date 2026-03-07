import React, { Component } from "react";

import {
  HiOutlineHashtag,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineSquares2X2,
  HiOutlineTrash,
} from "react-icons/hi2";

import { cn } from "../../../utils/uiUtils";

const MAX_VISIBLE_TAGS = 8;
class CaptionSidebar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      contextMenu: null,
    };
  }

  componentDidMount() {
    document.addEventListener("click", this.closeContextMenu);
  }

  componentWillUnmount() {
    document.removeEventListener("click", this.closeContextMenu);
  }

  handleContextMenu = (e, category) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      contextMenu: {
        x: e.clientX,
        y: e.clientY,
        category,
      },
    });
  };

  closeContextMenu = () => {
    if (this.state.contextMenu) {
      this.setState({ contextMenu: null });
    }
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleEditCategoryClick = () => {
    const { onEditCategory } = this.props;
    const { contextMenu } = this.state;
    onEditCategory?.(contextMenu?.category);
    this.closeContextMenu();
  };

  handleDeleteCategoryClick = () => {
    const { onDeleteCategory } = this.props;
    const { contextMenu } = this.state;
    onDeleteCategory?.(contextMenu?.category);
    this.closeContextMenu();
  };

  handleSelectAllCategories = () => {
    this.props.onSelectCategory(null);
  };

  handleManageCategories = (e) => {
    e.stopPropagation();
    this.props.onManageCategories?.();
  };

  handleCategoryClick = (e) => {
    const categoryName = e.currentTarget.dataset.categoryName;
    this.props.onSelectCategory(categoryName);
  };

  handleCategoryContextMenu = (e) => {
    const categoryName = e.currentTarget.dataset.categoryName;
    const { categories } = this.props;
    const category = categories.find(
      (c) => (typeof c === "string" ? c : c.name) === categoryName,
    );
    if (category) this.handleContextMenu(e, category);
  };

  renderContextMenu() {
    const { contextMenu } = this.state;
    if (!contextMenu) return null;

    const { x, y, category } = contextMenu;
    const { onEditCategory, onDeleteCategory } = this.props;
    const categoryName =
      typeof category === "string" ? category : category.name;

    return (
      <div
        className="fixed z-[100] bg-white border border-gray-200 shadow-lg rounded-lg py-1 min-w-[180px] animate-in fade-in zoom-in-95 duration-200"
        style={{ left: x, top: y }}
        onClick={this.handleStopPropagation}
      >
        <div className="px-3 py-2 border-b border-gray-100">
          <p className="text-xs font-semibold text-slate-700 truncate">
            {categoryName}
          </p>
        </div>
        <div className="p-1">
          <button
            className="w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 rounded-md flex items-center gap-2.5 transition-all"
            onClick={this.handleEditCategoryClick}
          >
            <HiOutlinePencil className="w-4 h-4" />
            Rename
          </button>
          <button
            className="w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 rounded-md flex items-center gap-2.5 transition-all"
            onClick={this.handleDeleteCategoryClick}
          >
            <HiOutlineTrash className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>
    );
  }

  render() {
    const {
      categories = [],
      selectedCategory,
      tags = [],
      onSelectCategory,
      onManageCategories,
    } = this.props;

    return (
      <div className="flex flex-col h-full bg-white">
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 p-2 space-y-1">
          <button
            onClick={this.handleSelectAllCategories}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-all group",
              selectedCategory === null
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-800",
            )}
          >
            <HiOutlineSquares2X2
              className={cn(
                "w-4 h-4 shrink-0",
                selectedCategory === null ? "text-white" : "text-slate-400",
              )}
            />
            <span className="flex-1 text-left truncate">All Categories</span>

            <div
              onClick={this.handleManageCategories}
              className={cn(
                "opacity-0 group-hover:opacity-100 transition-all w-6 h-6 flex items-center justify-center rounded-md shrink-0",
                selectedCategory === null
                  ? "text-white/70 hover:text-white hover:bg-white/10"
                  : "text-slate-400 hover:text-slate-700 hover:bg-slate-100",
              )}
            >
              <HiOutlinePlus className="w-3.5 h-3.5" />
            </div>
          </button>

          <div className="h-px bg-gray-100 my-2 mx-2" />

          {categories.length === 0 ? (
            <div className="text-xs text-slate-400 italic p-3">No categories</div>
          ) : categories.map((category, idx) => {
            let categoryName =
              typeof category === "string" ? category : category.name || category.id || '';
            categoryName = categoryName ? String(categoryName).trim() : '';
            const isActive = selectedCategory === categoryName;

            return (
              <button
                key={`${categoryName || 'cat'}-${idx}`}
                data-category-name={categoryName}
                onClick={this.handleCategoryClick}
                onContextMenu={this.handleCategoryContextMenu}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-all",
                  isActive
                    ? "bg-slate-100 text-slate-900 font-medium"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
                )}
              >
                <div
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0 transition-all",
                    isActive ? "bg-slate-900" : "bg-slate-300",
                  )}
                />
                <span className="truncate flex-1 text-left">
                  {categoryName || '(no name)'}
                </span>
              </button>
            );
          })}
        </div>

        {tags.length > 0 && (
          <div className="p-3 border-t border-gray-100">
            <div className="flex items-center gap-1.5 mb-2">
              <HiOutlineHashtag className="w-3 h-3 text-slate-400" />
              <span className="text-xs font-medium text-slate-400">Tags</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, MAX_VISIBLE_TAGS).map((tag, idx) => (
                <span
                  key={`${tag}-${idx}`}
                  className="px-2 py-0.5 text-xs bg-slate-50 border border-gray-200 rounded-full text-slate-500"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {this.renderContextMenu()}
      </div>
    );
  }
}

export default CaptionSidebar;
