import React, { Component } from "react";
import { HiArrowUp, HiArrowDown, HiMinus } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";
import { formatNumber, formatWatchTime } from "@/shared/utils/formatters";
import { shallowEqual } from "@/shared/utils/memoization";

/**
 * MetricCard - Swiss Style / Minimalist
 *
 * Design Philosophy:
 * - Content over chrome (no heavy borders/shadows)
 * - Typography hierarchy (Value >> Label)
 * - High contrast active states
 */
class MetricCard extends Component {
  shouldComponentUpdate(nextProps, nextState) {
    return (
      !shallowEqual(this.props, nextProps) ||
      !shallowEqual(this.state, nextState)
    );
  }
  formatValue(value, format) {
    if (value === null || value === undefined) return "-";

    if (format === "currency") {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(value);
    }
    if (format === "percent") {
      return `${value}%`;
    }
    if (format === "time" || format === "duration") {
      return formatWatchTime(value * 1000, true); // Convert seconds to milliseconds and use compact format
    }

    return formatNumber(value);
  }

  renderTrend(trend) {
    if (trend === null || trend === undefined) return null;

    const isPositive = trend > 0;
    const isNegative = trend < 0;
    const isNeutral = trend === 0;

    return (
      <div
        className={cn(
          "flex items-center gap-0.5 text-xs font-medium tracking-wide",
          isPositive && "text-emerald-600",
          isNegative && "text-rose-600",
          isNeutral && "text-slate-400",
        )}
      >
        {isPositive ? (
          <HiArrowUp size={10} strokeWidth={1} />
        ) : isNegative ? (
          <HiArrowDown size={10} strokeWidth={1} />
        ) : (
          <HiMinus size={10} />
        )}
        <span>{Math.abs(trend)}%</span>
      </div>
    );
  }

  render() {
    const {
      label,
      value,
      trend,
      format,
      selected,
      onClick,
      loading,
      className,
    } = this.props;

    if (loading) {
      return (
        <div
          className={cn(
            "flex flex-col gap-3 p-4 rounded-lg bg-white border border-slate-100",
            className,
          )}
        >
          <div className="h-3 w-1/2 bg-slate-100 rounded animate-pulse" />
          <div className="h-8 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      );
    }

    return (
      <button
        onClick={onClick}
        type="button"
        className={cn(
          "relative flex flex-col items-start text-left w-full p-5 lg:p-6 transition-all duration-200 group rounded-xl",
          // Active State: Subtly different background, distinctive border
          selected
            ? "bg-slate-50 ring-1 ring-slate-900 border-transparent shadow-sm z-10"
            : "bg-white border border-slate-100 hover:border-slate-300 hover:shadow-sm",
          !onClick && "cursor-default hover:border-slate-100 hover:shadow-none",
          className,
        )}
      >
        {/* Meta Row: Label & Trend */}
        <div className="w-full flex items-center justify-between mb-3 opacity-90">
          <span
            className={cn(
              "text-xs font-semibold tracking-wider uppercase",
              selected
                ? "text-slate-900"
                : "text-slate-500 group-hover:text-slate-700",
            )}
          >
            {label}
          </span>
          {this.renderTrend(trend)}
        </div>

        {/* Value - The 'Hero' */}
        <div
          className={cn(
            "text-3xl lg:text-4xl font-bold tracking-tight",
            selected ? "text-slate-900" : "text-slate-900",
          )}
        >
          {this.formatValue(value, format)}
        </div>
      </button>
    );
  }
}

export default MetricCard;
