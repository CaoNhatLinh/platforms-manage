import React, { Component } from "react";

import {
  HiAdjustmentsHorizontal,
  HiBars2,
  HiBars3BottomLeft,
  HiChevronRight,
  HiGlobeAlt,
  HiHashtag,
  HiPencil,
} from "react-icons/hi2";

import { AI_TONE_OPTIONS } from "../../../constants/ai.config";

const FLOATING_MENU_LANGUAGES = [
  "English", "Vietnamese", "Spanish", "Chinese", "Japanese",
];

class AIFloatingMenu extends Component {
  render() {
    const {
      isVisible,
      onRephrase,
      onShorten,
      onExpand,
      onHashtag,
      onSelectionAction,
    } = this.props;

    if (!isVisible) return null;

    return (
      <div className="absolute top-4 right-4 z-30 w-56 bg-white rounded-lg shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 overflow-visible">
        <button
          onClick={onRephrase}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors first:rounded-t-xl"
        >
          <HiPencil className="w-4 h-4 text-slate-600" />
          <span className="text-sm font-medium">Rephrase</span>
        </button>

        <div className="relative group/tone w-full">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors justify-between">
            <div className="flex items-center gap-3">
              <HiAdjustmentsHorizontal className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-medium">Change Tone</span>
            </div>
            <HiChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <div className="absolute right-full top-0 pr-2 w-40 hidden group-hover/tone:block z-50">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden py-1">
              {AI_TONE_OPTIONS.flatMap((g) => g.options).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onSelectionAction("tone", opt.value)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={onShorten}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <HiBars2 className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium">Shorten</span>
        </button>

        <button
          onClick={onExpand}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <HiBars3BottomLeft className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium">Expand</span>
        </button>

        <div className="my-1 border-t border-slate-100"></div>

        <div className="relative group/translate w-full">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors justify-between">
            <div className="flex items-center gap-3">
              <HiGlobeAlt className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-medium">Translate</span>
            </div>
            <HiChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <div className="absolute right-full top-0 pr-2 w-40 hidden group-hover/translate:block z-50">
            <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden max-h-60 overflow-y-auto py-1">
              {FLOATING_MENU_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  onClick={() => onSelectionAction("translate", lang)}
                  className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={onHashtag}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors last:rounded-b-xl"
        >
          <HiHashtag className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium">Generate Hashtag</span>
        </button>
      </div>
    );
  }
}

export default AIFloatingMenu;
