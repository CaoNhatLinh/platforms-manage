/**
 * PerformanceDashboard
 *
 * Analytics dashboard for approval workflow performance.
 * Features:
 * - Team performance metrics
 * - Bottleneck alerts
 * - Trend charts (simplified)
 * - Reviewer leaderboard
 * - Approval rate statistics
 */

import React, { Component } from "react";
import {
  HiChartBar,
  HiUsers,
  HiClock,
  HiCheckCircle,
  HiXCircle,
  HiExclamationTriangle,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiMinus,
  HiXMark,
  HiArrowPath,
} from "react-icons/hi2";

class PerformanceDashboard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      selectedPeriod: "7d",
      activeTab: "overview",
    };
  }

  componentDidMount() {
    this.loadData();
  }

  loadData = async () => {
    this.setState({ loading: true });
    // In real implementation, fetch data from API
    await new Promise((resolve) => setTimeout(resolve, 500));
    this.setState({ loading: false });
  };

  getTrendIcon = (trend) => {
    if (trend > 0)
      return <HiArrowTrendingUp className="w-4 h-4 text-emerald-500" />;
    if (trend < 0)
      return <HiArrowTrendingDown className="w-4 h-4 text-rose-500" />;
    return <HiMinus className="w-4 h-4 text-slate-400" />;
  };

  getTrendClass = (trend, inverse = false) => {
    if (inverse) trend = -trend;
    if (trend > 0) return "text-emerald-600";
    if (trend < 0) return "text-rose-600";
    return "text-slate-500";
  };

  formatDuration = (hours) => {
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    if (hours < 24) return `${Math.round(hours)}h`;
    return `${Math.round(hours / 24)}d`;
  };

  renderStatCard = ({
    title,
    value,
    subtitle,
    trend,
    trendLabel,
    icon: Icon,
    color,
  }) => {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-start justify-between">
          <div
            className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}
          >
            <Icon className="w-5 h-5 text-white" />
          </div>
          {trend !== undefined && (
            <div
              className={`flex items-center gap-1 ${this.getTrendClass(trend)}`}
            >
              {this.getTrendIcon(trend)}
              <span className="text-xs font-medium">{Math.abs(trend)}%</span>
            </div>
          )}
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-500 mt-0.5">{title}</p>
          {subtitle && (
            <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    );
  };

  renderOverview = () => {
    const { dashboard = {} } = this.props;
    const {
      totalPending = 12,
      totalApproved = 156,
      totalRejected = 23,
      avgReviewTime = 4.5, // hours
      approvalRate = 87,
      bottleneckCount = 3,
    } = dashboard;

    return (
      <div className="space-y-6">
        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {this.renderStatCard({
            title: "Pending Reviews",
            value: totalPending,
            subtitle: "Awaiting approval",
            icon: HiClock,
            color: "bg-amber-500",
          })}
          {this.renderStatCard({
            title: "Approved",
            value: totalApproved,
            trend: 12,
            icon: HiCheckCircle,
            color: "bg-emerald-500",
          })}
          {this.renderStatCard({
            title: "Rejected",
            value: totalRejected,
            trend: -5,
            icon: HiXCircle,
            color: "bg-rose-500",
          })}
          {this.renderStatCard({
            title: "Approval Rate",
            value: `${approvalRate}%`,
            trend: 3,
            icon: HiChartBar,
            color: "bg-indigo-500",
          })}
        </div>

        {/* Secondary stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-3 mb-3">
              <HiClock className="w-5 h-5 text-blue-500" />
              <span className="text-sm font-medium text-slate-700">
                Avg Review Time
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-800">
              {this.formatDuration(avgReviewTime)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              From submission to decision
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-3 mb-3">
              <HiExclamationTriangle className="w-5 h-5 text-rose-500" />
              <span className="text-sm font-medium text-slate-700">
                Bottlenecks
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-800">
              {bottleneckCount}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Posts requiring attention
            </p>
          </div>
        </div>
      </div>
    );
  };

  renderBottlenecks = () => {
    const { bottlenecks = [] } = this.props;

    // Mock data for demo
    const mockBottlenecks =
      bottlenecks.length > 0
        ? bottlenecks
        : [
            {
              id: "1",
              postId: "POST001",
              postTitle: "Summer Campaign Launch Post",
              pendingHours: 72,
              alertType: "long_pending",
              assignedTo: "John Doe",
            },
            {
              id: "2",
              postId: "POST002",
              postTitle: "Product Feature Announcement",
              pendingHours: 48,
              alertType: "deadline_approaching",
              deadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
            },
            {
              id: "3",
              postId: "POST003",
              postTitle: "Weekly Newsletter Promo",
              pendingHours: 36,
              alertType: "unassigned",
            },
          ];

    const getAlertConfig = (type) => {
      const configs = {
        long_pending: {
          label: "Long Pending",
          color: "text-amber-600",
          bg: "bg-amber-50",
        },
        deadline_approaching: {
          label: "Deadline Soon",
          color: "text-rose-600",
          bg: "bg-rose-50",
        },
        unassigned: {
          label: "Unassigned",
          color: "text-blue-600",
          bg: "bg-blue-50",
        },
      };
      return configs[type] || configs.long_pending;
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {mockBottlenecks.length} items need attention
          </p>
        </div>

        <div className="space-y-3">
          {mockBottlenecks.map((item) => {
            const config = getAlertConfig(item.alertType);
            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition-colors cursor-pointer"
                onClick={() => this.props.onPostClick?.(item.postId)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${config.bg} ${config.color}`}
                      >
                        {config.label}
                      </span>
                      <span className="text-xs text-slate-400">
                        {this.formatDuration(item.pendingHours)} pending
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {item.postTitle}
                    </p>
                    {item.assignedTo && (
                      <p className="text-xs text-slate-500 mt-1">
                        Assigned to {item.assignedTo}
                      </p>
                    )}
                    {item.deadline && (
                      <p className="text-xs text-rose-500 mt-1">
                        Deadline: {new Date(item.deadline).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <HiExclamationTriangle
                    className={`w-5 h-5 ${config.color} flex-shrink-0`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  renderTeamPerformance = () => {
    const { teamPerformance = [] } = this.props;

    // Mock data for demo
    const mockTeam =
      teamPerformance.length > 0
        ? teamPerformance
        : [
            {
              id: "1",
              name: "Sarah Chen",
              avatar: null,
              reviewed: 45,
              avgTime: 2.3,
              approvalRate: 92,
            },
            {
              id: "2",
              name: "Mike Johnson",
              avatar: null,
              reviewed: 38,
              avgTime: 3.1,
              approvalRate: 88,
            },
            {
              id: "3",
              name: "Emily Davis",
              avatar: null,
              reviewed: 32,
              avgTime: 1.8,
              approvalRate: 95,
            },
            {
              id: "4",
              name: "Alex Kim",
              avatar: null,
              reviewed: 28,
              avgTime: 4.2,
              approvalRate: 85,
            },
          ];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {mockTeam.length} team members
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Reviewer
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Reviewed
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Avg Time
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Approval Rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockTeam.map((member, index) => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm">
                          {member.name.charAt(0)}
                        </div>
                        {index < 3 && (
                          <span
                            className={`absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                              index === 0
                                ? "bg-amber-400 text-amber-900"
                                : index === 1
                                  ? "bg-slate-300 text-slate-700"
                                  : "bg-orange-300 text-orange-800"
                            }`}
                          >
                            {index + 1}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-medium text-slate-800">
                        {member.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-sm font-semibold text-slate-800">
                      {member.reviewed}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`text-sm font-medium ${
                        member.avgTime <= 2
                          ? "text-emerald-600"
                          : member.avgTime <= 4
                            ? "text-amber-600"
                            : "text-rose-600"
                      }`}
                    >
                      {this.formatDuration(member.avgTime)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            member.approvalRate >= 90
                              ? "bg-emerald-500"
                              : member.approvalRate >= 80
                                ? "bg-amber-500"
                                : "bg-rose-500"
                          }`}
                          style={{ width: `${member.approvalRate}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-slate-700">
                        {member.approvalRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  render() {
    const { isOpen, onClose, title = "Performance Dashboard" } = this.props;
    const { loading, selectedPeriod, activeTab } = this.state;

    if (!isOpen) return null;

    const tabs = [
      { key: "overview", label: "Overview", icon: HiChartBar },
      { key: "bottlenecks", label: "Bottlenecks", icon: HiExclamationTriangle },
      { key: "team", label: "Team", icon: HiUsers },
    ];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-100 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <HiChartBar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  {title}
                </h2>
                <p className="text-xs text-slate-500">
                  Track approval workflow efficiency
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Period selector */}
              <select
                value={selectedPeriod}
                onChange={(e) =>
                  this.setState(
                    { selectedPeriod: e.target.value },
                    this.loadData,
                  )
                }
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
              <button
                onClick={this.loadData}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                title="Refresh"
              >
                <HiArrowPath
                  className={`w-5 h-5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <HiXMark className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white px-6 border-b border-slate-200 flex-shrink-0">
            <div className="flex gap-1">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => this.setState({ activeTab: key })}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === key
                      ? "text-indigo-600 border-indigo-600"
                      : "text-slate-500 border-transparent hover:text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {activeTab === "overview" && this.renderOverview()}
                {activeTab === "bottlenecks" && this.renderBottlenecks()}
                {activeTab === "team" && this.renderTeamPerformance()}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default PerformanceDashboard;
