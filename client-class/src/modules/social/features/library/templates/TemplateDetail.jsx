import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiOutlineArrowLeft,
  HiOutlineChartBar,
  HiOutlineClipboardDocument,
  HiOutlineClock,
  HiOutlineCodeBracket,
  HiOutlineDocumentDuplicate,
  HiOutlineEye,
  HiOutlineFingerPrint,
  HiOutlinePencil,
  HiOutlineSparkles,
  HiOutlineStar,
  HiOutlineTag,
  HiOutlineTrash,
} from "react-icons/hi2";

import { formatDate } from "../../../utils/dateUtils";
import { placeholderService } from "../../../services/placeholderService";
import { cn } from "../../../utils/uiUtils";

class TemplateDetail extends Component {
  constructor(props) {
    super(props);
    this.state = {
      viewMode: "preview",
      previewData: {},
    };
  }

  componentDidMount() {
    this.generatePreviewData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.template?.id !== this.props.template?.id) {
      this.generatePreviewData();
    }
  }

  generatePreviewData = () => {
    const { template } = this.props;
    if (!template?.content) return;

    const detectedKeys = placeholderService.getUniquePlaceholders(
      template.content,
    );
    const previewData = placeholderService.generatePreviewData(detectedKeys);
    this.setState({ previewData });
  };

  handleCopy = () => {
    const { template, onCopy } = this.props;
    if (!template) return;

    navigator.clipboard.writeText(template.content);
    toast.success("Copied to clipboard");

    if (onCopy) {
      onCopy(template.id);
    }
  };

  handleEdit = () => {
    const { onEdit, template } = this.props;
    onEdit?.(template);
  };

  handleDuplicate = () => {
    const { onDuplicate, template } = this.props;
    onDuplicate?.(template);
  };

  handleToggleFavorite = () => {
    const { onToggleFavorite, template } = this.props;
    onToggleFavorite?.(template);
  };

  handleDelete = () => {
    const { onDelete, template } = this.props;
    onDelete?.(template.id);
  };

  handleSetViewModePreview = () => {
    this.setState({ viewMode: "preview" });
  };

  handleSetViewModeRaw = () => {
    this.setState({ viewMode: "raw" });
  };

  render() {
    const {
      template,
      onEdit,
      onDuplicate,
      onDelete,
      onToggleFavorite,
      onBack,
    } = this.props;

    if (!template) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center border border-dashed border-gray-200 rounded-xl m-4">
          <div className="w-14 h-14 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 mb-4 border border-gray-200">
            <HiOutlineFingerPrint className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-semibold text-slate-700 mb-1">
            No Template Selected
          </h3>
          <p className="text-xs text-slate-400">
            Select a template from the list to view details
          </p>
        </div>
      );
    }

    const uniquePlaceholders = template.content
      ? placeholderService.getUniquePlaceholders(template.content)
      : [];
    const hasPlaceholders = uniquePlaceholders.length > 0;

    return (
      <div className="flex-1 flex flex-col min-h-0 bg-white p-6 space-y-5 animate-in fade-in slide-in-from-right-4 duration-500 overflow-hidden">
        <div className="flex-shrink-0 flex items-center gap-4 pb-4 border-b border-gray-100">
          <button
            onClick={onBack}
            className="w-9 h-9 flex items-center justify-center bg-slate-50 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all rounded-lg"
          >
            <HiOutlineArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {template.name}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              {template.category && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <HiOutlineTag className="w-3 h-3" />
                  {template.category}
                </span>
              )}
              <span className="text-xs text-slate-300">·</span>
              <span className="text-xs text-slate-400 font-mono">
                {template.id}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={this.handleEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 bg-white border border-gray-200 rounded-lg hover:border-slate-400 hover:text-slate-800 transition-all"
          >
            <HiOutlinePencil className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={this.handleDuplicate}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 bg-white border border-gray-200 rounded-lg hover:border-slate-400 hover:text-slate-800 transition-all"
          >
            <HiOutlineDocumentDuplicate className="w-4 h-4" />
            Duplicate
          </button>
          <button
            onClick={this.handleToggleFavorite}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border transition-all",
              template.isFavorite
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "text-slate-600 bg-white border-gray-200 hover:border-slate-400 hover:text-slate-800",
            )}
          >
            <HiOutlineStar
              className={cn(
                "w-4 h-4",
                template.isFavorite ? "fill-amber-500" : "",
              )}
            />
            {template.isFavorite ? "Favorited" : "Favorite"}
          </button>
          <button
            onClick={this.handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-rose-600 bg-white border border-gray-200 rounded-lg hover:border-rose-300 hover:bg-rose-50 transition-all"
          >
            <HiOutlineTrash className="w-4 h-4" />
            Delete
          </button>

          <div className="flex-1" />

          <button
            onClick={this.handleCopy}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm"
          >
            <HiOutlineClipboardDocument className="w-4 h-4" />
            Copy
          </button>
        </div>

        <div className="flex-1 flex flex-col min-h-0 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Content
              </h4>
              {hasPlaceholders && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-600 text-xs font-medium rounded-full">
                  <HiOutlineSparkles className="w-3 h-3" />
                  {uniquePlaceholders.length} variable
                  {uniquePlaceholders.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>

            {hasPlaceholders && (
              <div className="flex items-center bg-white p-0.5 rounded-lg border border-gray-200">
                <button
                  onClick={this.handleSetViewModePreview}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5",
                    this.state.viewMode === "preview"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  <HiOutlineEye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  onClick={this.handleSetViewModeRaw}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5",
                    this.state.viewMode === "raw"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  <HiOutlineCodeBracket className="w-3.5 h-3.5" />
                  Raw
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-slate-50 border border-gray-200 rounded-xl p-5 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
            <div className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm max-w-3xl">
              {this.state.viewMode === "preview" && hasPlaceholders
                ? placeholderService.replacePlaceholders(
                    template.content,
                    this.state.previewData,
                  )
                : template.content || "No content yet."}
            </div>

            {template.hashtags && template.hashtags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {template.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-block px-2.5 py-1 bg-white text-slate-500 text-xs font-medium border border-gray-200 rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {hasPlaceholders && (
              <div className="mt-6 pt-4 border-t border-gray-200">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 block">
                  Detected Variables
                </span>
                <div className="flex flex-wrap gap-2">
                  {uniquePlaceholders.map((key, idx) => {
                    const info = placeholderService.getPlaceholderInfo(key);
                    const isValid = placeholderService.validatePlaceholder(key);

                    return (
                      <div
                        key={idx}
                        className={cn(
                          "px-2.5 py-1 text-xs font-mono rounded-md border transition-all group relative cursor-help",
                          isValid
                            ? "bg-white border-gray-200 text-slate-600 hover:border-slate-400"
                            : "bg-red-50 border-red-200 text-red-600",
                        )}
                      >
                        {`{${key}}`}
                        {info && (
                          <div className="absolute hidden group-hover:block bottom-full left-0 mb-2 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg whitespace-nowrap z-10 shadow-lg">
                            <span className="text-slate-400 mr-1.5">
                              {info.label}:
                            </span>
                            <span className="italic">{info.example}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 flex items-center justify-between pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <HiOutlineChartBar className="w-4 h-4" />
            <span>{template.usageCount || 0} uses</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <HiOutlineClock className="w-4 h-4" />
            <span>Updated {formatDate(template.updatedAt)}</span>
          </div>
        </div>
      </div>
    );
  }
}

export default TemplateDetail;
