import React, { Component } from "react";

import {
  HiArrowPath,
  HiCheckCircle,
  HiChevronDown,
  HiCog6Tooth,
  HiGlobeAlt,
  HiSparkles,
} from "react-icons/hi2";

import {
  AI_CTA_OPTIONS,
  AI_EMOJI_OPTIONS,
  AI_LENGTH_OPTIONS,
  AI_TONE_OPTIONS,
} from "../../../constants/ai.config";
import { cn } from "../../../utils/uiUtils";

const TRANSLATION_LANGUAGES = [
  "English", "Vietnamese", "Spanish", "French", "German",
  "Italian", "Chinese", "Japanese", "Korean",
];

class AIOptionsToolbar extends Component {
  render() {
    const {
      options,
      isEnhancing,
      hasEnhancedText,
      onOptionChange,
      onLengthOptionClick,
      onTranslateClick,
      onEnhanceClick,
    } = this.props;

    return (
      <div className="h-16 bg-white border-b border-slate-200 flex items-center px-4 md:px-6 gap-2 shrink-0 z-20">
        <div className="relative group">
          <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
            <span className="opacity-50 uppercase tracking-wider text-[10px]">
              Tone
            </span>
            <span className="capitalize text-slate-900">{options.tone}</span>
            <HiChevronDown className="text-slate-400 w-3 h-3 group-hover:text-slate-600" />
          </button>
          <div className="absolute top-full left-0 pt-2 w-48 hidden group-hover:block z-50 animate-in fade-in zoom-in-95">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-1.5">
              {AI_TONE_OPTIONS.map((group) => (
                <div key={group.group} className="mb-1 last:mb-0">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {group.group}
                  </div>
                  {group.options.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => onOptionChange("tone", opt.value)}
                      className={cn(
                        "w-full text-left px-2 py-1.5 text-xs rounded-md transition-colors",
                        options.tone === opt.value
                          ? "bg-slate-100 text-slate-900 font-bold"
                          : "text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative group">
          <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
            <span className="opacity-50 uppercase tracking-wider text-[10px]">
              Length
            </span>
            <span className="capitalize text-slate-900">
              {options.length}
            </span>
            <HiChevronDown className="text-slate-400 w-3 h-3 group-hover:text-slate-600" />
          </button>
          <div className="absolute top-full left-0 pt-2 w-32 hidden group-hover:block z-50 animate-in fade-in zoom-in-95">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-1.5">
              {AI_LENGTH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  data-value={opt.value}
                  onClick={onLengthOptionClick}
                  className={cn(
                    "w-full text-left px-2 py-1.5 text-xs rounded-md transition-colors",
                    options.length === opt.value
                      ? "bg-slate-100 text-slate-900 font-bold"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative group">
          <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
            <HiGlobeAlt className="w-3.5 h-3.5" />
            <span>Translate</span>
            <HiChevronDown className="w-3 h-3 opacity-50" />
          </button>
          <div className="absolute top-full left-0 pt-2 w-40 hidden group-hover:block z-50">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden">
              <div className="max-h-60 overflow-y-auto p-1.5">
                {TRANSLATION_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    data-lang={lang}
                    onClick={onTranslateClick}
                    className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-md transition-colors font-medium"
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="relative group">
          <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
            <HiCog6Tooth className="w-3.5 h-3.5" />
            <span>Settings</span>
            <HiChevronDown className="w-3 h-3 opacity-50" />
          </button>
          <div className="absolute top-full left-0 pt-2 w-64 hidden group-hover:block z-50">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-3 flex flex-col gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  Emoji Level
                </label>
                <div className="flex flex-col gap-1">
                  {AI_EMOJI_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => onOptionChange("emoji", opt.value)}
                      className={cn(
                        "flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors text-left",
                        options.emoji === opt.value
                          ? "bg-slate-100 text-slate-900 font-bold"
                          : "text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <span>{opt.label}</span>
                      {options.emoji === opt.value && (
                        <HiCheckCircle className="w-3.5 h-3.5 text-slate-900" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-px bg-slate-100"></div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                  CTA Style
                </label>
                <div className="flex flex-col gap-1">
                  {AI_CTA_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => onOptionChange("cta", opt.value)}
                      className={cn(
                        "flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors text-left",
                        options.cta === opt.value
                          ? "bg-slate-100 text-slate-900 font-bold"
                          : "text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <span>{opt.label}</span>
                      {options.cta === opt.value && (
                        <HiCheckCircle className="w-3.5 h-3.5 text-slate-900" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-px bg-slate-100"></div>
              <div className="space-y-2">
                <label className="flex items-center justify-between cursor-pointer group/toggle">
                  <span className="text-xs text-slate-700 font-medium group-hover/toggle:text-slate-900">
                    Integrate Hashtags
                  </span>
                  <input
                    type="checkbox"
                    checked={options.hashtag || false}
                    onChange={(e) =>
                      onOptionChange("hashtag", e.target.checked)
                    }
                    className="accent-black w-3.5 h-3.5 rounded border-slate-300 focus:ring-slate-500"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer group/toggle">
                  <span className="text-xs text-slate-700 font-medium group-hover/toggle:text-slate-900">
                    Suggest Image Prompt
                  </span>
                  <input
                    type="checkbox"
                    checked={options.suggestImage || false}
                    onChange={(e) =>
                      onOptionChange("suggestImage", e.target.checked)
                    }
                    className="accent-black w-3.5 h-3.5 rounded border-slate-300 focus:ring-slate-500"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1"></div>
        <button
          onClick={onEnhanceClick}
          disabled={isEnhancing}
          className={cn(
            "px-4 py-2 rounded-md text-xs font-bold shadow-md transition-all flex items-center gap-2 transform active:scale-95",
            hasEnhancedText
              ? "bg-white text-slate-700 border border-slate-200 hover:border-slate-400 hover:text-slate-900"
              : "bg-black text-white hover:bg-slate-800 hover:shadow-lg",
          )}
        >
          {isEnhancing ? (
            <HiArrowPath className="animate-spin w-3.5 h-3.5" />
          ) : (
            <HiSparkles
              className={cn(
                "w-3.5 h-3.5",
                hasEnhancedText ? "text-slate-900" : "text-white",
              )}
            />
          )}
          {isEnhancing
            ? "Working..."
            : hasEnhancedText
              ? "Regenerate"
              : "Magic Enhance"}
        </button>
      </div>
    );
  }
}

export default AIOptionsToolbar;
