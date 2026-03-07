import React, { Component } from "react";

import {
  HiOutlineCheck,
  HiOutlineExclamationTriangle,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineXMark,
} from "react-icons/hi2";

import PlaceholderInput from "../../shared/ui/PlaceholderInput";
import PlaceholderPicker from "../../shared/ui/PlaceholderPicker";
import PlaceholderPreview from "../../shared/ui/PlaceholderPreview";
import { TEMPLATE_CATEGORIES } from "../../../constants/library";
import { placeholderService } from "../../../services/placeholderService";
import { logError } from "../../../utils/logger";
import { cn } from "../../../utils/uiUtils";

class TemplateCreator extends Component {
  constructor(props) {
    super(props);
    this.state = {
      templateName: props.template?.name || "",
      content: props.template?.content || "",
      category: props.template?.category || "general",
      tags: props.template?.tags || [],
      previewData: {},
      showPicker: false,
      isSaving: false,
      errors: {},
    };
  }

  async componentDidMount() {
    await placeholderService.loadPresets();

    const { content } = this.state;
    if (content) {
      this.updatePreviewData(content);
    }
  }

  updatePreviewData = (content) => {
    const detectedKeys = placeholderService.getUniquePlaceholders(content);
    const previewData = placeholderService.generatePreviewData(detectedKeys);
    this.setState({ previewData });
  };

  handleContentChange = (content) => {
    this.setState({ content });
    this.updatePreviewData(content);
  };

  handlePlaceholderInsert = (key) => {
    const { content } = this.state;
    const newContent = content + `{${key}}`;
    this.handleContentChange(newContent);
  };

  validate = () => {
    const { templateName, content } = this.state;
    const errors = {};

    if (!templateName.trim()) {
      errors.templateName = "Template name is required";
    }

    if (!content.trim()) {
      errors.content = "Content is required";
    }
    const validation = placeholderService.validateContent(content);
    if (!validation.isValid) {
      errors.placeholders = validation.errors.join(", ");
    }

    this.setState({ errors });
    return Object.keys(errors).length === 0;
  };

  handleSave = async () => {
    if (!this.validate()) return;

    const { templateName, content, category, tags } = this.state;
    const { onSave } = this.props;

    this.setState({ isSaving: true });

    try {
      const detectedKeys = placeholderService.getUniquePlaceholders(content);
      const placeholders = detectedKeys.map((key) => ({
        key,
        ...placeholderService.getPlaceholderInfo(key),
      }));

      await onSave?.({
        name: templateName,
        content,
        category,
        tags,
        placeholders,
      });
    } catch (error) {
      logError("Save template error", error);
    } finally {
      this.setState({ isSaving: false });
    }
  };

  handleTemplateNameChange = (e) => {
    this.setState({ templateName: e.target.value });
  };

  handleCategoryChange = (e) => {
    this.setState({ category: e.target.value });
  };

  handleShowPicker = () => {
    this.setState({ showPicker: true });
  };

  handleClosePicker = () => {
    this.setState({ showPicker: false });
  };

  render() {
    const { onClose } = this.props;
    const {
      templateName,
      content,
      category,
      previewData,
      showPicker,
      isSaving,
      errors,
    } = this.state;

    const detectedPlaceholders =
      placeholderService.getUniquePlaceholders(content);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white border border-slate-200 shadow-lg w-full max-w-6xl max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
          <div className="px-4 py-3 bg-black text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <HiOutlineSparkles className="w-5 h-5" />
              <h3 className="text-sm font-semibold">
                {this.props.template ? "Edit Template" : "Create Template"}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="hover:bg-white/20 p-1.5 transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-2 gap-6 p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-500 mb-2">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    value={templateName}
                    onChange={this.handleTemplateNameChange}
                    placeholder="Enter template name..."
                    className={cn(
                      "w-full px-3 py-2 border focus:ring-1 outline-none transition-all",
                      errors.templateName
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                        : "border-slate-200 focus:border-black focus:ring-black",
                    )}
                  />
                  {errors.templateName && (
                    <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                      <HiOutlineExclamationTriangle className="w-3 h-3" />
                      {errors.templateName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-500 mb-2">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={this.handleCategoryChange}
                    className="w-full px-3 py-2 border border-slate-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all"
                  >
                    {Object.entries(TEMPLATE_CATEGORIES).map(([key, value]) => (
                      <option key={key} value={value}>
                        {key.charAt(0) + key.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-500">
                      Content *
                    </label>
                    <button
                      onClick={this.handleShowPicker}
                      className="px-2.5 py-1 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                    >
                      <HiOutlinePlus className="w-3 h-3" />
                      Insert Variable
                    </button>
                  </div>

                  <PlaceholderInput
                    value={content}
                    onChange={this.handleContentChange}
                    rows={12}
                    className={
                      errors.content
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                        : ""
                    }
                  />

                  {errors.content && (
                    <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                      <HiOutlineExclamationTriangle className="w-3 h-3" />
                      {errors.content}
                    </p>
                  )}
                  {errors.placeholders && (
                    <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                      <HiOutlineExclamationTriangle className="w-3 h-3" />
                      {errors.placeholders}
                    </p>
                  )}
                </div>

                {detectedPlaceholders.length > 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2">
                      <HiOutlineSparkles className="w-4 h-4 text-slate-400" />
                      <span className="text-sm font-medium text-slate-400">
                        {detectedPlaceholders.length} variable
                        {detectedPlaceholders.length !== 1 ? "s" : ""} detected
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-500 mb-2">
                    Live Preview
                  </label>
                  <PlaceholderPreview content={content} dataMap={previewData} />
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200">
                  <h4 className="text-sm font-semibold text-slate-500 mb-3">
                    💡 Tips
                  </h4>
                  <ul className="space-y-2 text-sm text-slate-600">
                    <li className="flex items-start gap-2">
                      <span className="text-slate-400">•</span>
                      <span>
                        Type{" "}
                        <code className="px-1 py-0.5 bg-white border border-slate-200 font-mono text-sm">
                          {"{"}
                        </code>{" "}
                        to show variable suggestions
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-slate-400">•</span>
                      <span>
                        Use{" "}
                        <code className="px-1 py-0.5 bg-white border border-slate-200 font-mono text-sm">
                          ↑↓
                        </code>{" "}
                        keys to navigate suggestions
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-slate-400">•</span>
                      <span>
                        Variables will be auto-filled when posting to accounts
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
            <button
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium hover:border-black hover:text-black transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={this.handleSave}
              disabled={isSaving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <HiOutlineCheck className="w-4 h-4" />
                  Save Template
                </>
              )}
            </button>
          </div>
        </div>
        <PlaceholderPicker
          isOpen={showPicker}
          onClose={this.handleClosePicker}
          onSelect={this.handlePlaceholderInsert}
        />
      </div>
    );
  }
}

export default TemplateCreator;
