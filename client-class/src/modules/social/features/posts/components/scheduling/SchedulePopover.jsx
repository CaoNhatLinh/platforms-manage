/**
 * Schedule Popover Component (SocialPilot Style)
 *
 * Modal wrapper for schedule UI with:
 * - "Schedule Post" header
 * - Help and close buttons
 * - Multi-schedule section
 * - Schedule button
 */
import React from "react";
import { HiXMark, HiQuestionMarkCircle } from "react-icons/hi2";
import MultiScheduleSection from "./MultiScheduleSection";

const SchedulePopover = ({
  // Multi-schedule props
  schedules = [],
  onSchedulesChange,
  aiSuggestions = [],
  onToggleAiSuggestion,
  daysRange = 1,
  onDaysRangeChange,
  spreadTimings = false,
  onSpreadTimingsChange,
  // Actions
  onClose,
  onSchedule,
  // Loading state
  isLoading = false,
}) => {
  // Check if any schedule is valid
  const hasValidSchedule =
    schedules.some((s) => s.date && s.time) ||
    aiSuggestions.some((s) => s.selected);

  return (
    <div className="absolute bottom-full left-0 mb-3 w-[700px] bg-white rounded-xl shadow-2xl border border-slate-200 animate-in fade-in slide-in-from-bottom-2 duration-200 z-[80]">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
        <h4 className="text-base font-semibold text-slate-900">
          Schedule Post
        </h4>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Help"
          >
            <HiQuestionMarkCircle size={18} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Close"
          >
            <HiXMark size={18} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <MultiScheduleSection
          schedules={schedules}
          onSchedulesChange={onSchedulesChange}
          aiSuggestions={aiSuggestions}
          onToggleAiSuggestion={onToggleAiSuggestion}
          daysRange={daysRange}
          onDaysRangeChange={onDaysRangeChange}
          spreadTimings={spreadTimings}
          onSpreadTimingsChange={onSpreadTimingsChange}
        />
      </div>

      {/* Footer */}
      <div className="flex justify-end px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">
        <button
          type="button"
          onClick={onSchedule}
          disabled={!hasValidSchedule || isLoading}
          className="px-5 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
        >
          {isLoading ? "Scheduling..." : "Schedule"}
        </button>
      </div>
    </div>
  );
};

export default SchedulePopover;
