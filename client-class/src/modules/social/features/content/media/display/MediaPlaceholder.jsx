import React from "react";

import { HiPhoto } from "react-icons/hi2";

const ICON_SIZE_DARK = 60;
const ICON_SIZE_LIGHT = 80;

const MediaPlaceholder = ({ dark = false, className = "" }) => (
  <div
    className={`w-full h-full flex items-center justify-center flex-col gap-2 ${
      dark
        ? "bg-slate-900 text-slate-700"
        : "bg-slate-50 border border-slate-200 text-slate-200"
    } ${className}`}
  >
    <div className={dark ? "text-slate-700" : "text-slate-200"}>
      <HiPhoto size={dark ? ICON_SIZE_DARK : ICON_SIZE_LIGHT} strokeWidth={1} />
    </div>
    {dark && (
      <span className="text-slate-600 text-sm font-medium">
        No media selected
      </span>
    )}
  </div>
);

export default MediaPlaceholder;
