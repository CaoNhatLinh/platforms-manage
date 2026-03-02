import React, { Component } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatNumber, formatWatchTime } from "@/shared/utils/formatters";

class TrendChart extends Component {
  static defaultProps = {
    platform: "facebook",
    data: [],
    title: "",
    loading: false,
    height: 300,
    selectedMetric: null,
    breakdowns: null,
    trend: null,
    className: "",
    showGrid: true,
    showXAxis: true,
    showYAxis: true,
    showLegend: true,
    showTooltip: true,
  };

  /**
   * Get chart lines based on available data fields
   * Dynamically detect all metrics from chartData and display them
   */
  getLines() {
    const { data, selectedMetric, breakdowns } = this.props;
    const firstItem = data?.[0] || {};

    // Define metric config with labels and colors
    const metricConfig = {
      views: { label: "Views", color: "#0ea5e9" },
      interactions: { label: "Interactions", color: "#8b5cf6" },
      threeSecondViews: { label: "3-second views", color: "#10b981" },
      watchTime: { label: "Watch time", color: "#f59e0b" },
      reach: { label: "Reach", color: "#06b6d4" },
      visits: { label: "Visits", color: "#84cc16" },
      follows: { label: "Follows", color: "#a855f7" },
      value: { label: "Value", color: "#0ea5e9" },

      // Breakdown lines
      fromAds: { label: "From Ads", color: "#f59e0b" },
      organic: { label: "Organic", color: "#10b981" },
      fromFollowers: { label: "From Followers", color: "#8b5cf6" },
      gained: { label: "Gained", color: "#10b981" },
      lost: { label: "Lost", color: "#ef4444" },
    };

    // NEW: Check if data is single-metric format (from metric-chart API)
    // Format: [{date: 'YYYY-MM-DD', value: number}]
    const isSingleMetricFormat =
      "value" in firstItem && !("views" in firstItem);

    // Auto-detect all available metrics from chartData
    const lines = [];
    const addedKeys = new Set();

    // Single Metric Format Logic
    if (isSingleMetricFormat && selectedMetric) {
      const config = metricConfig[selectedMetric] || metricConfig.value;
      lines.push({
        key: "value",
        dataKey: "value",
        label: config.label,
        color: config.color,
        visible: true,
      });
      addedKeys.add("value");

      // Add breakdown lines
      if (breakdowns && Array.isArray(breakdowns)) {
        const breakdownColors = [
          "#f59e0b",
          "#10b981",
          "#8b5cf6",
          "#ef4444",
          "#06b6d4",
          "#ec4899",
        ];
        breakdowns.forEach((breakdown, index) => {
          const originalKey = breakdown.id || breakdown.label;
          // Ensure unique key
          if (
            originalKey &&
            originalKey in firstItem &&
            !addedKeys.has(originalKey)
          ) {
            lines.push({
              key: originalKey,
              dataKey: originalKey,
              label: breakdown.label || originalKey,
              color: breakdownColors[index % breakdownColors.length],
              visible: true,
            });
            addedKeys.add(originalKey);
          }
        });
      }
      return lines;
    }

    // Standard Auto-detect
    Object.keys(metricConfig).forEach((key) => {
      if (
        key !== "value" &&
        key in firstItem &&
        firstItem[key] !== null &&
        firstItem[key] !== undefined
      ) {
        if (!addedKeys.has(key)) {
          lines.push({
            key,
            dataKey: key,
            label: metricConfig[key].label,
            color: metricConfig[key].color,
            visible: true,
          });
          addedKeys.add(key);
        }
      }
    });

    // Fallback if no metrics detected
    if (lines.length === 0) {
      lines.push({
        key: "value",
        dataKey: "value",
        label: selectedMetric
          ? metricConfig[selectedMetric]?.label || "Value"
          : "Value",
        color: selectedMetric
          ? metricConfig[selectedMetric]?.color || "#0ea5e9"
          : "#0ea5e9",
        visible: true,
      });
    }

    return lines;
  }

  /**
   * Format Y-axis ticks
   * Check if showing watchTime to format as time
   */
  formatYAxis = (value) => {
    const { selectedMetric } = this.props;
    if (
      selectedMetric === "watchTime" ||
      selectedMetric === "page_video_view_time"
    ) {
      const seconds = Math.floor(value / 1000);
      if (seconds >= 3600) return `${(seconds / 3600).toFixed(1)}h`;
      if (seconds >= 60) return `${Math.floor(seconds / 60)}m`;
      return `${seconds}s`;
    }
    return formatNumber(value);
  };

  renderTooltipContent = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    const { selectedMetric } = this.props;

    return (
      <div className="bg-white border border-slate-200 shadow-lg rounded p-3 z-50">
        <p className="text-xs font-semibold text-slate-500 mb-2">{label}</p>
        {payload.map((entry, index) => {
          let formattedValue = entry.value;

          // Check if this is watchTime metric
          const isWatchTime =
            entry.dataKey === "watchTime" ||
            selectedMetric === "watchTime" ||
            entry.name === "Watch time";

          if (isWatchTime) {
            // Use compact format for tooltip (e.g. 10m 30s)
            formattedValue = formatWatchTime(entry.value, true);
          } else {
            formattedValue = formatNumber(entry.value);
          }

          return (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-slate-600">{entry.name}:</span>
              <span className="font-medium text-slate-800">
                {formattedValue}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  formatXAxis = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    return `${day}/${month}`;
  };

  render() {
    const {
      data,
      title,
      loading,
      height,
      className,
      trend,
      showGrid,
      showXAxis,
      showYAxis,
      showLegend,
      showTooltip,
    } = this.props;

    if (loading) {
      return (
        <div className={`bg-white border-none rounded-lg ${className}`}>
          {title && <div className="h-6 bg-slate-100 rounded w-40 mb-6" />}
          <div
            className="bg-slate-50 rounded animate-pulse"
            style={{ height: height || 200 }}
          />
        </div>
      );
    }

    const chartData = Array.isArray(data) ? data : [];

    if (chartData.length === 0) {
      return (
        <div
          className={`bg-white border-none rounded-lg ${className} flex flex-col justify-center`}
        >
          {title && (
            <h3 className="text-base font-semibold text-slate-800 mb-4">
              {title}
            </h3>
          )}
          <div
            className="flex items-center justify-center text-xs font-medium text-slate-400 bg-slate-50/50 rounded-lg border border-dashed border-slate-100"
            style={{ height: height }}
          >
            No data
          </div>
        </div>
      );
    }

    const lines = this.getLines();

    return (
      <div className={`bg-white border-none rounded-sm ${className}`}>
        {title && (
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
              {title}
            </h3>
            {trend !== undefined && trend !== null && (
              <div
                className={`flex items-center gap-1 text-sm font-bold ${trend >= 0 ? "text-emerald-600" : "text-rose-500"}`}
              >
                {trend > 0 ? "+" : ""}
                {trend}%
              </div>
            )}
          </div>
        )}

        <div style={{ width: "100%", height: height }}>
          <ResponsiveContainer>
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            >
              {showGrid && (
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                  opacity={0.5}
                />
              )}
              {showXAxis && (
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={this.formatXAxis}
                  dy={10}
                />
              )}
              {showYAxis && (
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={this.formatYAxis}
                  dx={-10}
                />
              )}
              {showTooltip && (
                <Tooltip
                  content={this.renderTooltipContent}
                  cursor={{
                    stroke: "#cbd5e1",
                    strokeWidth: 1,
                    strokeDasharray: "4 4",
                  }}
                />
              )}
              {showLegend && (
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={6}
                  wrapperStyle={{ paddingBottom: 20 }}
                  formatter={(value) => (
                    <span className="ml-2 mr-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {value}
                    </span>
                  )}
                />
              )}

              {/* Performance: Combine filter + map into single reduce iteration */}
              {lines.reduce((acc, line) => {
                if (!line.visible) return acc;

                acc.push(
                  <Line
                    key={line.key}
                    type="monotone"
                    dataKey={line.dataKey}
                    name={line.label}
                    stroke={line.color}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{
                      r: 6,
                      fill: line.color,
                      strokeWidth: 4,
                      stroke: "#fff",
                    }}
                    animationDuration={1000}
                  />,
                );
                return acc;
              }, [])}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }
}

export default TrendChart;
