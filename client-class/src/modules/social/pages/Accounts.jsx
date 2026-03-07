import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { FaFacebook, FaInstagram, FaTiktok } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import {
  HiChevronDown,
  HiUserAdd,
  HiUsers,
  HiXCircle,
} from "react-icons/hi";
import { HiUserGroup } from "react-icons/hi2";

import { AccountGroupManager, AccountTable } from "../features/accounts/account";
import {
  disconnectAccount,
  getConnectedAccounts,
} from "../services/accountService";
import { ConfirmModal } from "../features/shared/modals";
import {
  Alert,
  Button,
  Dropdown,
  InstagramGradientIcon,
  Pagination,
} from "../features/shared/ui";
import { SearchInput } from "../features/shared/filter";
import { withUser } from "../hoc";
import { accountGroupsService } from "../services/accountGroupsService";
import { connectFacebookAccount } from "../utils/facebookOAuth";
import { connectGoogleAccount } from "../utils/googleOAuth";
import { logError } from "../utils/logger";
import { getPlatformConfig } from "../utils/platformUtils";
import { getAllPlatformIds } from "../constants/platformConfig";
import { connectTikTokAccount } from "../utils/tiktokOAuth";

const SEARCH_DEBOUNCE_MS = 500;
const GROUPS_FETCH_LIMIT = 100;

class Accounts extends Component {
  constructor(props) {
    super(props);
    this.state = {
      socialAccounts: [],
      isLoading: true,
      error: null,
      isConnectMenuOpen: false,
      isLimitMenuOpen: false,
      page: 1,
      limit: 10,
      totalPages: 1,
      searchQuery: "",
      showDisconnectConfirm: false,
      selectedPlatform: "all",
      disconnectingAccountId: null,
      showGroupManager: false,
      accountGroups: [],
      selectedGroupFilter: null,
    };
    this.connectMenuRef = React.createRef();
  }

  componentDidMount() {
    this.fetchAccounts();
    this.fetchGroups();
    document.addEventListener("click", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("click", this.handleClickOutside);
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.user !== this.props.user) {
      this.fetchAccounts();
    }
  }

  handleClickOutside = (event) => {
    if (
      this.connectMenuRef.current &&
      !this.connectMenuRef.current.contains(event.target)
    ) {
      this.setState({ isConnectMenuOpen: false });
    }
  };

  fetchAccounts = async () => {
    const { user } = this.props;
    const { page, limit, searchQuery } = this.state;

    if (!user) {
      this.setState({ isLoading: false, socialAccounts: [] });
      return;
    }

    this.setState({ isLoading: true, error: null });
    try {
      const response = await getConnectedAccounts(page, limit, searchQuery);
      let socialAccounts = [];
      let totalPages = 1;

      if (response.meta) {
        socialAccounts = response.data;
        totalPages = response.meta.totalPages;
      } else {
        socialAccounts = response.data || [];
      }

      this.setState({ socialAccounts, totalPages, isLoading: false });
    } catch (error) {
      logError("Failed to load social accounts", error);
      this.setState({
        error: error.message || "Failed to load social accounts",
        isLoading: false,
      });
    }
  };

  fetchGroups = async () => {
    try {
      const result = await accountGroupsService.getGroups({ limit: GROUPS_FETCH_LIMIT });
      this.setState({ accountGroups: result.data || [] });
    } catch (error) {
      logError("Failed to load account groups", error);
    }
  };

  getGroupsForAccount = (accountId) => {
    const { accountGroups } = this.state;
    return accountGroups.filter((g) => g.accountIds?.includes(accountId));
  };

  handlePageChange = (newPage) => {
    this.setState({ page: newPage }, () => {
      this.fetchAccounts();
    });
  };

  handleSearchChange = (event) => {
    const query = event.target.value;
    this.setState({ searchQuery: query });

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    this.searchTimeout = setTimeout(() => {
      this.setState({ page: 1 }, () => {
        this.fetchAccounts();
      });
    }, SEARCH_DEBOUNCE_MS);
  };

  handleLimitChange = (newLimit) => {
    this.setState({ limit: newLimit, page: 1, isLimitMenuOpen: false }, () => {
      this.fetchAccounts();
    });
  };

  handleConnectFacebook = async () => {
    this.setState({ isConnectMenuOpen: false });
    const { user } = this.props;

    if (!user) {
      toast.error("Please login first");
      return;
    }

    const loadingToast = toast.loading("Connecting to Facebook...");

    try {
      const result = await connectFacebookAccount(user.uid);
      toast.success(
        `Successfully connected ${result.count} Facebook/Instagram account(s)!`,
        { id: loadingToast },
      );
      this.fetchAccounts();
    } catch (error) {
      logError("[Accounts] Failed to connect Facebook account", error);
      toast.error(error.message || "Failed to connect Facebook account", {
        id: loadingToast,
      });
    }
  };

  handleConnectGoogle = async () => {
    this.setState({ isConnectMenuOpen: false });
    const { user } = this.props;

    if (!user) {
      toast.error("Please login first");
      return;
    }

    const loadingToast = toast.loading("Connecting to Google Business...");

    try {
      const result = await connectGoogleAccount(user.uid);
      toast.success(
        `Successfully connected ${result.count} Google Business location(s)!`,
        { id: loadingToast },
      );
      this.fetchAccounts();
    } catch (error) {
      logError("[Accounts] Failed to connect Google account", error);
      toast.error(error.message || "Failed to connect Google Business", {
        id: loadingToast,
      });
    }
  };

  handleConnectTikTok = async () => {
    this.setState({ isConnectMenuOpen: false });
    const { user } = this.props;

    if (!user) {
      toast.error("Please login first");
      return;
    }

    const loadingToast = toast.loading("Connecting to TikTok...");

    try {
      const result = await connectTikTokAccount(user.uid);
      toast.success(
        `Successfully connected ${result.count} TikTok account(s)!`,
        { id: loadingToast },
      );
      this.fetchAccounts();
    } catch (error) {
      logError("[Accounts] Failed to connect TikTok account", error);
      toast.error(error.message || "Failed to connect TikTok", {
        id: loadingToast,
      });
    }
  };

  handleDisconnect = async (accountId) => {
    this.setState({
      showDisconnectConfirm: true,
      disconnectingAccountId: accountId,
    });
  };

  confirmDisconnect = async () => {
    const { disconnectingAccountId } = this.state;
    this.setState({ showDisconnectConfirm: false });

    if (!disconnectingAccountId) return;

    try {
      await disconnectAccount(disconnectingAccountId);
      toast.success("Account disconnected successfully!");
      this.fetchAccounts();
    } catch (error) {
      logError("Failed to disconnect account", error);
      toast.error("Failed to disconnect account. Please try again.");
    } finally {
      this.setState({ disconnectingAccountId: null });
    }
  };

  handleOpenGroupManager = () => {
    this.setState({ showGroupManager: true });
  };

  handleCloseGroupManager = () => {
    this.setState({ showGroupManager: false });
    this.fetchGroups();
  };

  handleToggleConnectMenu = () => {
    this.setState((prev) => ({ isConnectMenuOpen: !prev.isConnectMenuOpen }));
  };

  handleCloseConnectMenu = () => {
    this.setState({ isConnectMenuOpen: false });
  };

  handleDismissError = () => {
    this.setState({ error: null });
  };

  handleSelectAllPlatform = () => {
    this.setState({ selectedPlatform: "all" });
  };

  handleSelectPlatform = (e) => {
    this.setState({ selectedPlatform: e.currentTarget.dataset.platform });
  };

  handleSelectGroupFilter = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    const { accountGroups, selectedGroupFilter } = this.state;
    const group = accountGroups.find((g) => g.id === groupId);
    this.setState({
      selectedGroupFilter: selectedGroupFilter?.id === groupId ? null : group,
    });
  };

  handleToggleLimitMenu = () => {
    this.setState((prev) => ({ isLimitMenuOpen: !prev.isLimitMenuOpen }));
  };

  handleCloseLimitMenu = () => {
    this.setState({ isLimitMenuOpen: false });
  };

  handleCancelDisconnect = () => {
    this.setState({ showDisconnectConfirm: false, disconnectingAccountId: null });
  };

  buildConnectDropdownItems = () => [
    {
      label: "Facebook & Instagram",
      description: "Connect Pages and Business accounts",
      icon: <FaFacebook className="w-5 h-5 text-[#1877F2]" />,
      iconBg: "bg-blue-50 group-hover:bg-blue-100",
      iconColor: "",
      onClick: this.handleConnectFacebook,
    },
    {
      label: "Google Business",
      description: "Connect Business locations",
      icon: <FcGoogle className="w-5 h-5" />,
      iconBg: "bg-emerald-50 group-hover:bg-emerald-100",
      iconColor: "",
      onClick: this.handleConnectGoogle,
    },
    {
      label: "TikTok Business",
      description: "Connect TikTok account",
      icon: <FaTiktok className="w-4 h-4 text-black" />,
      iconBg: "bg-slate-100 group-hover:bg-slate-200",
      iconColor: "",
      onClick: this.handleConnectTikTok,
    },
  ];

  buildLimitDropdownItems = () =>
    [5, 10, 20, 50].map((limitValue) => ({
      label: `${limitValue} rows`,
      active: this.state.limit === limitValue,
      onClick: () => this.handleLimitChange(limitValue),
    }));

  renderPlatformIcon = (platform, isActive) => {
    switch (platform) {
      case "facebook":
        return (
          <FaFacebook
            size={20}
            className={`transition-colors ${isActive ? "text-[#1877F2]" : "text-slate-400"}`}
          />
        );
      case "instagram":
        return isActive ? (
          <InstagramGradientIcon size={20} />
        ) : (
          <FaInstagram size={20} className="text-slate-400" />
        );
      case "tiktok":
        return (
          <FaTiktok
            size={18}
            className={`transition-colors ${isActive ? "text-[#000000]" : "text-slate-400"}`}
          />
        );
      case "google":
        return (
          <FcGoogle
            size={20}
            className={`transition-all ${isActive ? "" : "grayscale opacity-60"}`}
          />
        );
      default:
        return null;
    }
  };

  render() {
    const {
      socialAccounts,
      isLoading,
      error,
      isConnectMenuOpen,
      selectedPlatform,
      selectedGroupFilter,
    } = this.state;

    let filteredAccounts =
      selectedPlatform === "all"
        ? socialAccounts
        : socialAccounts.filter((a) => a.provider.includes(selectedPlatform));

    if (selectedGroupFilter) {
      const groupAccountIds = new Set(selectedGroupFilter.accountIds || []);
      filteredAccounts = filteredAccounts.filter((a) =>
        groupAccountIds.has(a.id),
      );
    }

    const stats = {
      total: socialAccounts?.length || 0,
      facebook:
        socialAccounts?.filter((a) => a.provider === "facebook_page").length ||
        0,
      instagram:
        socialAccounts?.filter((a) => a.provider === "instagram_business")
          .length || 0,
      google:
        socialAccounts?.filter((a) => a.provider === "google_business")
          .length || 0,
      tiktok:
        socialAccounts?.filter((a) => a.provider === "tiktok_business")
          .length || 0,
    };

    const dropdownItems = this.buildConnectDropdownItems();

    return (
      <div className="min-h-screen pb-12 w-full">
        <div className="flex flex-col sm:flex-row gap-6 sm:justify-between sm:items-center mb-8">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Accounts
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Manage your connected social accounts and groups.
              </p>
            </div>
          </div>

          <div ref={this.connectMenuRef}>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                icon={<HiUserGroup className="w-5 h-5" />}
                onClick={this.handleOpenGroupManager}
                className="bg-white"
              >
                Groups
              </Button>
              <Dropdown
                trigger={
                  <Button
                    variant="primary"
                    icon={<HiUserAdd className="w-5 h-5" />}
                    onClick={this.handleToggleConnectMenu}
                  >
                    Connect Account
                  </Button>
                }
                items={dropdownItems}
                isOpen={isConnectMenuOpen}
                onClose={this.handleCloseConnectMenu}
                align="right"
                width="w-80"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3 mb-6">
            <HiXCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-red-800 mb-1">
                Error Loading Accounts
              </h4>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={this.handleDismissError}
              className="text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-red-100 transition-colors"
              title="Dismiss"
            >
              <HiXCircle className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="w-full lg:w-64 flex-shrink-0 space-y-6 sticky top-24">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">
                Platforms
              </h3>
              <div className="flex flex-col gap-1">
                <button
                  onClick={this.handleSelectAllPlatform}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 group ${
                    this.state.selectedPlatform === "all"
                      ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 font-medium"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${this.state.selectedPlatform === "all" ? "bg-slate-100 text-slate-700" : "bg-transparent text-slate-400"}`}
                    >
                      <HiUsers size={16} />
                    </div>
                    <span className="text-sm">All Accounts</span>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${this.state.selectedPlatform === "all" ? "bg-slate-100 text-slate-700" : "bg-transparent text-slate-400"}`}
                  >
                    {stats.total}
                  </span>
                </button>

                {getAllPlatformIds().map(
                  (platform) => {
                    const config = getPlatformConfig(platform);
                    const count = stats[platform];
                    const isActive = this.state.selectedPlatform === platform;

                    return (
                      <button
                        key={platform}
                        onClick={this.handleSelectPlatform}
                        data-platform={platform}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 group ${
                          isActive
                            ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 font-medium"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${isActive ? "bg-slate-50" : "bg-transparent"}`}
                          >
                            {this.renderPlatformIcon(
                              platform,
                              isActive || true,
                            )}
                          </div>
                          <span className="text-sm">{config.label}</span>
                        </div>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${isActive ? "bg-slate-100 text-slate-700" : "bg-transparent text-slate-400"}`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {this.state.accountGroups.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">
                  Account Groups
                </h3>
                <div className="flex flex-col gap-1">
                  {this.state.accountGroups.map((group) => {
                    const isActive =
                      this.state.selectedGroupFilter?.id === group.id;
                    return (
                      <button
                        key={group.id}
                        onClick={this.handleSelectGroupFilter}
                        data-group-id={group.id}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 group ${
                          isActive
                            ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 font-medium"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="w-2 h-2 rounded-full ring-2 ring-offset-1 ring-transparent"
                            style={{
                              backgroundColor: group.color || "#94A3B8",
                              ringColor: isActive ? group.color : "transparent",
                            }}
                          />
                          <span className="text-sm truncate">{group.name}</span>
                        </div>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${isActive ? "bg-slate-100 text-slate-700" : "bg-transparent text-slate-400"}`}
                        >
                          {group.accountCount || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1 w-full sm:w-72">
                  <SearchInput
                    placeholder="Search accounts..."
                    value={this.state.searchQuery}
                    onChange={this.handleSearchChange}
                    className="rounded-lg border-gray-200 focus:border-slate-400 focus:ring-slate-200 transition-all font-sans"
                  />
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center">
                  <Dropdown
                    trigger={
                      <button
                        onClick={this.handleToggleLimitMenu}
                        className="flex items-center gap-2 bg-white border border-gray-200 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:border-slate-300 transition-all shadow-sm"
                      >
                        Show {this.state.limit} rows
                        <HiChevronDown className="w-3 h-3 text-slate-400" />
                      </button>
                    }
                    items={this.buildLimitDropdownItems()}
                    isOpen={this.state.isLimitMenuOpen}
                    onClose={this.handleCloseLimitMenu}
                    align="right"
                    width="w-32"
                  />
                </div>
              </div>

              {isLoading ? (
                <div className="p-8 space-y-6">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="flex gap-4 p-4 border border-gray-100 rounded-lg animate-pulse"
                    >
                      <div className="h-10 w-10 bg-gray-100 rounded-full" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-3 w-1/4 bg-gray-100 rounded" />
                        <div className="h-2 w-1/3 bg-gray-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="m-6">
                  <Alert
                    variant="error"
                    title="Error loading accounts"
                    message={error}
                  />
                </div>
              ) : (
                <AccountTable
                  socialAccounts={filteredAccounts}
                  onDisconnect={this.handleDisconnect}
                  accountGroups={this.state.accountGroups}
                />
              )}

              {!isLoading && !error && (
                <div className="bg-gray-50/50 border-t border-gray-200">
                  <Pagination
                    currentPage={this.state.page}
                    totalPages={this.state.totalPages}
                    onPageChange={this.handlePageChange}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <ConfirmModal
          isOpen={this.state.showDisconnectConfirm}
          onClose={this.handleCancelDisconnect}
          onConfirm={this.confirmDisconnect}
          title="Disconnect Account"
          message="Are you sure you want to disconnect this account? You will need to reconnect it to manage posts again."
          confirmText="Disconnect"
          cancelText="Cancel"
          type="warning"
        />

        {this.state.showGroupManager && (
          <AccountGroupManager
            accounts={socialAccounts}
            onClose={this.handleCloseGroupManager}
          />
        )}
      </div>
    );
  }
}
const EnhancedAccounts = withUser(Accounts);
export default EnhancedAccounts;
