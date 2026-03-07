import React from "react";
import { format, addMinutes } from "date-fns";
import { DATE_FORMATS } from "../../../../constants/dateFormats";
import {
  HiCalendarDays,
  HiPlus,
  HiTrash,
} from "react-icons/hi2";

const GroupScheduleSection = ({ scheduleTimes, onAddTime, onRemoveTime, onUpdateTime }) => (
  <div>
    <div className="flex items-center justify-between mb-2">
      <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
        <HiCalendarDays className="text-blue-500" />
        Schedule Times ({scheduleTimes.length})
      </label>
      <button
        onClick={onAddTime}
        className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-md"
      >
        <HiPlus size={14} />
        Add Time
      </button>
    </div>
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {scheduleTimes.map((time, index) => (
        <div key={time.id} className="flex items-center gap-2">
          <span className="w-6 text-xs text-slate-400 text-center">
            {index + 1}.
          </span>
          <input
            type="datetime-local"
            data-time-id={time.id}
            value={format(time.value, DATE_FORMATS.ISO_DATETIME_LOCAL)}
            onChange={onUpdateTime}
            min={format(
              addMinutes(new Date(), 10),
              DATE_FORMATS.ISO_DATETIME_LOCAL,
            )}
            className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            data-time-id={time.id}
            onClick={onRemoveTime}
            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md"
          >
            <HiTrash size={14} />
          </button>
        </div>
      ))}
    </div>
  </div>
);

export default GroupScheduleSection;
