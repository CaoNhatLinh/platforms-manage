/**
 * Quick Time Buttons Component
 *
 * Quick time buttons for popular scheduling times
 *
 * Performance Note:
 * - Date calculations via getTime() only execute when user clicks button
 * - Does not impact render performance because it does not run in render cycle
 */
import React from "react";
import {
  format,
  addHours,
  addDays,
  setHours,
  setMinutes,
  startOfDay,
  nextSaturday,
  nextMonday,
} from "date-fns";
import { toast } from "react-hot-toast";
import { formatForDatetimeInput } from "@/shared/utils/dateUtils";

// Quick Time Options definition
// getTime() functions only execute on button click, not on every render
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
    // Use formatForDatetimeInput for correct local timezone
    onSelect(formatForDatetimeInput(time));
    toast.success(`Scheduled for ${format(time, "MMM d, h:mm a")}`);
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
            onClick={() => handleSelect(qt)}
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
