import React from "react";

import {
  addDays,
  addHours,
  format,
  nextMonday,
  nextSaturday,
  setHours,
  setMinutes,
  startOfDay,
} from "date-fns";
import { toast } from "react-hot-toast";

import { formatForDatetimeInput } from "../../../utils/dateUtils";

const QUICK_TIMES = [
  { id: "hour1", label: "In 1 hour", getTime: () => addHours(new Date(), 1) },
  { id: "hour3", label: "In 3 hours", getTime: () => addHours(new Date(), 3) },
  {
    id: "tomorrow9",
    label: "Tomorrow 9 AM",
    getTime: () =>
      setMinutes(setHours(addDays(startOfDay(new Date()), 1), 9), 0),
  },
  {
    id: "weekend",
    label: "This weekend",
    getTime: () => setMinutes(setHours(nextSaturday(new Date()), 10), 0),
  },
  {
    id: "nextMonday",
    label: "Next Monday",
    getTime: () => setMinutes(setHours(nextMonday(new Date()), 9), 0),
  },
];

const QuickTimeButtons = ({ onSelect }) => {
  const handleSelect = (qt) => {
    const time = qt.getTime();
    onSelect(formatForDatetimeInput(time));
    toast.success(`Scheduled for ${format(time, DATE_FORMATS.SHORT_DATETIME)}`);
  };

  const handleQuickTimeClick = (e) => {
    const id = e.currentTarget.dataset.id;
    const qt = QUICK_TIMES.find((q) => q.id === id);
    if (qt) handleSelect(qt);
  };

  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
        Quick Select
      </label>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TIMES.map((qt) => (
          <button
            key={qt.id}
            type="button"
            data-id={qt.id}
            onClick={handleQuickTimeClick}
            className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-600 rounded-md transition-colors"
          >
            {qt.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickTimeButtons;
