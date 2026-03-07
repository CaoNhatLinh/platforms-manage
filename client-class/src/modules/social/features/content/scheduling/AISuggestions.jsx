import React from "react";

import { format } from "date-fns";
import { DATE_FORMATS } from '../../../constants/dateFormats';
import { HiSparkles } from "react-icons/hi2";

const AISuggestions = ({ recommendations = [], onSelect }) => {
  if (!recommendations.length) {
    return (
      <div className="pt-2">
        <label className="block text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <HiSparkles size={12} />
          AI Recommended Times
        </label>
        <p className="text-xs text-slate-400 italic">
          Loading recommendations...
        </p>
      </div>
    );
  }

  const handleTimeClick = (e) => {
    const time = e.currentTarget.dataset.time;
    onSelect(new Date(time));
  };

  return (
    <div className="pt-2">
      <label className="block text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <HiSparkles size={12} />
        AI Recommended Times
      </label>
      <div className="space-y-2 max-h-[140px] overflow-y-auto">
        {recommendations.map((rec, idx) => (
          <button
            key={idx}
            type="button"
            data-time={rec.time}
            onClick={handleTimeClick}
            className="w-full text-left p-2.5 bg-blue-50/50 hover:bg-blue-100 border border-blue-100/50 rounded-lg transition-all group"
          >
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-800">
                {format(new Date(rec.time), DATE_FORMATS.WEEKDAY_SHORT_DATETIME)}
              </span>
              <span className="text-[9px] font-bold text-blue-600 bg-white px-1.5 py-0.5 rounded-full shadow-sm">
                {rec.label}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {rec.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default AISuggestions;
