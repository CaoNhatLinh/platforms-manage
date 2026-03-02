import React, { Component } from "react";
import {
  HiOutlineXMark,
  HiOutlineHashtag,
  HiFaceSmile,
  HiSparkles,
  HiOutlineInformationCircle,
  HiOutlineArrowLeft,
  HiOutlineDocumentPlus,
  HiOutlinePencilSquare,
  HiOutlineTag,
  HiCommandLine,
} from "react-icons/hi2";
import { Button, Badge, Dropdown } from "@/shared/components/ui";
import RichTextEditor from "@/shared/components/RichTextEditor/RichTextEditor";
import EmojiPicker from "emoji-picker-react";
import { cn } from "@/shared/utils/uiUtils";
import { cleanHashtag } from "@/shared/utils/textUtils";
import { TEMPLATE_CONFIG, CATEGORY_DEFAULTS } from "@/shared/constants/library";
import PlaceholderPicker from "@/shared/components/ui/PlaceholderPicker";

/**
 * TemplateForm - Clean minimal editor matching reference style
 */
class TemplateForm extends Component {
  constructor(props) {
    super(props);
    this.state = {
      newHashtag: "",
      isFocused: null,
      showPlaceholderPicker: false,
    };
  }

  handleHashtagKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      this.addHashtag();
    }
  };

  handlePlaceholderSelect = (key) => {
    const { richTextRef, formData, onFormChange } = this.props;
    const placeholder = `{${key}}`;

    if (richTextRef?.current) {
      richTextRef.current.insertAtCursor(placeholder);
    } else {
      onFormChange("content", formData.content + placeholder);
    }
  };

  addHashtag = () => {
    const { newHashtag } = this.state;
    const { formData, onFormChange } = this.props;

    if (newHashtag.trim()) {
      const cleanTag = cleanHashtag(newHashtag);
      if (!formData.hashtags.includes(cleanTag)) {
        onFormChange("hashtags", [...formData.hashtags, cleanTag]);
      }
      this.setState({ newHashtag: "" });
    }
  };

  removeHashtag = (tag) => {
    const { formData, onFormChange } = this.props;
    onFormChange(
      "hashtags",
      formData.hashtags.filter((h) => h !== tag),
    );
  };

  render() {
    const {
      isCreating,
      formData,
      categories,
      showEmojiPicker,
      onFormChange,
      onEmojiClick,
      onToggleEmojiPicker,
      onSelectionChange,
      onSave,
      onCancel,
      onAIAction,
      richTextRef,
    } = this.props;

    const { newHashtag, isFocused, showPlaceholderPicker } = this.state;

    return (
      <div className="flex flex-col h-full bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={onCancel}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-50 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
            >
              <HiOutlineArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                {isCreating ? (
                  <HiOutlineDocumentPlus className="w-4 h-4 text-slate-500" />
                ) : (
                  <HiOutlinePencilSquare className="w-4 h-4 text-slate-500" />
                )}
                <h3 className="text-lg font-bold text-slate-900">
                  {isCreating ? "Create Template" : "Edit Template"}
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {formData.category || "Uncategorized"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-all"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm"
            >
              Save
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
          <div className="w-full h-full pt-6 pb-12 px-6 max-w-4xl mx-auto space-y-6">
            {/* Basic Information */}
            <section className="space-y-4">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Basic Information
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-white p-5 rounded-xl border border-gray-200">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Template Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Summer Promo Hook"
                    value={formData.name}
                    onFocus={() => this.setState({ isFocused: "name" })}
                    onBlur={() => this.setState({ isFocused: null })}
                    onChange={(e) => onFormChange("name", e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => onFormChange("category", e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-slate-400 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Content Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Content
                </h4>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      this.setState({ showPlaceholderPicker: true })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-slate-600 border border-gray-200 hover:border-slate-400 hover:text-slate-800 transition-all"
                  >
                    <HiCommandLine className="w-3.5 h-3.5" />
                    <span>Variables</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleEmojiPicker}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                      showEmojiPicker
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-white text-slate-600 border-gray-200 hover:border-slate-400 hover:text-slate-800",
                    )}
                  >
                    <HiFaceSmile className="w-3.5 h-3.5" />
                    <span>Emoji</span>
                  </button>

                  <Dropdown
                    trigger={
                      <button
                        type="button"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-all shadow-sm"
                      >
                        <HiSparkles className="w-3.5 h-3.5" />
                        <span>AI Tools</span>
                      </button>
                    }
                    width="w-56"
                    items={[
                      {
                        label: "Fix Grammar & Polish",
                        onClick: () => onAIAction?.("rephrase"),
                        icon: <HiSparkles className="w-4 h-4" />,
                      },
                      {
                        label: "Professional Tone",
                        onClick: () => onAIAction?.("tone", "professional"),
                        icon: <HiSparkles className="w-4 h-4" />,
                      },
                      {
                        label: "Casual & Fun Tone",
                        onClick: () => onAIAction?.("tone", "fun"),
                        icon: <HiFaceSmile className="w-4 h-4" />,
                      },
                      {
                        label: "Suggest Hashtags",
                        onClick: () => onAIAction?.("hashtag"),
                        icon: <HiOutlineHashtag className="w-4 h-4" />,
                      },
                      { divider: true },
                      {
                        label: "Translate to English",
                        onClick: () => onAIAction?.("translate", "en"),
                        icon: (
                          <HiOutlineInformationCircle className="w-4 h-4" />
                        ),
                      },
                      {
                        label: "Translate to Vietnamese",
                        onClick: () => onAIAction?.("translate", "vi"),
                        icon: (
                          <HiOutlineInformationCircle className="w-4 h-4" />
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="relative bg-white overflow-hidden rounded-xl border border-gray-200 focus-within:border-slate-400 focus-within:shadow-sm transition-all">
                <div className="p-1">
                  <RichTextEditor
                    ref={richTextRef}
                    value={formData.content}
                    onChange={(val) => onFormChange("content", val)}
                    onSelectionChange={onSelectionChange}
                    placeholder="Type your caption here. Use {variable} for dynamic content..."
                    className="min-h-[200px] p-4 text-slate-700 text-sm leading-relaxed block"
                    hideToolbar={false}
                    enablePlaceholderHighlight={true}
                  />
                </div>

                {showEmojiPicker && (
                  <div className="absolute top-12 right-4 z-50 shadow-xl rounded-xl overflow-hidden animate-in zoom-in-95 duration-300 border border-gray-200 bg-white">
                    <EmojiPicker
                      onEmojiClick={onEmojiClick}
                      searchPlaceholder="Search emojis..."
                      width={320}
                      height={400}
                      lazyLoadEmojis={true}
                      skinTonesDisabled={true}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Hashtags Section */}
            <section className="space-y-4">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Hashtags
              </h4>

              <div className="bg-white p-5 rounded-xl border border-gray-200 space-y-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <HiOutlineHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Add a hashtag..."
                      value={newHashtag}
                      onChange={(e) =>
                        this.setState({ newHashtag: e.target.value })
                      }
                      onKeyDown={this.handleHashtagKeyDown}
                      className="w-full h-9 pl-10 pr-4 bg-slate-50 border border-gray-200 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:bg-white transition-all"
                    />
                  </div>
                  <button
                    onClick={this.addHashtag}
                    className="px-4 h-9 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {formData.hashtags.length > 0 ? (
                    formData.hashtags.map((tag) => (
                      <div
                        key={tag}
                        className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 bg-slate-50 border border-gray-200 rounded-full text-sm text-slate-600 hover:border-slate-400 transition-all"
                      >
                        <span>#{tag}</span>
                        <button
                          onClick={() => this.removeHashtag(tag)}
                          className="w-5 h-5 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-all"
                        >
                          <HiOutlineXMark className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="w-full py-6 flex flex-col items-center justify-center border border-dashed border-gray-200 rounded-lg">
                      <HiOutlineHashtag className="w-5 h-5 mb-1.5 text-slate-300" />
                      <span className="text-xs text-slate-400">
                        No hashtags added
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Placeholder Picker Modal */}
        <PlaceholderPicker
          isOpen={showPlaceholderPicker}
          onClose={() => this.setState({ showPlaceholderPicker: false })}
          onSelect={this.handlePlaceholderSelect}
        />
      </div>
    );
  }
}

export default TemplateForm;
