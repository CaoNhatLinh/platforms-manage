/**
 * EngagementBreakdownChart - Horizontal bar chart for likes/comments/shares/saves
 * Used in Instagram insights to show interaction breakdown
 */

import React, { Component } from "react";
import {
  HiHeart,
  HiChatBubbleLeft,
  HiShare,
  HiBookmark,
  HiArrowUturnLeft,
} from "react-icons/hi2";
import { formatNumber } from "@/shared/utils/formatters";

const ENGAGEMENT_METRICS = [
  { key: "likes", label: "Likes", icon: HiHeart, color: "#ec4899" },
  {
    key: "comments",
    label: "Comments",
    icon: HiChatBubbleLeft,
    color: "#3b82f6",
  },
  { key: "shares", label: "Shares", icon: HiShare, color: "#14b8a6" },
  { key: "saves", label: "Saves", icon: HiBookmark, color: "#10b981" },
  {
    key: "replies",
    label: "Replies",
    icon: HiArrowUturnLeft,
    color: "#f59e0b",
  },
];

class EngagementBreakdownChart extends Component {
  renderLoading() {
    const { className = "" } = this.props;
    return (
      <div className={`bg-white border-none py-6 ${className}`}>
        <div className="h-6 w-48 bg-slate-100 rounded animate-pulse mb-8"></div>
        <div className="space-y-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4 items-center">
              <div className="w-24 h-4 bg-slate-50 rounded animate-pulse" />
              <div className="flex-1 h-2 bg-slate-50 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  renderNoData() {
    const { title = "Engagement Breakdown", className = "" } = this.props;
    return (
      <div className={`bg-white border-none py-6 ${className}`}>
        <h3 className="text-lg font-bold text-slate-900 mb-4">{title}</h3>
        <div className="h-32 flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <span className="text-sm font-medium">
            No engagement data available
          </span>
        </div>
      </div>
    );
  }

  render() {
    const {
      data = {},
      title = "Engagement Breakdown",
      loading = false,
      className = "",
    } = this.props;

    // Loading state
    if (loading) {
      return this.renderLoading();
    }

    const values = ENGAGEMENT_METRICS.map((m) => ({
      ...m,
      value: data[m.key] || data.totals?.[m.key] || 0,
    }));

    const displayValues = values.filter((m) => m.value > 0);

    if (displayValues.length === 0) {
      return this.renderNoData();
    }

    const maxValue = Math.max(...displayValues.map((v) => v.value));
    const totalFromBackend =
      data.totalEngagement || data.engagement || data.total_interactions || 0;
    const summedTotal = values.reduce((sum, v) => sum + v.value, 0);
    const actualTotal = totalFromBackend > 0 ? totalFromBackend : summedTotal;

    return (
      <div className={`bg-white border-none py-6 ${className}`}>
        <h3 className="text-lg font-bold text-slate-900 mb-8 tracking-tight">
          {title}
        </h3>

        <div className="space-y-6">
          {displayValues.map((metric) => {
            const Icon = metric.icon;
            const percentage =
              maxValue > 0 ? (metric.value / maxValue) * 100 : 0;

            return (
              <div key={metric.key} className="flex items-center gap-4 group">
                <div className="flex items-center gap-2 w-28 text-slate-600 group-hover:text-slate-900 transition-colors">
                  <Icon className="w-4 h-4" style={{ color: metric.color }} />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    {metric.label}
                  </span>
                </div>
                <div className="flex-1 h-2 bg-slate-50 rounded-sm overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-1000 ease-out"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: metric.color,
                    }}
                  />
                </div>
                <span className="text-sm font-bold text-slate-900 w-16 text-right tabular-nums">
                  {formatNumber(metric.value)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-8 pt-6 border-t border-dashed border-slate-200 flex justify-between items-center">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Interactions
          </span>
          <span className="text-2xl font-bold text-slate-900 tracking-tight">
            {formatNumber(actualTotal)}
          </span>
        </div>
      </div>
    );
  }
}

export default EngagementBreakdownChart;
