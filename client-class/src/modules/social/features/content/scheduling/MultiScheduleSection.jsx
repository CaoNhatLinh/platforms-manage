import React from "react";

import { addMinutes, format } from "date-fns";
import { DATE_FORMATS } from '../../../constants/dateFormats';
import {
  HiPlus,
  HiQuestionMarkCircle,
  HiSparkles,
  HiTrash,
} from "react-icons/hi2";

const MIN_SCHEDULE_OFFSET_MINUTES = 15;
const MIN_DAYS_RANGE = 1;
const MAX_DAYS_RANGE = 30;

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
  const minDate = addMinutes(new Date(), MIN_SCHEDULE_OFFSET_MINUTES);
  const minDateString = format(minDate, DATE_FORMATS.ISO_DATE);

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

  const handleScheduleDateChange = (e) => {
    const id = e.currentTarget.dataset.scheduleId;
    handleUpdateSchedule(id, "date", e.target.value);
  };

  const handleScheduleTimeChange = (e) => {
    const id = e.currentTarget.dataset.scheduleId;
    handleUpdateSchedule(id, "time", e.target.value);
  };

  const handleScheduleRemoveClick = (e) => {
    const id = e.currentTarget.dataset.scheduleId;
    handleRemoveSchedule(id);
  };

  const handleDecrementDaysRange = () => {
    if (daysRange > 1) onDaysRangeChange(daysRange - 1);
  };

  const handleIncrementDaysRange = () => {
    if (daysRange < MAX_DAYS_RANGE) onDaysRangeChange(daysRange + 1);
  };

  const handleDaysRangeInputChange = (e) => {
    const val = parseInt(e.target.value) || 0;
    if (val >= MIN_DAYS_RANGE && val <= MAX_DAYS_RANGE) onDaysRangeChange(val);
  };

  const handleToggleAiSuggestionFromData = (e) => {
    const idx = parseInt(e.currentTarget.dataset.index, 10);
    onToggleAiSuggestion(idx);
  };

  const handleSpreadTimingsChange = (e) => {
    onSpreadTimingsChange(e.target.checked);
  };

  const formatSuggestionDate = (datetime) => {
    try {
      return format(new Date(datetime), DATE_FORMATS.FULL_DATETIME_12H);
    } catch {
      return datetime;
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 h-8 flex items-center">
            <span className="text-xs font-semibold text-slate-600">Date</span>
            <span className="text-xs font-semibold text-slate-600">Time</span>
          </div>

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
                    data-schedule-id={schedule.id}
                    onChange={handleScheduleDateChange}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 cursor-pointer"
                  />
                  <input
                    type="time"
                    value={schedule.time || ""}
                    data-schedule-id={schedule.id}
                    onChange={handleScheduleTimeChange}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 cursor-pointer"
                  />
                  {schedules.length > 1 && (
                    <button
                      type="button"
                      data-schedule-id={schedule.id}
                      onClick={handleScheduleRemoveClick}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <HiTrash size={16} />
                    </button>
                  )}
                  {schedules.length <= 1 && <div className="w-8" />}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleAddSchedule}
            className="flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg w-full justify-center"
          >
            <HiPlus size={16} />
            Add Schedule
          </button>
        </div>

        <div className="space-y-4 h-full flex flex-col">
          <div className="flex items-center justify-between h-8 shrink-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <HiSparkles size={16} className="text-slate-900" />
              AI Suggested Time
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={handleDecrementDaysRange}
                disabled={daysRange <= 1}
                className="w-6 h-7 flex items-center justify-center border border-r-0 border-slate-200 rounded-l-md text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                -
              </button>
              <input
                type="number"
                min={MIN_DAYS_RANGE}
                max={MAX_DAYS_RANGE}
                value={daysRange}
                onChange={handleDaysRangeInputChange}
                className="w-10 h-7 text-center text-xs font-medium border-y border-slate-200 focus:outline-none text-slate-700"
              />
              <button
                type="button"
                onClick={handleIncrementDaysRange}
                disabled={daysRange >= MAX_DAYS_RANGE}
                className="w-6 h-7 flex items-center justify-center border border-l-0 border-slate-200 rounded-r-md text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                +
              </button>
              <span className="text-xs text-slate-500 ml-1.5">Days</span>
            </div>
          </div>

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
                    data-index={idx}
                    onChange={handleToggleAiSuggestionFromData}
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

      {onSpreadTimingsChange && (
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={spreadTimings}
              onChange={handleSpreadTimingsChange}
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
            title="When enabled, the system will automatically stagger posting times for each account by a few minutes to avoid spam detection."
          >
            <HiQuestionMarkCircle size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default MultiScheduleSection;
