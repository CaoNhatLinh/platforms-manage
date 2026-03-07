import React from "react";

import { HiTrash, HiVideoCamera } from "react-icons/hi2";

import MultiScheduleSection from "../../scheduling/MultiScheduleSection";

const MAX_CAPTION_LENGTH = 2200;
const BYTES_PER_MB = 1024 * 1024;

class ReelSettingsSidebar extends React.Component {
  render() {
    const {
      selectedReel,
      schedules,
      aiSuggestions,
      daysRange,
      spreadTimings,
      minScheduleTime,
      onDeleteReel,
      onTitleChange,
      onDescriptionChange,
      onScheduleOptionClick,
      onScheduledTimeChange,
      onSchedulesChange,
      onToggleAiSuggestion,
      onDaysRangeChange,
      onSpreadTimingsChange,
    } = this.props;

    if (!selectedReel) {
      return (
        <div className="w-72 xl:w-80 bg-surface border-l border-border flex flex-col z-30">
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/30">
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mb-4 shadow-sm border border-slate-100">
              <HiVideoCamera className="w-5 h-5 text-slate-200" />
            </div>
            <p className="text-xs font-medium text-slate-400 leading-loose">
              Select a reel
              <br />
              to edit details
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="w-72 xl:w-80 bg-surface border-l border-border flex flex-col z-30">
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <div className="p-5 pb-4 border-b border-border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center shadow-lg shadow-slate-100">
                  <HiVideoCamera className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 tracking-tight">
                    Reel Settings
                  </h3>
                  <p className="text-xs font-medium text-slate-400">
                    Metadata Editor
                  </p>
                </div>
              </div>
              <button
                onClick={onDeleteReel}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-600"
              >
                <HiTrash size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <div className="px-2 py-1 bg-slate-50 border border-slate-200/60 rounded-md text-xs font-semibold text-slate-500">
                {selectedReel.duration
                  ? `${Math.floor(selectedReel.duration)}s`
                  : "--"}{" "}
                Duration
              </div>
              <div className="px-2 py-1 bg-slate-50 border border-slate-200/60 rounded-md text-xs font-semibold text-slate-500">
                {((selectedReel.bytes || 0) / BYTES_PER_MB).toFixed(1)}{" "}
                MB
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6 pb-20">
            <section className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">
                Video Title
              </label>
              <input
                type="text"
                value={selectedReel.title}
                onChange={onTitleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm font-bold text-slate-900 placeholder-slate-300 focus:bg-white focus:border-blue-500 transition-all outline-none"
                placeholder="A catchy title..."
              />
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-400">
                  Caption
                </label>
                <span className="text-xs font-medium text-slate-300">
                  {selectedReel.description?.length || 0} / {MAX_CAPTION_LENGTH}
                </span>
              </div>
              <textarea
                value={selectedReel.description}
                onChange={onDescriptionChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm font-medium text-slate-900 placeholder-slate-300 focus:bg-white focus:border-blue-500 transition-all outline-none resize-none min-h-36"
                placeholder="Write a caption..."
              />
            </section>

            <div className="h-px bg-slate-50"></div>

            <section className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">
                Schedule
              </label>
              <div className="flex rounded-md bg-slate-100 p-1 gap-1">
                {["now", "schedule", "draft"].map((opt) => (
                  <button
                    key={opt}
                    data-option={opt}
                    onClick={onScheduleOptionClick}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${selectedReel.scheduleOption === opt ? "bg-white shadow-sm text-blue-600" : "text-slate-500"}`}
                  >
                    {opt.replace("_", " ")}
                  </button>
                ))}
              </div>

              {selectedReel.scheduleOption === "schedule" && (
                <input
                  type="datetime-local"
                  value={selectedReel.scheduledTime || ""}
                  min={minScheduleTime}
                  onChange={onScheduledTimeChange}
                  className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 outline-none shadow-sm mt-2"
                />
              )}
            </section>

            {selectedReel.scheduleOption === "schedule" && (
              <section className="space-y-4">
                <label className="text-xs font-semibold text-slate-400">
                  Schedule Times
                </label>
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
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ReelSettingsSidebar;
