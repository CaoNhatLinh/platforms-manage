import React, { Component } from "react";

import { getConnectedAccounts } from "../services/accountService";
import {
  InsightsAccountSelector,
  InsightsContentTab,
  InsightsDateRangePicker as DateRangePicker,
  MainTabsNav,
  NoAccountPlaceholder,
  OverviewTab,
  ProfileCard,
  ResultsTab,
  TikTokWarningModal,
  INSTAGRAM_MAX_RANGE_DAYS,
  PREFERRED_METRIC_ORDER,
  TOP_CONTENT_LIMIT,
  mapProfileData,
} from "../features/insights";
import { PlannerPostDetailModal as PostDetailModal } from "../features/posts/planner";
import { APIErrorBoundary } from "../features/shared/feedback";
import { withRouter } from "../hoc";
import { withApiState } from "../hoc/withApiState";
import { accountGroupsService } from "../services/accountGroupsService";
import insightsService from "../services/insightsService";
import { calculateDateRange, getDatePresets } from "../utils/dateUtils";
import { logError, logInfo } from "../utils/logger";

class Insights extends Component {
  constructor(props) {
    super(props);

    const presets = getDatePresets();
    const defaultPreset =
      presets.find((p) => p.value === "last_7_days") || presets[0];
    const { startDate, endDate } = calculateDateRange(defaultPreset.value);

    this.state = {
      account: null,
      accounts: [],
      isLoadingAccounts: true,
      platform: "facebook",
      isLoadingMetrics: true,
      isLoadingContent: true,
      isLoadingStats: true,
      isLoadingChart: false,
      profileData: null,
      metrics: null,
      chartData: [],
      topContent: [],
      contentStats: null,
      activeContentTab: "all",
      selectedPost: null,
      activeMainTab: props.params?.tab || "overview",
      selectedMetric: null,
      startDate,
      endDate,
      activePreset: "last_7_days",
      showTikTokWarning: false,
      viewsBreakdown: null,
      metricBreakdowns: null,
      metricTrend: 0,
      engagementBreakdown: null,
    };
  }

  componentDidMount() {
    this.fetchAccounts();
    this.fetchAccountGroups();
  }

  fetchAccountGroups = async () => {
    try {
      const res = await accountGroupsService.getGroups();
      this.setState({ accountGroups: res.data || [] });
    } catch {
    }
  };

  componentDidUpdate(prevProps, prevState) {
    const accountId = this.props.params?.accountId;
    const tab = this.props.params?.tab || "overview";
    const prevAccountId = prevProps.params?.accountId;
    const prevTab = prevProps.params?.tab || "overview";

    const isLoading = this.state.isLoading;

    if (tab !== prevTab && tab !== this.state.activeMainTab) {
      this.setState({ activeMainTab: tab });
    }

    if (accountId !== prevAccountId && !isLoading) {
      this.fetchAccounts();
    }
    const isContentTab = this.state.activeMainTab === "content";
    const tabChangedToContent =
      this.state.activeMainTab === "content" &&
      prevState.activeMainTab !== "content";
    const accountChanged = this.state.account?.id !== prevState.account?.id;
    const dateChanged =
      this.state.startDate?.getTime() !== prevState.startDate?.getTime() ||
      this.state.endDate?.getTime() !== prevState.endDate?.getTime();
    const contentTabChanged =
      this.state.activeContentTab !== prevState.activeContentTab;

    const needsRefresh = accountChanged || dateChanged || tabChangedToContent;

    if (isContentTab && (needsRefresh || contentTabChanged)) {
      this.fetchMetricsAndChart();

      if (this.state.platform === "instagram") {
        this.fetchInstagramBreakdowns();
      }
    }

    if (isContentTab && (needsRefresh || contentTabChanged)) {
      this.fetchTopContent();
    }

    if (isContentTab && needsRefresh) {
      this.fetchContentStats();
    }

    if (accountId && accountId !== prevAccountId) {
      this.fetchProfile();
    }
  }

  fetchAccounts = async () => {
    const accountId = this.props.params?.accountId;
    let accountsData = this.state.accounts;
    if (accountsData.length === 0) {
      this.setState({ isLoadingAccounts: true });
      try {
        const response = await getConnectedAccounts();
        accountsData = response.data || [];

        this.setState({ accounts: accountsData, isLoadingAccounts: false });
      } catch (error) {
        logError("Failed to fetch accounts", error);
        this.setState({ isLoadingAccounts: false });
        return;
      }
    }

    const current = accountsData.find(
      (a) => a._id === accountId || a.id === accountId,
    );
    if (current) {
      let platform = "facebook";
      if (current.provider === "instagram_business") {
        platform = "instagram";
      } else if (
        current.provider === "tiktok" ||
        current.provider === "tiktok_business"
      ) {
        platform = "tiktok";
      }
      let { activePreset, startDate, endDate } = this.state;
      if (!startDate || !endDate) {
        const presets = getDatePresets();
        const defaultPreset =
          presets.find((p) => p.value === "last_7_days") || presets[0];
        activePreset = defaultPreset.value;
        const range = calculateDateRange(activePreset);
        startDate = range.startDate;
        endDate = range.endDate;
      }

      if (platform === "instagram") {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - INSTAGRAM_MAX_RANGE_DAYS);
        if (startDate && startDate < thirtyDaysAgo) {
          activePreset = "last_28_days";
          const range = calculateDateRange("last_28_days", "instagram");
          startDate = range.startDate;
          endDate = range.endDate;
        }
      }

      this.setState({
        account: current,
        platform,
        startDate,
        endDate,
        activePreset,
      });
    }
  };

  fetchMetricsAndChart = async () => {
    const accountId = this.props.params?.accountId;
    const { account, startDate, endDate, activeContentTab } = this.state;
    let { selectedMetric } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ isLoadingMetrics: true });

    try {
      const since = startDate
        ? Math.floor(startDate.getTime() / 1000)
        : undefined;
      const until = endDate ? Math.floor(endDate.getTime() / 1000) : undefined;
      const insightsRes = await insightsService.getPageInsights(
        accountId,
        since,
        until,
        activeContentTab,
      );
      if (!insightsRes.success) {
        throw new Error(insightsRes.message || "Failed to fetch insights");
      }
      const insightsData =
        insightsRes.data?.data || insightsRes.data || insightsRes;

      if (insightsData) {
        this.setState({ metrics: insightsData, isLoadingMetrics: false });
        const availableKeys = Object.keys(insightsData);
        if (availableKeys.length > 0) {
          const firstMetric =
            PREFERRED_METRIC_ORDER.find((k) => availableKeys.includes(k)) ||
            availableKeys[0];
          if (!selectedMetric || !insightsData[selectedMetric]) {
            selectedMetric = firstMetric;
            this.setState({ selectedMetric });
          }
        }
      } else {
        this.setState({ isLoadingMetrics: false });
      }

      if (selectedMetric) {
        await this.fetchMetricChart(selectedMetric);
      }
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch metrics", error);
      this.setState({ isLoadingMetrics: false });
    }
  };

  fetchInstagramBreakdowns = async () => {
    const accountId = this.props.params?.accountId;
    const { startDate, endDate } = this.state;
    if (!accountId) return;

    try {
      const since = startDate
        ? Math.floor(startDate.getTime() / 1000)
        : undefined;
      const until = endDate ? Math.floor(endDate.getTime() / 1000) : undefined;

      const engagementData = await insightsService.getEngagementBreakdown(
        accountId,
        { since, until },
      );
      if (!engagementData.success) {
        throw new Error(
          engagementData.message || "Failed to fetch engagement breakdown",
        );
      }

      if (engagementData.data) {
        const data = engagementData.data;
        const components = data.components || {};
        const viewsBreakdown = data.viewsBreakdown || {
          total: 0,
          byContentType: [],
        };

        this.setState({
          engagementBreakdown: {
            likes: components.likes || 0,
            comments: components.comments || 0,
            shares: components.shares || 0,
            saves: components.saves || 0,
            replies: components.replies || 0,
            totalEngagement: data.totalEngagement || 0,
          },
          viewsBreakdown: viewsBreakdown,
        });
      }
    } catch (error) {
      logError(
        "[InsightsDashboard] Failed to fetch Instagram breakdowns",
        error,
      );
    }
  };

  fetchMetricChart = async (metric) => {
    const accountId = this.props.params?.accountId;
    const { startDate, endDate, activeContentTab } = this.state;

    if (!accountId || !metric) return;

    this.setState({ isLoadingChart: true });
    try {
      const since = startDate
        ? Math.floor(startDate.getTime() / 1000)
        : undefined;
      const until = endDate ? Math.floor(endDate.getTime() / 1000) : undefined;

      const chartRes = await insightsService.getMetricChart(accountId, metric, {
        since,
        until,
        contentType: activeContentTab,
      });
      if (!chartRes.success) {
        throw new Error(chartRes.message || "Failed to fetch metric chart");
      }

      const chartResult = chartRes.data;
      if (chartResult?.chartData) {
        let mergedChartData = [...chartResult.chartData];
        const breakdowns = chartResult.breakdowns || [];

        if (Array.isArray(breakdowns)) {
          breakdowns.forEach((breakdown) => {
            const key = breakdown.id || breakdown.label;
            const breakdownChartData = breakdown.chartData;
            if (
              Array.isArray(breakdownChartData) &&
              breakdownChartData.length > 0
            ) {
              breakdownChartData.forEach((point) => {
                const mainPoint = mergedChartData.find(
                  (p) => p.date === point.date,
                );
                if (mainPoint) {
                  mainPoint[key] = point.value;
                }
              });
            }
          });
        }

        this.setState({
          chartData: mergedChartData,
          metricBreakdowns: chartResult.breakdowns || null,
          metricTrend: chartResult.trend || 0,
        });
      }
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch metric chart", error);
      this.setState({ chartData: [], metricBreakdowns: null, metricTrend: 0 });
    } finally {
      this.setState({ isLoadingChart: false });
    }
  };

  fetchTopContent = async () => {
    const accountId = this.props.params?.accountId;
    const { account, activeContentTab, startDate, endDate } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ isLoadingContent: true });
    try {
      const since = startDate
        ? Math.floor(startDate.getTime() / 1000)
        : undefined;
      const until = endDate ? Math.floor(endDate.getTime() / 1000) : undefined;

      const topRes = await insightsService.getTopContent(accountId, {
        limit: TOP_CONTENT_LIMIT,
        sortBy: "views",
        contentType: activeContentTab,
        since,
        until,
      });
      if (!topRes.success) {
        throw new Error(topRes.message || "Failed to fetch top content");
      }

      let items = [];
      const data = topRes.data;

      if (data?.items) {
        items = data.items;
      } else if (data?.data?.items) {
        items = data.data.items;
      } else if (Array.isArray(data)) {
        items = data;
      }

      this.setState({ topContent: items || [] });
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch top content", error);
      this.setState({ topContent: [] });
    } finally {
      this.setState({ isLoadingContent: false });
    }
  };

  fetchContentStats = async () => {
    const accountId = this.props.params?.accountId;
    const { account, startDate, endDate } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ isLoadingStats: true });
    try {
      const since = Math.floor(startDate.getTime() / 1000);
      const until = Math.floor(endDate.getTime() / 1000);

      const statsRes = await insightsService.getContentStats(accountId, {
        since,
        until,
      });
      if (!statsRes.success) {
        throw new Error(statsRes.message || "Failed to fetch content stats");
      }
      const data = statsRes.data;
      let statsData = null;

      if (data?.published) {
        statsData = data;
      } else if (data?.data?.published) {
        statsData = data.data;
      }

      if (statsData) {
        this.setState({ contentStats: statsData });
      }
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch content stats", error);
    } finally {
      this.setState({ isLoadingStats: false });
    }
  };

  fetchProfile = async () => {
    const accountId = this.props.params?.accountId;
    if (!accountId) return;

    this.setState({ loadingProfile: true });
    try {
      const res = await insightsService.getAccountProfile(accountId);
      if (res.success && res.data) {
        this.setState({ profileData: res.data });

        try {
          const freshAccounts = await getConnectedAccounts();
          this.setState({ accounts: freshAccounts.data || [] });
        } catch (accountsError) {
          logInfo(
            "Failed to refresh accounts after profile fetch",
            accountsError,
          );
        }
      }
    } catch (error) {
      logError("Failed to fetch profile", error);
      this.setState({ profileData: null });
    } finally {
      this.setState({ loadingProfile: false });
    }
  };

  handleAccountChange = (newAccount) => {
    if (
      newAccount.provider === "tiktok" ||
      newAccount.provider === "tiktok_business"
    ) {
      this.setState({ showTikTokWarning: true });
      return;
    }

    const id = newAccount._id || newAccount.id;

    if (!id) {
      logError("[Dashboard] Missing account ID", newAccount);
      return;
    }

    const targetUrl = `/insights/${id}/${this.state.activeMainTab}`;
    this.props.navigate(targetUrl);
  };

  handlePresetChange = (preset) => {
    const { platform } = this.state;
    const { startDate, endDate } = calculateDateRange(preset, platform);
    this.setState({ activePreset: preset, startDate, endDate });
  };

  handleCustomRange = (start, end) => {
    this.setState({
      activePreset: "custom",
      startDate: start,
      endDate: end,
    });
  };

  handleMainTabChange = (tab) => {
    const accountId = this.props.params?.accountId;
    if (accountId) {
      this.props.navigate(`/insights/${accountId}/${tab}`);
    }
  };

  handleContentTabChange = (tab) => {
    this.setState({ activeContentTab: tab });
  };

  handleMetricSelect = (key) => {
    const newMetric = this.state.selectedMetric === key ? null : key;
    this.setState({ selectedMetric: newMetric }, () => {
      if (newMetric) {
        this.fetchMetricChart(newMetric);
      }
    });
  };

  handleCloseSelectedPost = () => {
    this.setState({ selectedPost: null });
  };

  handleCloseTikTokWarning = () => {
    this.setState({ showTikTokWarning: false });
  };

  handleOpenCreatorCenter = () => {
    window.open("https://www.tiktok.com/creator-center/", "_blank");
    this.setState({ showTikTokWarning: false });
  };

  render() {
    const accountId = this.props.params?.accountId;
    const {
      accounts,
      platform,
      isLoadingMetrics,
      isLoadingContent,
      isLoadingStats,
      profileData,
      metrics,
      chartData,
      topContent,
      contentStats,
      activeContentTab,
      activeMainTab,
      selectedMetric,
      startDate,
      endDate,
      activePreset,
      loadingProfile,
      showTikTokWarning,
      account,
    } = this.state;

const mappedProfile = mapProfileData(profileData, account, platform);

    if (!accountId) {
      if (this.state.isLoadingAccounts) {
        return (
          <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center w-full">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-[var(--color-border)] border-t-[var(--color-primary)] rounded-full animate-spin"></div>
              <p className="text-[var(--color-text-muted)] font-medium">
                Loading accounts...
              </p>
            </div>
          </div>
        );
      }

      return (
        <NoAccountPlaceholder
          accounts={accounts}
          onSelectAccount={this.handleAccountChange}
          accountGroups={this.state.accountGroups || []}
        />
      );
    }

    return (
      <APIErrorBoundary
        onError={(error, errorInfo, errorType) => {
          logError("Insights Dashboard API Error", error);
        }}
        maxRetries={2}
      >
        <div className="w-full min-h-screen bg-[var(--color-background)] font-sans">
          {showTikTokWarning && (
            <TikTokWarningModal
              onClose={this.handleCloseTikTokWarning}
              onOpenCreator={this.handleOpenCreatorCenter}
            />
          )}

          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 space-y-4 bg-[var(--color-background)]">
            <ProfileCard
              profile={mappedProfile}
              loading={loadingProfile}
              className="mb-4 bg-[var(--color-surface)] border-b border-[var(--color-border)] pb-6 shadow-sm rounded-[var(--radius-xl)] border"
              renderName={
                <InsightsAccountSelector
                  accounts={accounts}
                  selectedAccountId={accountId}
                  onSelect={this.handleAccountChange}
                  showAvatar={false}
                  variant="minimal"
                  className="text-xl font-bold text-slate-900"
                />
              }
              controls={null}
            />

            <MainTabsNav
              activeTab={activeMainTab}
              onTabChange={this.handleMainTabChange}
              platform={platform}
              rightContent={
                activeMainTab !== "overview" && (
                  <DateRangePicker
                    platform={platform}
                    startDate={startDate}
                    endDate={endDate}
                    activePreset={activePreset}
                    onPresetChange={this.handlePresetChange}
                    onCustomRangeChange={this.handleCustomRange}
                  />
                )
              }
            />

            {account &&
            (String(account._id) === String(accountId) ||
              String(account.id) === String(accountId)) ? (
              <>
                {activeMainTab === "overview" && (
                  <OverviewTab accountId={accountId} platform={platform} />
                )}

                {activeMainTab === "results" && (
                  <ResultsTab
                    accountId={accountId}
                    platform={platform}
                    startDate={startDate}
                    endDate={endDate}
                  />
                )}

                {activeMainTab === "content" && (
                  <InsightsContentTab
                    platform={platform}
                    activeContentTab={activeContentTab}
                    metrics={metrics}
                    chartData={chartData}
                    topContent={topContent}
                    contentStats={contentStats}
                    selectedMetric={selectedMetric}
                    startDate={startDate}
                    endDate={endDate}
                    isLoadingMetrics={isLoadingMetrics}
                    isLoadingContent={isLoadingContent}
                    isLoadingStats={isLoadingStats}
                    isLoadingChart={this.state.isLoadingChart}
                    metricBreakdowns={this.state.metricBreakdowns}
                    metricTrend={this.state.metricTrend}
                    engagementBreakdown={this.state.engagementBreakdown}
                    viewsBreakdown={this.state.viewsBreakdown}
                    onContentTabChange={this.handleContentTabChange}
                    onMetricSelect={this.handleMetricSelect}
                    onItemClick={(post) =>
                      this.setState({ selectedPost: post })
                    }
                  />
                )}
              </>
            ) : (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
              </div>
            )}
            {this.state.selectedPost && (
              <PostDetailModal
                isOpen={!!this.state.selectedPost}
                post={this.state.selectedPost}
                onClose={this.handleCloseSelectedPost}
              />
            )}
          </div>
        </div>
      </APIErrorBoundary>
    );
  }
}

const InsightsWithRouter = withRouter(withApiState()(Insights));
export default InsightsWithRouter;
