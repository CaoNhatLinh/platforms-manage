import React, { Component } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber } from "@/shared/utils/formatters";

const COLORS = {
  follower: "#8b5cf6", // Purple - Followers
  non_follower: "#3b82f6", // Blue - Non-followers
  POST: "#3b82f6", // Blue - Posts
  REELS: "#ec4899", // Pink - Reels
  STORY: "#8b5cf6", // Purple - Stories
  AD: "#f59e0b", // Amber - Ads
  other: "#6b7280", // Gray - Others
};

// Helper: Format breakdown dimension labels
const formatBreakdownLabel = (dimension) => {
  const labels = {
    follower: "Followers",
    non_follower: "Non-followers",
    POST: "Posts",
    REELS: "Reels",
    STORY: "Stories",
    AD: "Ads",
  };
  return labels[dimension] || dimension;
};

class InstagramBreakdownChart extends Component {
  renderLoading() {
    const { className = "" } = this.props;
    return (
      <div className={`bg-white rounded-sm p-6 ${className}`}>
        <div className="h-6 w-32 bg-slate-200 rounded animate-pulse mb-4"></div>
        <div className="h-48 bg-slate-100 rounded animate-pulse"></div>
      </div>
    );
  }

  renderNoData() {
    const { title = "Breakdown", className = "" } = this.props;
    return (
      <div className={`bg-white rounded-sm p-6 ${className}`}>
        <h3 className="text-lg font-semibold text-slate-800 mb-4">{title}</h3>
        <div className="h-48 flex items-center justify-center text-slate-400">
          No breakdown data available
        </div>
      </div>
    );
  }

  renderCustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-xl border border-slate-800">
          <div className="font-semibold mb-0.5">{data.name}</div>
          <div className="text-slate-300">
            {formatNumber(data.value)} (
            {((data.payload.percent || 0) * 100).toFixed(0)}%)
          </div>
        </div>
      );
    }
    return null;
  };

  render() {
    const {
      title = "Breakdown",
      data = [],
      type = "follower_type",
      loading = false,
      className = "",
    } = this.props;

    if (loading) {
      return this.renderLoading();
    }

    // No data
    if (!data || data.length === 0) {
      return this.renderNoData();
    }

    const total = data.reduce((sum, item) => sum + (item.value || 0), 0);

    const chartData = data.map((item) => ({
      name: formatBreakdownLabel(item.dimension || item.name, type),
      value: item.value || 0,
      color: COLORS[item.dimension || item.name] || COLORS.other,
      percent: total > 0 ? (item.value || 0) / total : 0,
    }));

    return (
      <div
        className={`bg-white rounded-xl p-6 border border-slate-100 ${className}`}
      >
        <h3 className="text-base font-bold text-slate-900 mb-6">{title}</h3>

        <div className="flex items-center justify-between gap-6">
          <div className="relative w-40 h-40 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65} // Reduced to preventing clipping
                  paddingAngle={4}
                  dataKey="value"
                  cornerRadius={4}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={this.renderCustomTooltip} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Total - Optional Swiss Touch */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-slate-400 font-medium">Total</span>
              <span className="text-lg font-bold text-slate-800">
                {formatNumber(total)}
              </span>
            </div>
          </div>

          <div className="flex-1 space-y-3 min-w-0">
            {chartData.map((item, index) => (
              <div
                key={index}
                className="group flex items-center justify-between hover:bg-slate-50 p-2 rounded-lg transition-colors -mx-2"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm font-medium text-slate-700 truncate">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 pl-4">
                  <span className="text-sm font-bold text-slate-900">
                    {formatNumber(item.value)}
                  </span>
                  <span className="text-xs font-medium text-slate-400 w-8 text-right">
                    {total > 0 ? Math.round((item.value / total) * 100) : 0}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
}

export default InstagramBreakdownChart;
