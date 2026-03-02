import React, { Component } from "react";
import {
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiMinus,
} from "react-icons/hi2";
import { formatTrend } from "@/shared/utils/formatters";

/**
 * FormatColumn - Single column trong ContentFormatsChart
 * Hiển thị horizontal bar chart với trend
 * Class Component
 */
class FormatColumn extends Component {
  static defaultProps = {
    title: "",
    subtitle: null,
    trend: null,
    periodLabel: null,
    items: [],
    maxValue: null,
    className: "",
  };

  /**
   * Get trend icon component
   */
  getTrendIcon(trendData) {
    if (!trendData) return HiMinus;
    if (trendData.direction === "up") return HiArrowTrendingUp;
    if (trendData.direction === "down") return HiArrowTrendingDown;
    return HiMinus;
  }

  render() {
    const { title, subtitle, trend, periodLabel, items, maxValue, className } =
      this.props;

    const calculatedMax = maxValue || Math.max(...items.map((i) => i.value), 1);
    const trendData =
      trend !== undefined && trend !== null ? formatTrend(trend) : null;
    const TrendIcon = this.getTrendIcon(trendData);

    return (
      <div className={`flex-1 min-w-[200px] ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-bold text-slate-800">{title}</h4>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {trendData ? (
          <div className="flex items-center gap-2 mb-4 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <span
              className={`flex items-center gap-1 text-xs font-bold ${trendData.direction === "up" ? "text-emerald-600" : trendData.direction === "down" ? "text-rose-600" : "text-slate-500"}`}
            >
              <TrendIcon className="w-3.5 h-3.5" />
              {trendData.text}
            </span>
            <span className="text-xs text-slate-400 font-medium ml-auto">
              vs. {periodLabel || "last period"}
            </span>
          </div>
        ) : (
          <div className="mb-4 h-[38px]" /> /* Spacer to match height */
        )}

        <div className="space-y-4">
          {items.map((item, index) => (
            <div key={index} className="group">
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                  {item.label}
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {item.value}
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min((item.value / calculatedMax) * 100, 100)}%`,
                    backgroundColor: item.color || "#3b82f6",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
}

export default FormatColumn;
