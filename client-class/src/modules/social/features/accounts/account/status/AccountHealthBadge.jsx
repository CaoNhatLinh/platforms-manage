import React from "react";

const BADGE_CONFIGS = {
  healthy: {
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    label: "Healthy",
    dotClassName: "bg-emerald-500 ring-emerald-200",
  },
  warning: {
    className: "bg-amber-50 text-amber-700 border-amber-200/60",
    label: "Warning",
    dotClassName: "bg-amber-500 ring-amber-200",
  },
  error: {
    className: "bg-red-50 text-red-700 border-red-200/60",
    label: "Error",
    dotClassName: "bg-red-500 ring-red-200",
  },
  disconnected: {
    className: "bg-slate-50 text-slate-700 border-slate-200/60",
    label: "Disconnected",
    dotClassName: "bg-slate-400 ring-slate-200",
  },
};

const SIZE_CLASSES = {
  sm: { badge: "px-2 py-0.5 text-xs", dot: "w-1 h-1" },
  md: { badge: "px-2.5 py-1 text-xs", dot: "w-1.5 h-1.5" },
};

const getBadgeConfig = (status) => BADGE_CONFIGS[status] || BADGE_CONFIGS.disconnected;

const AccountHealthBadge = ({ status, size = "md", showIcon = true, showLabel = true }) => {
  const config = getBadgeConfig(status);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${sizeClass.badge} rounded-full font-bold border shadow-sm ${config.className}`}
    >
      {showIcon && (
        <span className={`${sizeClass.dot} rounded-full ring-2 ${config.dotClassName}`} />
      )}
      {showLabel && <span>{config.label}</span>}
    </span>
  );
};

export default AccountHealthBadge;
