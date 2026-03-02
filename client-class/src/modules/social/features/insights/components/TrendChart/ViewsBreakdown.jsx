import React, { Component } from "react";
import {
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiMinus,
} from "react-icons/hi2";
import { formatNumber, formatTrend } from "@/shared/utils/formatters";

class ViewsBreakdown extends Component {
  static defaultProps = {
    dateRange: "",
    items: [],
    loading: false,
    className: "",
  };

  getTrendIcon(trendData) {
    if (!trendData) return HiMinus;
    if (trendData.direction === "up") return HiArrowTrendingUp;
    if (trendData.direction === "down") return HiArrowTrendingDown;
    return HiMinus;
  }

  getTrendColor(trendData) {
    if (!trendData) return "text-slate-400";
    if (trendData.direction === "up") return "text-green-600";
    if (trendData.direction === "down") return "text-red-600";
    return "text-slate-400";
  }

  render() {
    const { dateRange, items, loading, className } = this.props;

    if (loading) {
      return (
        <div
          className={`bg-slate-50 border border-slate-300 rounded-lg p-4 ${className}`}
        >
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 rounded w-24" />
            <div className="h-6 bg-slate-200 rounded w-32" />
            <div className="h-4 bg-slate-100 rounded w-28" />
          </div>
        </div>
      );
    }

    return (
      <div
        className={`bg-slate-50 border border-slate-300 rounded-lg p-4 ${className}`}
      >
        <h4 className="text-sm font-semibold text-slate-800 mb-1">
          Views breakdown
        </h4>
        {dateRange && (
          <p className="text-xs text-slate-500 mb-4">{dateRange}</p>
        )}
        <div className="space-y-3">
          {items.map((item, index) => {
            const trendData =
              item.trend !== undefined ? formatTrend(item.trend) : null;
            const TrendIcon = this.getTrendIcon(trendData);
            const trendColor = this.getTrendColor(trendData);

            return (
              <div key={index} className="flex items-baseline gap-2">
                <div className="flex-1">
                  <span className="text-sm text-slate-600">{item.label}</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-semibold text-slate-800">
                    {formatNumber(item.value)}
                  </span>
                  {trendData && (
                    <span
                      className={`ml-2 text-xs ${trendColor} inline-flex items-center gap-0.5`}
                    >
                      <TrendIcon className="w-3 h-3" />
                      {trendData.text}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
}

export default ViewsBreakdown;
