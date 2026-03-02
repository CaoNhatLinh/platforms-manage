/**
 * PostsFilter Component
 *
 * Reusable dropdown filter component for posts với tabs:
 * - Accounts: Checkbox list các accounts
 * - Platforms: Checkbox list các platforms
 *
 * Usage:
 * <PostsFilter
 *   accounts={accounts}
 *   selectedAccountIds={[]}
 *   selectedPlatform=""
 *   onApply={({ accountIds, platform }) => {}}
 * />
 */
import React, { Component } from "react";
import { HiFunnel, HiCheck, HiMagnifyingGlass } from "react-icons/hi2";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import { cn } from "@/shared/utils/uiUtils";

const PLATFORMS = [
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "google", label: "Google Business" },
];

class PostsFilter extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
      activeTab: "accounts",
      searchQuery: "",
      // Local state để apply khi user click Apply
      selectedAccountIds: [...(props.selectedAccountIds || [])],
      selectedPlatform: props.selectedPlatform || "",
    };
    this.dropdownRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (event) => {
    if (
      this.dropdownRef.current &&
      !this.dropdownRef.current.contains(event.target)
    ) {
      this.setState({ isOpen: false });
    }
  };

  toggleDropdown = () => {
    this.setState((prev) => ({
      isOpen: !prev.isOpen,
      // Reset local state to props when opening
      selectedAccountIds: [...(this.props.selectedAccountIds || [])],
      selectedPlatform: this.props.selectedPlatform || "",
    }));
  };

  handleAccountToggle = (accountId) => {
    this.setState((prev) => {
      const newIds = prev.selectedAccountIds.includes(accountId)
        ? prev.selectedAccountIds.filter((id) => id !== accountId)
        : [...prev.selectedAccountIds, accountId];
      return { selectedAccountIds: newIds };
    });
  };

  handlePlatformToggle = (platform) => {
    this.setState((prev) => ({
      selectedPlatform: prev.selectedPlatform === platform ? "" : platform,
    }));
  };

  handleSelectAllAccounts = () => {
    const { accounts = [] } = this.props;
    const allAccountIds = accounts.map((acc) => acc.id);
    this.setState({ selectedAccountIds: allAccountIds });
  };

  handleClearAll = () => {
    this.setState({
      selectedAccountIds: [],
      selectedPlatform: "",
      searchQuery: "",
    });
  };

  handleApply = () => {
    const { onApply } = this.props;
    const { selectedAccountIds, selectedPlatform } = this.state;

    if (onApply) {
      onApply({
        accountIds: selectedAccountIds,
        platform: selectedPlatform,
      });
    }

    this.setState({ isOpen: false });
  };

  getFilteredAccounts = () => {
    const { accounts = [] } = this.props;
    const { searchQuery, selectedPlatform } = this.state;

    let filtered = accounts;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (acc) =>
          acc.name?.toLowerCase().includes(query) ||
          acc.provider?.toLowerCase().includes(query),
      );
    }

    // Filter by platform in dropdown search
    if (selectedPlatform && this.state.activeTab === "accounts") {
      // Don't filter accounts by platform when showing accounts tab
    }

    return filtered;
  };

  render() {
    const {
      accounts = [],
      selectedAccountIds: propsSelectedIds = [],
      selectedPlatform: propsPlatform = "",
      buttonLabel = "Filter Posts",
      className = "",
    } = this.props;
    const {
      isOpen,
      activeTab,
      searchQuery,
      selectedAccountIds,
      selectedPlatform,
    } = this.state;

    // Tính số filter đang active (từ props)
    const activeFilterCount = propsSelectedIds.length + (propsPlatform ? 1 : 0);
    const filteredAccounts = this.getFilteredAccounts();

    return (
      <div ref={this.dropdownRef} className={cn("relative", className)}>
        {/* Filter Button */}
        <button
          onClick={this.toggleDropdown}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-md border transition-all text-sm font-medium",
            isOpen || activeFilterCount > 0
              ? "bg-blue-50 border-blue-300 text-blue-700"
              : "bg-white border-slate-300 text-slate-700 hover:border-slate-400",
          )}
        >
          <HiFunnel size={16} />
          <span className="hidden sm:inline">{buttonLabel}</span>
          <span className="sm:hidden">Filter</span>
          {activeFilterCount > 0 && (
            <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Dropdown */}
        {isOpen && (
          <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-50">
            {/* Search Input */}
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <HiMagnifyingGlass
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search account, platform..."
                  value={searchQuery}
                  onChange={(e) =>
                    this.setState({ searchQuery: e.target.value })
                  }
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-100">
              <button
                onClick={() => this.setState({ activeTab: "accounts" })}
                className={cn(
                  "flex-1 px-4 py-2 text-sm font-medium transition-colors",
                  activeTab === "accounts"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-slate-500 hover:text-slate-700",
                )}
              >
                Accounts ({accounts.length})
              </button>
              <button
                onClick={() => this.setState({ activeTab: "platforms" })}
                className={cn(
                  "flex-1 px-4 py-2 text-sm font-medium transition-colors",
                  activeTab === "platforms"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-slate-500 hover:text-slate-700",
                )}
              >
                Platforms
              </button>
            </div>

            {/* Content */}
            <div className="max-h-64 overflow-y-auto p-2">
              {activeTab === "accounts" && (
                <>
                  {/* Select All */}
                  <button
                    onClick={this.handleSelectAllAccounts}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-md mb-1"
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded border flex items-center justify-center",
                        selectedAccountIds.length === accounts.length &&
                          accounts.length > 0
                          ? "bg-blue-600 border-blue-600"
                          : "border-slate-300",
                      )}
                    >
                      {selectedAccountIds.length === accounts.length &&
                        accounts.length > 0 && (
                          <HiCheck size={12} className="text-white" />
                        )}
                    </div>
                    <span>Select All Accounts</span>
                  </button>

                  {/* Account List */}
                  {filteredAccounts.map((account) => (
                    <button
                      key={account.id}
                      onClick={() => this.handleAccountToggle(account.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 rounded-md"
                    >
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center",
                          selectedAccountIds.includes(account.id)
                            ? "bg-blue-600 border-blue-600"
                            : "border-slate-300",
                        )}
                      >
                        {selectedAccountIds.includes(account.id) && (
                          <HiCheck size={12} className="text-white" />
                        )}
                      </div>
                      <PlatformBadge
                        platform={account.provider?.split("_")[0]}
                        className="w-5 h-5"
                        showBackground={false}
                      />
                      <span className="flex-1 text-left truncate text-slate-700">
                        {account.name}
                      </span>
                    </button>
                  ))}

                  {filteredAccounts.length === 0 && (
                    <div className="text-center py-4 text-sm text-slate-400">
                      No accounts found
                    </div>
                  )}
                </>
              )}

              {activeTab === "platforms" && (
                <>
                  {PLATFORMS.map((platform) => (
                    <button
                      key={platform.id}
                      onClick={() => this.handlePlatformToggle(platform.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 rounded-md"
                    >
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center",
                          selectedPlatform === platform.id
                            ? "bg-blue-600 border-blue-600"
                            : "border-slate-300",
                        )}
                      >
                        {selectedPlatform === platform.id && (
                          <HiCheck size={12} className="text-white" />
                        )}
                      </div>
                      <PlatformBadge
                        platform={platform.id}
                        className="w-5 h-5"
                        showBackground={false}
                      />
                      <span className="flex-1 text-left text-slate-700">
                        {platform.label}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-3 border-t border-slate-100 bg-slate-50 rounded-b-lg">
              <button
                onClick={this.handleClearAll}
                className="text-sm text-slate-500 hover:text-slate-700"
              >
                Clear All
              </button>
              <button
                onClick={this.handleApply}
                className="px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default PostsFilter;
