import { Component } from "react";

import { getAvailableMetrics, getTabMetrics } from "../../../utils/insightsPlatformConfig";
import MetricCard from "./InsightsMetricCard";

const SKELETON_ITEMS = [1, 2, 3, 4, 5];

class MetricsRow extends Component {
  static defaultProps = {
    platform: "facebook",
    period: "day",
    activeTab: "all",
    data: {},
    selectedMetric: null,
    onMetricSelect: null,
    loading: false,
    className: "",
  };

  getAvailableMetrics() {
    const { platform, period, activeTab } = this.props;
    const tabMetrics = getTabMetrics(platform, activeTab);
    if (tabMetrics.length > 0) {
      return tabMetrics;
    }
    return getAvailableMetrics(platform, period);
  }

  getMetricsToRender() {
    const { data } = this.props;
    if (!data) return [];

    const availableMetrics = this.getAvailableMetrics();

    return availableMetrics.map((metric) => {
      const dataKey = metric.dataKey || metric.key;
      const rawValue = data[dataKey]?.value ?? data[dataKey] ?? 0;

      const trends = data.trends || {};
      const trend = trends[dataKey] ?? data[dataKey]?.trend ?? null;

      return {
        key: metric.key,
        label: metric.label,
        value: rawValue,
        trend: trend,
        format: metric.format || "number",
        note: metric.note,
      };
    });
  }

  render() {
    const { data, loading, className, selectedMetric, onMetricSelect } =
      this.props;

    if (!data && !loading) {
      return (
        <div
          className={`w-full py-12 text-center bg-white border border-dashed border-slate-200 rounded-xl ${className}`}
        >
          <p className="text-slate-400 font-medium text-sm">
            Select an account to view metrics
          </p>
        </div>
      );
    }

    if (loading) {
      return (
        <div
          className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-6 ${className}`}
        >
          {SKELETON_ITEMS.map((i) => (
            <MetricCard key={i} loading={true} />
          ))}
        </div>
      );
    }

    const metricsToRender = this.getMetricsToRender();

    return (
      <div
        className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6 items-stretch ${className}`}
      >
        {metricsToRender.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={metric.value}
            trend={metric.trend}
            format={metric.format}
            tooltip={metric.note}
            selected={selectedMetric === metric.key}
            onClick={
              onMetricSelect ? () => onMetricSelect(metric.key) : undefined
            }
          />
        ))}
      </div>
    );
  }
}

export default MetricsRow;
