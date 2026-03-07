import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiEllipsisHorizontal,
  HiOutlineChartBar,
  HiOutlineClipboardDocument,
  HiOutlineDocumentDuplicate,
  HiOutlineMagnifyingGlass,
  HiOutlinePencil,
  HiOutlineStar,
  HiOutlineTrash,
  HiPlus,
} from "react-icons/hi2";

import { Dropdown, Skeleton } from "../../shared/ui";
import { TEMPLATE_CONFIG } from "../../../constants/library";
import { formatDate } from "../../../utils/dateUtils";
import { cn } from "../../../utils/uiUtils";

class TemplateList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchQuery: "",
    };
  }

  handleSearch = (query) => {
    this.setState({ searchQuery: query });
    if (this.props.onSearch) {
      this.props.onSearch(query);
    }
  };

  handleCreateNew = () => {
    this.props.onCreateNew?.();
  };

  handleSearchChange = (e) => {
    this.handleSearch(e.target.value);
  };

  handleToggleFavorites = () => {
    this.props.onToggleFavorites?.();
  };

  handleTemplateSelect = (e) => {
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.props.templates.find((t) => t.id === templateId);
    if (template) this.props.onTemplateSelect?.(template);
  };

  handleToggleFavorite = (e) => {
    e.stopPropagation();
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.props.templates.find((t) => t.id === templateId);
    if (template) this.props.onToggleFavorite?.(template);
  };

  handleCopyTemplate = (e) => {
    e.stopPropagation();
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.props.templates.find((t) => t.id === templateId);
    if (template) {
      navigator.clipboard.writeText(template.content);
      toast.success("Copied to clipboard");
      this.props.onRecordUsage?.(template.id);
    }
  };

  renderLoading = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6">
        {[...Array(TEMPLATE_CONFIG.LIST_SKELETON_COUNT)].map((_, i) => (
          <div
            key={i}
            className="p-4 bg-white border border-gray-200 rounded-xl h-52 flex flex-col gap-3"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4 rounded-lg" />
                <Skeleton className="h-3 w-1/3 rounded-lg" />
              </div>
              <Skeleton className="w-8 h-8 rounded-lg" />
            </div>
            <div className="flex-1 py-1 space-y-2">
              <Skeleton className="h-3 w-full rounded" />
              <Skeleton className="h-3 w-[90%] rounded" />
              <Skeleton className="h-3 w-[80%] rounded" />
            </div>
            <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
              <Skeleton className="h-3 w-16 rounded" />
              <div className="flex gap-1.5">
                <Skeleton className="w-7 h-7 rounded-lg" />
                <Skeleton className="w-7 h-7 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  render() {
    const {
      templates = [],
      isLoading = false,
      selectedTemplate = null,
      showFavoritesOnly = false,
    } = this.props;

    const { searchQuery } = this.state;
    const favoritesCount = templates.filter((t) => t.isFavorite).length;

    return (
      <div className="flex-1 flex flex-col min-h-0 bg-white">
        <div className="flex flex-col gap-3 mb-5 flex-shrink-0 px-2 lg:px-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Templates
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {templates.length} template{templates.length !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm"
              onClick={this.handleCreateNew}
            >
              <HiPlus className="w-4 h-4" />
              New Template
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by name or content..."
                value={searchQuery}
                onChange={this.handleSearchChange}
                className="w-full h-9 pl-10 pr-4 bg-slate-50 border border-gray-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-all"
              />
            </div>

            <button
              onClick={this.handleToggleFavorites}
              className={cn(
                "flex items-center gap-2 h-9 px-3.5 rounded-lg border text-sm font-medium transition-all",
                showFavoritesOnly
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-white text-slate-500 border-gray-200 hover:border-slate-400 hover:text-slate-700",
              )}
              title={
                showFavoritesOnly ? "Show All" : `Favorites (${favoritesCount})`
              }
            >
              <HiOutlineStar
                className={cn(
                  "w-4 h-4",
                  showFavoritesOnly ? "fill-amber-500" : "",
                )}
              />
              <span>
                {showFavoritesOnly
                  ? "Favorites"
                  : `Favorites (${favoritesCount})`}
              </span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 px-2 lg:px-4">
          {isLoading ? (
            this.renderLoading()
          ) : templates.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center min-h-[400px] border border-dashed border-gray-200 rounded-xl p-10 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-xl flex items-center justify-center mb-5 border border-gray-200">
                <HiOutlineDocumentDuplicate className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">
                No templates found
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mb-6">
                Start by creating your first caption template for faster
                posting.
              </p>
              <button
                className="px-6 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all shadow-sm"
                onClick={this.handleCreateNew}
              >
                Create Template
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-8">
              {templates.map((template) => (
                <div
                  key={template.id}
                  data-template-id={template.id}
                  onClick={this.handleTemplateSelect}
                  className={cn(
                    "group relative bg-white border rounded-xl transition-all flex flex-col h-56 cursor-pointer hover:shadow-md",
                    selectedTemplate?.id === template.id
                      ? "border-slate-900 ring-2 ring-slate-900/10 shadow-md"
                      : "border-gray-200 hover:border-slate-300",
                  )}
                >
                  <div className="p-4 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1 min-w-0 pr-3">
                        <h3 className="font-semibold text-slate-900 text-sm leading-tight truncate">
                          {template.name}
                        </h3>
                        {template.category && (
                          <span className="text-xs text-slate-400 mt-0.5 block">
                            {template.category}
                          </span>
                        )}
                      </div>
                      <button
                        className={cn(
                          "w-8 h-8 flex items-center justify-center rounded-lg transition-all",
                          template.isFavorite
                            ? "bg-amber-50 text-amber-500"
                            : "text-slate-300 hover:text-slate-500 hover:bg-slate-50",
                        )}
                        data-template-id={template.id}
                        onClick={this.handleToggleFavorite}
                      >
                        <HiOutlineStar
                          className={cn(
                            "w-4 h-4",
                            template.isFavorite ? "fill-amber-500" : "",
                          )}
                        />
                      </button>
                    </div>

                    <div className="flex-1 mb-3 overflow-hidden relative">
                      <p className="text-slate-500 text-xs line-clamp-4 leading-relaxed">
                        {template.content || "No content yet."}
                      </p>
                      <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white to-transparent" />
                    </div>

                    <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <HiOutlineChartBar className="w-3.5 h-3.5" />
                        <span>{template.usageCount || 0} uses</span>
                        <span className="text-slate-200">·</span>
                        <span>{formatDate(template.updatedAt)}</span>
                      </div>

                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                        <button
                          className="w-7 h-7 flex items-center justify-center bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-all"
                          data-template-id={template.id}
                          onClick={this.handleCopyTemplate}
                          title="Copy"
                        >
                          <HiOutlineClipboardDocument className="w-3.5 h-3.5" />
                        </button>

                        <Dropdown
                          trigger={
                            <button className="w-7 h-7 flex items-center justify-center bg-white text-slate-400 hover:text-slate-700 border border-gray-200 rounded-md transition-all">
                              <HiEllipsisHorizontal className="w-4 h-4" />
                            </button>
                          }
                          align="right"
                          width="w-44"
                          items={[
                            {
                              label: "Edit",
                              icon: <HiOutlinePencil className="w-4 h-4" />,
                              onClick: (e) => {
                                e.stopPropagation();
                                this.props.onTemplateEdit?.(template);
                              },
                            },
                            {
                              label: "Duplicate",
                              icon: (
                                <HiOutlineDocumentDuplicate className="w-4 h-4" />
                              ),
                              onClick: (e) => {
                                e.stopPropagation();
                                this.props.onTemplateDuplicate?.(template);
                              },
                            },
                            {
                              label: "Delete",
                              icon: (
                                <HiOutlineTrash className="w-4 h-4 text-rose-500" />
                              ),
                              onClick: (e) => {
                                e.stopPropagation();
                                this.props.onTemplateDelete?.(template.id);
                              },
                              danger: true,
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
}

export default TemplateList;
