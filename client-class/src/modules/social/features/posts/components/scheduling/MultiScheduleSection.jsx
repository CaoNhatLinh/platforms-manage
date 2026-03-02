/**
 * Multi-Schedule Section Component (SocialPilot Style)
 *
 * 2-column layout:
 * - Left: Date/Time inputs + "+ Add Schedule"
 * - Right: AI suggestions with checkbox list
 */
import React from "react";
import {
  HiPlus,
  HiTrash,
  HiSparkles,
  HiQuestionMarkCircle,
} from "react-icons/hi2";
import { addMinutes, format } from "date-fns";

const MultiScheduleSection = ({
  schedules = [],
  onSchedulesChange,
  aiSuggestions = [],
  onToggleAiSuggestion,
  daysRange = 1,
  onDaysRangeChange,
  spreadTimings = false,
  onSpreadTimingsChange,
}) => {
  const minDate = addMinutes(new Date(), 15);
  const minDateString = format(minDate, "yyyy-MM-dd");

  const handleAddSchedule = () => {
    const newId = `schedule_${Date.now()}`;
    onSchedulesChange([...schedules, { id: newId, date: "", time: "" }]);
  };

  const handleUpdateSchedule = (id, field, value) => {
    onSchedulesChange(
      schedules.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    );
  };

  const handleRemoveSchedule = (id) => {
    onSchedulesChange(schedules.filter((s) => s.id !== id));
  };

  const formatSuggestionDate = (datetime) => {
    try {
      return format(new Date(datetime), "EEE MMM dd, yyyy hh:mm a");
    } catch {
      return datetime;
    }
  };

  return (
    <div className="space-y-4">
      {/* 2-Column Layout */}
      <div className="grid grid-cols-2 gap-6">
        {/* LEFT COLUMN - Date/Time Input */}
        <div className="space-y-3">
          {/* Column Header */}
          <div className="grid grid-cols-2 gap-3 h-8 flex items-center">
            <span className="text-xs font-semibold text-slate-600">Date</span>
            <span className="text-xs font-semibold text-slate-600">Time</span>
          </div>

          {/* Schedule Entries */}
          {schedules.length === 0 ? (
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                min={minDateString}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
                placeholder="Select date"
              />
              <input
                type="time"
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
              />
            </div>
          ) : (
            <div className="space-y-2">
              {schedules.map((schedule) => (
                <div key={schedule.id} className="flex items-center gap-2">
                  <input
                    type="date"
                    min={minDateString}
                    value={schedule.date || ""}
                    onChange={(e) =>
                      handleUpdateSchedule(schedule.id, "date", e.target.value)
                    }
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 cursor-pointer"
                  />
                  <input
                    type="time"
                    value={schedule.time || ""}
                    onChange={(e) =>
                      handleUpdateSchedule(schedule.id, "time", e.target.value)
                    }
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 cursor-pointer"
                  />
                  {schedules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSchedule(schedule.id)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <HiTrash size={16} />
                    </button>
                  )}
                  {/* Spacer for single item alignment */}
                  {schedules.length <= 1 && <div className="w-8" />}
                </div>
              ))}
            </div>
          )}

          {/* Add Schedule Button */}
          <button
            type="button"
            onClick={handleAddSchedule}
            className="flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg w-full justify-center"
          >
            <HiPlus size={16} />
            Add Schedule
          </button>
        </div>

        {/* RIGHT COLUMN - Suggestions */}
        <div className="space-y-4 h-full flex flex-col">
          {/* Header with Dropdown */}
          <div className="flex items-center justify-between h-8 shrink-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <HiSparkles size={16} className="text-slate-900" />
              AI Suggested Time
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={() =>
                  daysRange > 1 && onDaysRangeChange(daysRange - 1)
                }
                disabled={daysRange <= 1}
                className="w-6 h-7 flex items-center justify-center border border-r-0 border-slate-200 rounded-l-md text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                -
              </button>
              <input
                type="number"
                min={1}
                max={30}
                value={daysRange}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0;
                  if (val >= 1 && val <= 30) onDaysRangeChange(val);
                }}
                className="w-10 h-7 text-center text-xs font-medium border-y border-slate-200 focus:outline-none text-slate-700"
              />
              <button
                type="button"
                onClick={() =>
                  daysRange < 30 && onDaysRangeChange(daysRange + 1)
                }
                disabled={daysRange >= 30}
                className="w-6 h-7 flex items-center justify-center border border-l-0 border-slate-200 rounded-r-md text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                +
              </button>
              <span className="text-xs text-slate-500 ml-1.5">Days</span>
            </div>
          </div>

          {/* AI Time Slots */}
          <div className="space-y-1.5 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar flex-1">
            {aiSuggestions.length > 0 ? (
              aiSuggestions.map((suggestion, idx) => (
                <label
                  key={`${suggestion.datetime}-${idx}`}
                  className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-colors border ${
                    suggestion.selected
                      ? "bg-slate-100 border-slate-300"
                      : "hover:bg-slate-50 border-transparent hover:border-slate-200"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={suggestion.selected || false}
                    onChange={() => onToggleAiSuggestion(idx)}
                    className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500 shrink-0"
                  />
                  <span
                    className={`text-sm ${suggestion.selected ? "text-slate-900 font-bold" : "text-slate-600"}`}
                  >
                    {formatSuggestionDate(suggestion.datetime)}
                  </span>
                </label>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 py-8 text-center bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                <HiSparkles className="w-8 h-8 mb-2 opacity-50" />
                <span className="text-xs">No suggestions yet</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Spread Timings Toggle */}
      {onSpreadTimingsChange && (
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={spreadTimings}
              onChange={(e) => onSpreadTimingsChange(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-slate-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
          </label>
          <span className="text-sm text-slate-600">
            Spread out timings for each date across accounts
          </span>
          <button
            type="button"
            className="text-slate-400 hover:text-slate-600 focus:outline-none cursor-help"
            title="Khi bật tính năng này, hệ thống sẽ tự động dời thời gian đăng bài cho mỗi tài khoản lệch nhau vài phút. Điều này giúp tránh việc các tài khoản bị đánh dấu là spam khi đăng nội dung giống hệt nhau cùng một lúc."
          >
            <HiQuestionMarkCircle size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default MultiScheduleSection;
