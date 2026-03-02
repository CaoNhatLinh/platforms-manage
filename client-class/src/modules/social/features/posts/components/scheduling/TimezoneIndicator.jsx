/**
 * Timezone Indicator Component
 *
 * Hiển thị timezone hiện tại của browser
 */
import React from "react";
import { HiGlobeAlt } from "react-icons/hi2";

const TimezoneIndicator = () => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-400">
      <HiGlobeAlt size={12} />
      <span>Timezone: {timezone}</span>
    </div>
  );
};

export default TimezoneIndicator;
