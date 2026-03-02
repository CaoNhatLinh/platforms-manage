import React, { Component } from "react";
import TrendChart from "../TrendChart/TrendChart";
import { formatNumber } from "@/shared/utils/formatters";
import { HiArrowDownTray, HiInformationCircle } from "react-icons/hi2";
import insightsService from "@/shared/services/insightsService";
import { logError } from "@/shared/utils/logger";

// Dynamic config mapping
const getMetricConfig = (key) => {
  const configs = {
    views: { label: "Views", color: "#0ea5e9" },
    viewers: { label: "Viewers", color: "#8b5cf6" },
    interactions: { label: "Content interactions", color: "#f59e0b" },
    clicks: { label: "Clicks", color: "#ec4899" },
    visits: { label: "Visits", color: "#10b981" },
    followers: { label: "Followers", color: "#ef4444" },
    reach: { label: "Reach", color: "#06b6d4" },
    likes: { label: "Likes", color: "#ef4444" },
    comments: { label: "Comments", color: "#f97316" },
    shares: { label: "Shares", color: "#a855f7" },
  };
  return (
    configs[key] || {
      label: key.charAt(0).toUpperCase() + key.slice(1),
      color: "#64748b",
    }
  );
};

// Swiss Style Result Card
const ResultCard = ({ title, value, trend, data, loading, color, format }) => {
  if (loading) {
    return (
      <div className="bg-white rounded-sm p-0 animate-pulse">
        <div className="flex justify-between items-start mb-4">
          <div className="h-4 bg-slate-100 rounded w-24" />
          <div className="h-6 bg-slate-50 rounded w-16" />
        </div>
        <div className="h-8 bg-slate-100 rounded w-32 mb-8" />
        <div className="h-32 bg-slate-50 rounded w-full" />
      </div>
    );
  }

  // Ensure data is valid for chart
  const chartData = data?.length > 0 ? data : [];
  const hasData = value > 0 || chartData.some((d) => d.value > 0);

  return (
    <div className="bg-white rounded-sm p-6 border border-slate-100 hover:border-slate-200 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 group cursor-help">
          <span className="text-sm text-slate-600 font-medium">{title}</span>
          <HiInformationCircle className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
        </div>
        <button className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 border border-transparent hover:border-slate-200 px-2 py-1 rounded transition-all">
          <HiArrowDownTray className="w-3 h-3" />
          <span>Export</span>
        </button>
      </div>

      {/* Metric Value & Trend */}
      <div className="flex items-baseline gap-3 mb-6">
        <span className="text-3xl font-bold text-slate-900 tracking-tight">
          {formatNumber(value, format)}
        </span>
        {trend !== 0 && (
          <span
            className={`flex items-center text-sm font-semibold ${trend > 0 ? "text-emerald-600" : "text-rose-600"}`}
          >
            {trend > 0 ? "+" : ""}
            {trend}%
          </span>
        )}
        {trend === 0 && hasData && (
          <span className="text-sm font-medium text-slate-400">0%</span>
        )}
      </div>

      {/* Chart Area */}
      <div className="h-32 -mx-2">
        <TrendChart
          data={chartData}
          loading={false}
          title={null}
          color={color}
          showLegend={false}
          showXAxis={false}
          showYAxis={false}
          showGrid={false}
          showTooltip={true}
          height={128}
        />
      </div>
    </div>
  );
};

class ResultsTab extends Component {
  static defaultProps = {
    platform: "facebook",
    accountId: null,
    startDate: null,
    endDate: null,
    onDataLoad: null,
  };

  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      metrics: {},
    };
  }

  componentDidMount() {
    this.fetchResults();
  }

  componentDidUpdate(prevProps) {
    const { accountId, platform, startDate, endDate } = this.props;
    if (
      prevProps.accountId !== accountId ||
      prevProps.platform !== platform ||
      prevProps.startDate !== startDate ||
      prevProps.endDate !== endDate
    ) {
      this.fetchResults();
    }
  }

  fetchResults = async () => {
    const { accountId, startDate, endDate, onDataLoad } = this.props;

    if (!accountId) return;

    this.setState({ loading: true });

    try {
      const since = startDate;
      const until = endDate;
      // Service expects (accountId, since, until) arguments, not an object
      const res = await insightsService.getResultsMetrics(
        accountId,
        since,
        until,
      );

      let data = res.data || res;
      if (data?.results) data = data.results;

      const metrics = data?.metrics || {};

      this.setState({ metrics, loading: false });
      if (onDataLoad) onDataLoad(metrics);
    } catch (error) {
      logError("Failed to fetch results metrics", error);
      this.setState({ loading: false, metrics: {} });
    }
  };

  render() {
    const { metrics, loading } = this.state;
    const metricKeys = Object.keys(metrics);

    if (loading && metricKeys.length === 0) {
      const skeletonKeys = [
        "views",
        "interactions",
        "reach",
        "likes",
        "comments",
        "shares",
      ];
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {skeletonKeys.map((key) => (
            <ResultCard key={key} loading={true} />
          ))}
        </div>
      );
    }

    if (!loading && metricKeys.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-sm border border-slate-100">
          <p className="text-slate-500 font-medium">
            No results data available for this period.
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {metricKeys.map((key) => {
          const metricData = metrics[key];
          const config = getMetricConfig(key);
          return (
            <ResultCard
              key={key}
              title={config.label}
              value={metricData.value || 0}
              trend={metricData.trend || 0}
              data={metricData.chartData || []}
              loading={loading}
              color={config.color}
            />
          );
        })}
      </div>
    );
  }
}

export default ResultsTab;
