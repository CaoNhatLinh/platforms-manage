import React, { Component } from "react";
import {
  HiEye,
  HiChatBubbleLeftRight,
  HiCursorArrowRays,
  HiUserPlus,
  HiChevronRight,
  HiChartBar,
} from "react-icons/hi2";
import { formatNumber } from "@/shared/utils/formatters";
import insightsService from "@/shared/services/insightsService";
import { logError } from "@/shared/utils/logger";

const getOverviewConfig = (key) => {
  const configs = {
    viewers: { label: "Viewers", icon: HiEye, color: "#8b5cf6" },
    views: { label: "Views", icon: HiEye, color: "#0ea5e9" },
    interactions: {
      label: "Interactions",
      icon: HiChatBubbleLeftRight,
      color: "#f59e0b",
    },
    clicks: { label: "Clicks", icon: HiCursorArrowRays, color: "#ec4899" },
    followers: { label: "Followers", icon: HiUserPlus, color: "#ef4444" },
    reach: { label: "Reach", icon: HiChartBar, color: "#06b6d4" },
  };
  return (
    configs[key] || {
      label: key.charAt(0).toUpperCase() + key.slice(1),
      icon: HiChartBar,
      color: "#64748b",
    }
  );
};

const OverviewCard = ({ title, value, trend, icon: Icon, loading }) => {
  if (loading) {
    return (
      <div className="bg-white rounded-sm p-6 animate-pulse border-b border-slate-100 last:border-0 md:border md:rounded-sm">
        <div className="flex justify-between items-start mb-4">
          <div className="h-4 bg-slate-100 rounded w-24" />
        </div>
        <div className="h-8 bg-slate-100 rounded w-20 mb-2" />
        <div className="h-4 bg-slate-50 rounded w-16" />
      </div>
    );
  }

  return (
    <div className="group bg-white p-6 border border-slate-100 rounded-sm hover:border-slate-200 hover:shadow-sm transition-all cursor-pointer relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-slate-500 group-hover:text-slate-800 transition-colors">
          {Icon && <Icon className="w-5 h-5" />}
          <span className="text-sm font-medium">{title}</span>
        </div>
        <HiChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-400 transform group-hover:translate-x-1 transition-all" />
      </div>

      <div className="relative z-10">
        <div className="text-3xl font-bold text-slate-900 tracking-tight mb-2">
          {formatNumber(value)}
        </div>
        {trend !== 0 && (
          <div
            className={`text-xs font-semibold px-2 py-0.5 inline-flex rounded-full items-center gap-1 ${
              trend > 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {trend > 0 ? "↑" : "↓"} {Math.abs(trend)}%
          </div>
        )}
        {trend === 0 && (
          <div className="text-xs font-medium text-slate-400 px-2 py-0.5 inline-flex bg-slate-50 rounded-full">
            0% change
          </div>
        )}
      </div>

      {/* Decorative background accent */}
      <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-slate-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
    </div>
  );
};

class OverviewTab extends Component {
  static defaultProps = {
    platform: "facebook",
    accountId: null,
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
    this.fetchOverview();
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.accountId !== this.props.accountId ||
      prevProps.platform !== this.props.platform
    ) {
      this.fetchOverview();
    }
  }

  fetchOverview = async () => {
    const { accountId, onDataLoad } = this.props;

    if (!accountId) return;

    this.setState({ loading: true });

    try {
      const res = await insightsService.getOverviewMetrics(accountId);
      // Ensure data extraction handles { success, data: { ... } } structure
      let data = res.data || res;

      let metrics = {};
      if (data?.overview?.metrics) {
        metrics = data.overview.metrics;
      } else if (data?.metrics) {
        metrics = data.metrics;
      } else if (!Array.isArray(data)) {
        // Fallback if data is the metrics object itself
        metrics = data;
      }

      // Normalization if API returns array (as seen in some legacy endpoints)
      if (Array.isArray(data)) {
        metrics = {};
        data.forEach((item) => {
          const key = item.key || item.id;
          if (key) metrics[key] = item;
        });
      }

      this.setState({ loading: false, metrics });
      if (onDataLoad) onDataLoad(metrics);
    } catch (error) {
      logError("Failed to fetch overview metrics", error);
      this.setState({ loading: false, metrics: {} });
    }
  };

  render() {
    const { metrics, loading } = this.state;
    const metricKeys = Object.keys(metrics);

    if (loading && metricKeys.length === 0) {
      // Render skeletons for expected metrics
      const skeletonKeys = ["views", "interactions", "reach", "followers"];
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {skeletonKeys.map((key) => (
            <OverviewCard key={key} loading={true} />
          ))}
        </div>
      );
    }

    if (!loading && metricKeys.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-sm border border-slate-100">
          <p className="text-slate-500 font-medium">
            No overview data available.
          </p>
        </div>
      );
    }

    return (
      <div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {metricKeys.map((key) => {
            const metric = metrics[key];
            const config = getOverviewConfig(key);
            return (
              <OverviewCard
                key={key}
                title={config.label}
                icon={config.icon}
                value={metric.value || 0}
                trend={metric.trend || 0}
                loading={loading}
              />
            );
          })}
        </div>
      </div>
    );
  }
}

export default OverviewTab;
