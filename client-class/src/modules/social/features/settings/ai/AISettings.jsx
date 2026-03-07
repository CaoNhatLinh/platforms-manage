import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { FaSave, FaSpinner } from "react-icons/fa";
import { HiChevronDown } from "react-icons/hi2";

import { Dropdown } from "../../shared/ui";
import {
  AI_CTA_OPTIONS,
  AI_DEFAULT_OPTIONS,
  AI_EMOJI_OPTIONS,
  AI_LENGTH_OPTIONS,
  AI_TONE_OPTIONS_FLAT as AI_TONE_OPTIONS,
} from "../../../constants/ai.config";
import { SETTINGS_LABELS } from "../../../constants/settings";
import { aiService } from "../../../services/aiService";
import { logError } from "../../../utils/logger";

class AISettings extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: true,
      isSaving: false,
      openDropdown: null,
      defaultOptions: { ...AI_DEFAULT_OPTIONS },
    };
  }

  componentDidMount() {
    this.fetchSettings();
  }

  fetchSettings = async () => {
    try {
      const result = await aiService.getConfig();
      const data = result.data;
      if (data?.defaultOptions) {
        this.setState((prevState) => ({
          defaultOptions: {
            ...prevState.defaultOptions,
            ...data.defaultOptions,
          },
        }));
      }
    } catch (error) {
      logError("AISettings", error);
      toast.error("Unable to load AI settings");
    } finally {
      this.setState({ isLoading: false });
    }
  };

  handleSave = async () => {
    this.setState({ isSaving: true });
    try {
      await aiService.saveConfig({
        defaultOptions: this.state.defaultOptions,
      });
      toast.success("Settings saved successfully!");
    } catch (error) {
      logError("AISettings", error);
      toast.error("Error saving settings");
    } finally {
      this.setState({ isSaving: false });
    }
  };

  handleOptionChange = (key, value) => {
    this.setState((prevState) => ({
      defaultOptions: { ...prevState.defaultOptions, [key]: value },
      openDropdown: null,
    }));
  };

  toggleDropdown = (name) => {
    this.setState((prevState) => ({
      openDropdown: prevState.openDropdown === name ? null : name,
    }));
  };

  createDropdownItems = (key, options) => {
    const currentValue = this.state.defaultOptions[key];
    return options.map((opt) => ({
      label: opt.label,
      active: currentValue === opt.value,
      onClick: () => this.handleOptionChange(key, opt.value),
    }));
  };

  getSelectedLabel = (key, options) => {
    const currentValue = this.state.defaultOptions[key];
    const found = options.find((opt) => opt.value === currentValue);
    return found?.label || "Select...";
  };

  handleCloseDropdown = () => {
    this.setState({ openDropdown: null });
  };

  handleToggleDropdownClick = (e) => {
    this.toggleDropdown(e.currentTarget.dataset.dropdown);
  };

  handleCheckboxChange = (e) => {
    this.handleOptionChange(e.target.dataset.optionKey, e.target.checked);
  };

  renderDropdownTrigger = (key, label) => (
    <button
      type="button"
      onClick={this.handleToggleDropdownClick}
      data-dropdown={key}
      className="w-full flex items-center justify-between px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:border-slate-400 transition-all"
    >
      <span className="text-slate-900">{label}</span>
      <HiChevronDown className="w-4 h-4 text-slate-400" />
    </button>
  );

  render() {
    const { isLoading, isSaving, defaultOptions, openDropdown } = this.state;

    if (isLoading) {
      return (
        <div className="flex items-center justify-center p-20">
          <FaSpinner className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      );
    }

    const content = (
      <div className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {SETTINGS_LABELS.AI_TITLE}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {SETTINGS_LABELS.AI_SUBTITLE}
            </p>
          </div>
          <button
            onClick={this.handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all disabled:opacity-50 text-sm font-medium shadow-sm active:scale-95"
          >
            {isSaving ? (
              <FaSpinner size={14} className="animate-spin" />
            ) : (
              <FaSave size={14} />
            )}
            {SETTINGS_LABELS.SAVE_CONFIG}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Tone
            </label>
            <Dropdown
              trigger={this.renderDropdownTrigger("tone", this.getSelectedLabel("tone", AI_TONE_OPTIONS))}
              items={this.createDropdownItems("tone", AI_TONE_OPTIONS)}
              isOpen={openDropdown === "tone"}
              onClose={this.handleCloseDropdown}
              align="left"
              width="w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Length
            </label>
            <Dropdown
              trigger={this.renderDropdownTrigger("length", this.getSelectedLabel("length", AI_LENGTH_OPTIONS))}
              items={this.createDropdownItems("length", AI_LENGTH_OPTIONS)}
              isOpen={openDropdown === "length"}
              onClose={this.handleCloseDropdown}
              align="left"
              width="w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Emoji Level
            </label>
            <Dropdown
              trigger={this.renderDropdownTrigger("emojiLevel", this.getSelectedLabel("emojiLevel", AI_EMOJI_OPTIONS))}
              items={this.createDropdownItems("emojiLevel", AI_EMOJI_OPTIONS)}
              isOpen={openDropdown === "emojiLevel"}
              onClose={this.handleCloseDropdown}
              align="left"
              width="w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              CTA Style
            </label>
            <Dropdown
              trigger={this.renderDropdownTrigger("ctaStyle", this.getSelectedLabel("ctaStyle", AI_CTA_OPTIONS))}
              items={this.createDropdownItems("ctaStyle", AI_CTA_OPTIONS)}
              isOpen={openDropdown === "ctaStyle"}
              onClose={this.handleCloseDropdown}
              align="left"
              width="w-full"
            />
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-white hover:border-slate-400 transition-all group">
            <input
              type="checkbox"
              checked={defaultOptions.integrateHashtags}
              onChange={this.handleCheckboxChange}
              data-option-key="integrateHashtags"
              className="w-4 h-4 text-slate-900 rounded border-slate-300 focus:ring-slate-500"
            />
            <div>
              <span className="block text-sm font-medium text-slate-800">
                {SETTINGS_LABELS.INTEGRATE_HASHTAGS}
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                {SETTINGS_LABELS.HASHTAGS_SUBTITLE}
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-white hover:border-slate-400 transition-all group">
            <input
              type="checkbox"
              checked={defaultOptions.imageSuggestion}
              onChange={this.handleCheckboxChange}
              data-option-key="imageSuggestion"
              className="w-4 h-4 text-slate-900 rounded border-slate-300 focus:ring-slate-500"
            />
            <div>
              <span className="block text-sm font-medium text-slate-800">
                {SETTINGS_LABELS.IMAGE_SUGGESTION}
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                {SETTINGS_LABELS.IMAGE_SUBTITLE}
              </span>
            </div>
          </label>
        </div>
      </div>
    );

    if (this.props.isEmbedded) {
      return <div className="p-8">{content}</div>;
    }

    return (
      <div className="min-h-screen bg-neutral-50 p-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                AI Settings
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Configure AI content generation preferences.
              </p>
            </div>
          </div>
          {content}
        </div>
      </div>
    );
  }
}

export default AISettings;
