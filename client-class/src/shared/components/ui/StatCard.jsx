import React from "react";

/**
 * StatCard - Modern metric card component
 * @param {string} title - Card title
 * @param {string|number} value - Main value to display
 * @param {ReactNode} icon - Icon component
 * @param {string} trend - Trend text (e.g., "+12% from last month")
 * @param {string} trendType - 'up' | 'down' | 'neutral'
 * @param {string} iconBgGradient - Tailwind gradient classes for icon background
 * @param {string} iconColor - Icon color class
 */
const StatCard = ({
  title,
  value,
  icon,
  trend,
  trendType = "neutral",
  iconBgGradient = "from-blue-50 to-blue-100",
  iconColor = "text-blue-600",
}) => {
  const trendColors = {
    up: "text-green-600 bg-green-50",
    down: "text-red-600 bg-red-50",
    neutral: "text-slate-600 bg-slate-50",
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200/60 p-5 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm text-slate-500 mb-1">{title}</p>
          <p className="text-2xl font-semibold text-slate-800 mb-2">{value}</p>
          {trend && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${trendColors[trendType]}`}
            >
              {trendType === "up" && "↑"}
              {trendType === "down" && "↓"}
              {trend}
            </span>
          )}
        </div>
        <div
          className={`bg-gradient-to-br ${iconBgGradient} p-3 rounded-md ${iconColor}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
