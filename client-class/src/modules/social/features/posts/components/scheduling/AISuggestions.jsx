/**
 * AI Suggestions Component
 *
 * Hiển thị các thời gian được AI đề xuất
 */
import React from "react";
import { format } from "date-fns";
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
            onClick={() => onSelect(new Date(rec.time))}
            className="w-full text-left p-2.5 bg-blue-50/50 hover:bg-blue-100 border border-blue-100/50 rounded-lg transition-all group"
          >
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-800">
                {format(new Date(rec.time), "EEE, MMM d, h:mm a")}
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
