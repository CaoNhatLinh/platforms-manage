import React, { Component } from "react";
import { HiChartBar, HiUserGroup } from "react-icons/hi2";
import { Button, Card } from "@/shared/components/ui";

import AccountSelector from "@/modules/social/features/insights/components/AccountSelector";
import { FaFacebook, FaInstagram, FaTiktok } from "react-icons/fa";

import DateRangePicker from "@/modules/social/features/insights/components/DateRangePicker/DateRangePicker";
import MetricsRow from "@/modules/social/features/insights/components/MetricsRow/MetricsRow";
import TrendChart from "@/modules/social/features/insights/components/TrendChart/TrendChart";
import TopContentGrid from "@/modules/social/features/insights/components/TopContentGrid/TopContentGrid";
import ContentFormatsChart from "@/modules/social/features/insights/components/ContentFormatsChart/ContentFormatsChart";
import ContentTabs from "@/modules/social/features/insights/components/ContentTabs/ContentTabs";
import MainTabsNav from "@/modules/social/features/insights/components/MainTabs/MainTabsNav";
import OverviewTab from "@/modules/social/features/insights/components/MainTabs/OverviewTab";
import ResultsTab from "@/modules/social/features/insights/components/MainTabs/ResultsTab";
import NoAccountPlaceholder from "@/modules/social/features/insights/components/NoAccountPlaceholder";
import ProfileCard from "@/modules/social/features/insights/components/ProfileCard";
import InstagramBreakdownChart from "@/modules/social/features/insights/components/InstagramBreakdown/InstagramBreakdownChart";
import EngagementBreakdownChart from "@/modules/social/features/insights/components/EngagementBreakdown/EngagementBreakdownChart";
import PostDetailModal from "@/modules/social/features/planner/components/PostDetailModal";
import { getDatePresets, calculateDateRange } from "@/shared/utils/dateUtils";
import { withRouter } from "@/shared/hoc";
import insightsService from "@/shared/services/insightsService";
import { getConnectedAccounts } from "@/modules/social/features/accounts/services/accountService";
import { accountGroupsService } from "@/shared/services/accountGroupsService";
import APIErrorBoundary from "@/shared/components/feedback/APIErrorBoundary";
import { withApiState } from "@/shared/hoc/withApiState";
import { logError, logInfo } from "@/shared/utils/logger";

class InsightsDashboard extends Component {
  constructor(props) {
    super(props);

    const presets = getDatePresets();
    const defaultPreset =
      presets.find((p) => p.value === "last_7_days") || presets[0];
    const { startDate, endDate } = calculateDateRange(defaultPreset.value);

    this.state = {
      account: null,
      accounts: [],
      loadingAccounts: true,
      platform: "facebook",
      loadingMetrics: true,
      loadingContent: true,
      loadingStats: true,
      loadingChart: false, // NEW: Loading state for chart
      profileData: null,
      metrics: null,
      chartData: [],
      topContent: [],
      contentStats: null,
      activeContentTab: "all",
      selectedPost: null, // Track selected post for modal
      activeMainTab: props.params?.tab || "overview",
      selectedMetric: null, // Will be selected after metrics load
      startDate,
      endDate,
      activePreset: "last_7_days",
      showTikTokWarning: false,
      viewsBreakdown: null,
      metricBreakdowns: null, // NEW: Store breakdowns from metric-chart API
      metricTrend: 0, // NEW: Store trend from metric-chart API
      engagementBreakdown: null, // NEW: Separate state for engagement breakdown to avoid race conditions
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
      // silently ignore — groups are optional
    }
  };

  componentDidUpdate(prevProps, prevState) {
    const accountId = this.props.params?.accountId;
    const tab = this.props.params?.tab || "overview";
    const prevAccountId = prevProps.params?.accountId;
    const prevTab = prevProps.params?.tab || "overview";

    // ✅ GUARD: Prevent operations during loading
    const isLoading = this.state.isLoading;

    // Sync URL tab to state
    if (tab !== prevTab && tab !== this.state.activeMainTab) {
      this.setState({ activeMainTab: tab });
    }

    // Account changed from URL (with loading guard)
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

    // Fetch Metrics & Chart if needed
    if (isContentTab && (needsRefresh || contentTabChanged)) {
      this.fetchMetricsAndChart();

      // Fetch Instagram breakdowns only for Instagram
      if (this.state.platform === "instagram") {
        this.fetchInstagramBreakdowns();
      }
    }

    // Fetch Top Content if needed
    if (isContentTab && (needsRefresh || contentTabChanged)) {
      this.fetchTopContent();
    }

    // Fetch Content Stats if needed
    if (isContentTab && needsRefresh) {
      this.fetchContentStats();
    }

    // Account changed - refetch profile (Global)
    if (accountId && accountId !== prevAccountId) {
      this.fetchProfile();
    }
  }

  fetchAccounts = async () => {
    const accountId = this.props.params?.accountId;

    // Use existing accounts if available to avoid refetch
    let accountsData = this.state.accounts;
    if (accountsData.length === 0) {
      this.setState({ loadingAccounts: true });
      try {
        const response = await getConnectedAccounts();
        accountsData = response.data || [];

        this.setState({ accounts: accountsData, loadingAccounts: false });
      } catch (error) {
        logError("Failed to fetch accounts", error);
        this.setState({ loadingAccounts: false });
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

      // --- DATE RANGE LOGIC MOVED HERE ---
      // Preserve current activePreset/dates unless we need to force reset (e.g. Insta logic)
      // But if it's the FIRST load (no current startDate), we use default.
      // If switching accounts, we might want to keep the range OR reset depending on logic.
      // User requested: "If switching to instagram ... and date > 30 days ... reset to 28 days"

      let { activePreset, startDate, endDate } = this.state;

      // If internal state is empty (first load), initialize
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
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Check if startDate is older than 30 days ago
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
      // NOTE: We REMOVED the callbacks (fetchMetrics, etc.) here.
      // The state update above will trigger componentDidUpdate,
      // which detects 'accountChanged' or 'dateChanged' and calls fetching logic.
    }
  };

  fetchMetricsAndChart = async () => {
    const accountId = this.props.params?.accountId;
    const { account, startDate, endDate, activeContentTab } = this.state;
    let { selectedMetric } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ loadingMetrics: true });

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
        // Stop metrics skeleton immediately
        this.setState({ metrics: insightsData, loadingMetrics: false });

        // Logic to auto-focus first metric if none selected or if we want to reset
        // Check if current selectedMetric exists in new data? If not, pick first.
        // Or if we want to explicitly select the first one always on tab change (implied by "focus metric đầu tiên")

        const availableKeys = Object.keys(insightsData);
        if (availableKeys.length > 0) {
          // Preferred priority order
          const PREFERRED_ORDER = [
            "views",
            "reach",
            "interactions",
            "engagement",
            "followers",
          ];
          const firstMetric =
            PREFERRED_ORDER.find((k) => availableKeys.includes(k)) ||
            availableKeys[0];

          // If no metric selected, or current selection invalid, or forcing re-selection (optional context)
          // For now, let's keep selection if valid, else pick first.
          // But user said: "focus metric đâu tiên -> focus thì tự động call api"
          // implies implied sequence.

          if (!selectedMetric || !insightsData[selectedMetric]) {
            selectedMetric = firstMetric;
            this.setState({ selectedMetric });
          }
        }
      } else {
        this.setState({ loadingMetrics: false });
      }

      // Now fetch chart for the specific metric
      if (selectedMetric) {
        await this.fetchMetricChart(selectedMetric);
      }
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch metrics", error);
      this.setState({ loadingMetrics: false });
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

      // NEW: Calling separate API for engagement breakdown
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
        // API returns {success: true, data: {...}} wrapper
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

  /**
   * Fetch chart data for a specific metric
   * NEW: Uses dedicated metric-chart API endpoint
   */
  fetchMetricChart = async (metric) => {
    const accountId = this.props.params?.accountId;
    const { startDate, endDate, activeContentTab } = this.state;

    if (!accountId || !metric) return;

    this.setState({ loadingChart: true }); // Start chart skeleton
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

            // If breakdown has time-series data, merge into main chart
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
      this.setState({ loadingChart: false }); // Stop chart skeleton
    }
  };

  /**
   * Get user-friendly label for metric
   */
  getMetricLabel = (metric) => {
    const labels = {
      views: "Views",
      interactions: "Interactions",
      engagement: "Engagement",
      reach: "Reach",
      impressions: "Impressions",
      follows: "Follows",
      followers: "Followers",
      threeSecondViews: "3-Second Views",
      watchTime: "Watch Time",
      profileViews: "Profile Views",
    };
    return labels[metric] || metric;
  };

  fetchTopContent = async () => {
    const accountId = this.props.params?.accountId;
    const { account, activeContentTab, startDate, endDate } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ loadingContent: true });
    try {
      // Convert dates to Unix timestamps (seconds)
      const since = startDate
        ? Math.floor(startDate.getTime() / 1000)
        : undefined;
      const until = endDate ? Math.floor(endDate.getTime() / 1000) : undefined;

      const topRes = await insightsService.getTopContent(accountId, {
        limit: 10,
        sortBy: "views",
        contentType: activeContentTab,
        since,
        until,
      });
      if (!topRes.success) {
        throw new Error(topRes.message || "Failed to fetch top content");
      }

      // Normalize response structure (V1 wrap vs V2 nested vs V2 unwrapped)
      let items = [];
      const data = topRes.data;

      if (data?.items) {
        // V2 Structure { items: [...], total: ... }
        items = data.items;
      } else if (data?.data?.items) {
        // Wrapped Response { data: { items: [...] } }
        items = data.data.items;
      } else if (Array.isArray(data)) {
        // Legacy Array
        items = data;
      }

      this.setState({ topContent: items || [] });
    } catch (error) {
      logError("[InsightsDashboard] Failed to fetch top content", error);
      this.setState({ topContent: [] });
    } finally {
      this.setState({ loadingContent: false });
    }
  };

  fetchContentStats = async () => {
    const accountId = this.props.params?.accountId;
    const { account, startDate, endDate } = this.state;

    if (!accountId || !account) return;
    if (this.state.activeMainTab !== "content") return;

    this.setState({ loadingStats: true });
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
      // Normalize response structure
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
      this.setState({ loadingStats: false });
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

        // Refresh accounts list to get updated avatar from database
        // This ensures the account selector shows the fresh avatar
        try {
          const freshAccounts = await getConnectedAccounts();

          this.setState({ accounts: freshAccounts.data || [] });
        } catch (accountsError) {
          logInfo(
            "Failed to refresh accounts after profile fetch",
            accountsError,
          );
          // Don't fail the whole operation if accounts refresh fails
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
    // Check if TikTok - show warning modal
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

    // ONLY Navigate. Do not set state locally.
    // Let componentDidUpdate detect the ID change and call fetchAccounts.
    // fetchAccounts will then handle state updates (platform, dates, etc).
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
      // Fetch chart data for newly selected metric
      if (newMetric) {
        this.fetchMetricChart(newMetric);
      }
    });
  };

  getPeriod = () => {
    const { startDate, endDate } = this.state;
    if (!startDate || !endDate) return "day";
    const diffDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) return "day";
    if (diffDays <= 7) return "week";
    return "days_28";
  };

  getTopContentTitle = () => {
    const { activeContentTab } = this.state;
    const titles = {
      all: "Top content by views",
      posts: "Top posts by views",
      stories: "Top stories by views",
      reels: "Top reels by views",
    };
    return titles[activeContentTab] || "Top content by views";
  };

  buildInteractionsChartData = () => {
    const { metrics } = this.state;
    if (!metrics?.dailyInteractions) return [];

    const { likes, comments, shares, saves, replies } =
      metrics.dailyInteractions;
    const baseData = likes || [];
    return baseData.map((item, idx) => {
      const d = new Date(item.date);
      const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
      return {
        date: dateStr,
        likes: item.value || 0,
        comments: comments?.[idx]?.value || 0,
        shares: shares?.[idx]?.value || 0,
        saves: saves?.[idx]?.value || 0,
        replies: replies?.[idx]?.value || 0,
      };
    });
  };

  render() {
    const accountId = this.props.params?.accountId;
    const {
      accounts,
      platform,
      loadingMetrics,
      loadingContent,
      loadingStats,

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
      loadingProfile, // Destructure loadingProfile
      showTikTokWarning,
      account,
    } = this.state;

    // Map API profile data to ProfileCard format
    // Fallback to active account data if profile details not yet loaded,
    // ensuring the Header/Selector is always visible.
    const activeAccount = this.state.account;
    const mappedProfile = profileData
      ? {
          name: profileData.name,
          username: profileData.username,
          avatar: profileData.avatarUrl,
          description: profileData.about,
          followers: profileData.followersCount,
          following: profileData.followingCount,
          postsCount: profileData.postCount || profileData.media_count,
          pageLikes: profileData.fanCount,
          platform: platform,
          website: profileData.website,
        }
      : activeAccount
        ? {
            name: activeAccount.name,
            username: activeAccount.username,
            avatar: activeAccount.avatar || activeAccount.picture, // Handle different API formats
            platform: platform,
            // Stats will be undefined and thus hidden by ProfileCard, which is desired for loading state
          }
        : null;

    if (!accountId) {
      if (this.state.loadingAccounts) {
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
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-[var(--color-surface)] rounded-[var(--radius-xl)] max-w-md w-full p-6 shadow-2xl ring-1 ring-white/10">
                <div className="flex items-start gap-5">
                  <div className="flex-shrink-0 p-3 bg-[var(--color-secondary)] rounded-full">
                    <FaTiktok className="w-6 h-6 text-[var(--color-text-main)]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-2">
                      TikTok Insights Not Available
                    </h3>
                    <div className="text-sm text-[var(--color-text-secondary)] space-y-3 leading-relaxed">
                      <p>
                        TikTok API currently does not provide insights/analytics
                        data for third-party applications.
                      </p>
                      <div className="bg-[var(--color-background)] p-3 rounded-[var(--radius-lg)] border border-[var(--color-border)]">
                        <p className="font-semibold text-[var(--color-text-main)] mb-1">
                          Hidden Metrics:
                        </p>
                        <ul className="list-disc list-inside space-y-1 text-[var(--color-text-muted)]">
                          <li>Views, Likes, Comments, Shares</li>
                          <li>Engagement rate</li>
                        </ul>
                      </div>
                      <p>Please visit TikTok Creator Center for details.</p>
                    </div>
                    <div className="mt-6 flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() =>
                          this.setState({ showTikTokWarning: false })
                        }
                        className="flex-1"
                      >
                        Close
                      </Button>
                      <Button
                        variant="primary"
                        onClick={() => {
                          window.open(
                            "https://www.tiktok.com/creator-center/",
                            "_blank",
                          );
                          this.setState({ showTikTokWarning: false });
                        }}
                        className="flex-1"
                      >
                        Open Creator Center
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 space-y-4 bg-[var(--color-background)]">
            {/* Profile Info - With Integrated Controls */}
            <ProfileCard
              profile={mappedProfile}
              loading={loadingProfile}
              className="mb-4 bg-[var(--color-surface)] border-b border-[var(--color-border)] pb-6 shadow-sm rounded-[var(--radius-xl)] border"
              renderName={
                <AccountSelector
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

            {/* Render Content Only When Account Synced */}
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
                  <>
                    <ContentTabs
                      activeTab={activeContentTab}
                      onTabChange={this.handleContentTabChange}
                      platform={platform}
                    />

                    <MetricsRow
                      platform={platform}
                      period={this.getPeriod()}
                      activeTab={activeContentTab}
                      data={metrics}
                      loading={loadingMetrics}
                      selectedMetric={selectedMetric}
                      onMetricSelect={this.handleMetricSelect}
                    />

                    {selectedMetric === "interactions" &&
                    platform === "instagram" &&
                    metrics?.dailyInteractions ? (
                      <TrendChart
                        platform={platform}
                        data={this.buildInteractionsChartData()}
                        loading={loadingMetrics}
                        title="Interactions Breakdown"
                        selectedMetric={selectedMetric}
                      />
                    ) : (
                      <TrendChart
                        platform={platform}
                        data={chartData}
                        loading={this.state.loadingChart}
                        title={`Change in ${this.getMetricLabel(selectedMetric)}`}
                        selectedMetric={selectedMetric}
                        breakdowns={this.state.metricBreakdowns}
                        trend={this.state.metricTrend}
                      />
                    )}

                    {/* Dynamic Demographic Breakdowns from new API */}
                    {this.state.metricBreakdowns && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                        {this.state.metricBreakdowns.gender && (
                          <Card>
                            <InstagramBreakdownChart
                              title="Gender"
                              data={this.state.metricBreakdowns.gender.map(
                                (item) => ({
                                  dimension:
                                    item.label === "Male" ? "POST" : "STORY", // just for color mapping
                                  name:
                                    item.label === "Male" ? "Male" : "Female",
                                  value: item.value || 0,
                                }),
                              )}
                              loading={
                                loadingMetrics || this.state.loadingChart
                              }
                            />
                          </Card>
                        )}
                        {this.state.metricBreakdowns.age && (
                          <Card>
                            <InstagramBreakdownChart
                              title="Age"
                              data={this.state.metricBreakdowns.age.map(
                                (item) => ({
                                  dimension: "other",
                                  name: item.label,
                                  value: item.value || 0,
                                }),
                              )}
                              loading={
                                loadingMetrics || this.state.loadingChart
                              }
                            />
                          </Card>
                        )}
                      </div>
                    )}

                    {/* Top Content Grid - Row 1 (Full Width) */}
                    <div className="mb-6">
                      <TopContentGrid
                        platform={platform}
                        items={topContent}
                        loading={loadingContent}
                        title={this.getTopContentTitle()}
                        onItemClick={(post) =>
                          this.setState({ selectedPost: post })
                        }
                      />
                    </div>

                    {platform === "instagram" ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4">
                          <Card>
                            <ContentFormatsChart
                              platform={platform}
                              data={contentStats}
                              loading={loadingStats}
                              title="Top content formats"
                            />
                          </Card>
                        </div>

                        {/* Breakdown Charts */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Card>
                            <EngagementBreakdownChart
                              data={this.state.engagementBreakdown || {}}
                              title="Engagement Breakdown"
                              loading={loadingMetrics}
                            />
                          </Card>

                          <Card>
                            <InstagramBreakdownChart
                              title="Views by Content Type"
                              data={
                                this.state.viewsBreakdown?.byContentType?.map(
                                  (item) => {
                                    let dimension = item.type.toUpperCase();
                                    if (
                                      dimension === "POST" ||
                                      dimension === "IM%SAME%" ||
                                      dimension === "VIDEO"
                                    )
                                      dimension = "POST";
                                    if (dimension === "REEL")
                                      dimension = "REELS";
                                    if (dimension === "STORY")
                                      dimension = "STORY";

                                    return {
                                      dimension,
                                      name: dimension,
                                      value: item.value,
                                    };
                                  },
                                ) || []
                              }
                              type="views_by_type"
                              loading={loadingMetrics}
                            />
                          </Card>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4">
                        <Card>
                          <ContentFormatsChart
                            platform={platform}
                            data={contentStats}
                            loading={loadingStats}
                            title="Top content formats"
                          />
                        </Card>
                      </div>
                    )}
                  </>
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
                onClose={() => this.setState({ selectedPost: null })}
              />
            )}
          </div>
        </div>
      </APIErrorBoundary>
    );
  }
}

const InsightsDashboardWithRouter = withRouter(
  withApiState()(InsightsDashboard),
);
export default InsightsDashboardWithRouter;
