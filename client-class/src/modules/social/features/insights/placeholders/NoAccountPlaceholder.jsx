import { Component } from "react";

import {
  HiChevronLeft,
  HiChevronRight,
  HiMagnifyingGlass,
  HiUserGroup,
} from "react-icons/hi2";

import PlatformBadge from "../../shared/badges/PlatformBadge";
import AccountAvatar from "../../accounts/account/AccountAvatar";
import ConfirmModal from "../../shared/modals/ConfirmModal";
import {
  formatAccountDisplayName,
  formatProviderLabel,
} from "../../../utils/platformUtils";
import { PLATFORM_CONFIG } from "../../../constants/platformConfig";

const ITEMS_PER_PAGE = 12;
const SEARCH_VISIBILITY_THRESHOLD = 4;
const MAX_VISIBLE_PAGES = 5;
const PAGINATION_CENTER_OFFSET = 3;

class NoAccountPlaceholder extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchQuery: "",
      showTikTokWarning: false,
      activeTab: "all",
      selectedGroupId: null,
      currentPage: 1,
      itemsPerPage: ITEMS_PER_PAGE,
    };
  }

  handleSearchChange = (e) => {
    this.setState({ searchQuery: e.target.value, currentPage: 1 });
  };

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab, currentPage: 1 });
  };

  handleGroupFilter = (groupId) => {
    this.setState((prev) => ({
      selectedGroupId: prev.selectedGroupId === groupId ? null : groupId,
      currentPage: 1,
    }));
  };

  handlePageChange = (newPage) => {
    this.setState({ currentPage: newPage });
  };

  handleTabClick = (e) => {
    const tabId = e.currentTarget.dataset.tabId;
    this.handleTabChange(tabId);
  };

  handleGroupFilterClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    this.handleGroupFilter(groupId);
  };

  handleClearGroupFilter = () => {
    this.setState({ selectedGroupId: null });
  };

  handleAccountCardClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    const { accounts = [] } = this.props;
    const account = accounts.find((a) => a.id === accountId);
    if (account) this.handleAccountClick(account);
  };

  handlePrevPage = () => {
    this.setState((prev) => ({ currentPage: prev.currentPage - 1 }));
  };

  handleNextPage = () => {
    this.setState((prev) => ({ currentPage: prev.currentPage + 1 }));
  };

  handlePageClick = (e) => {
    const page = Number(e.currentTarget.dataset.page);
    this.handlePageChange(page);
  };

  handleCloseTikTokWarning = () => {
    this.setState({ showTikTokWarning: false });
  };

  handleConfirmTikTokWarning = () => {
    window.open("https://www.tiktok.com/creator-center/", "_blank");
    this.setState({ showTikTokWarning: false });
  };

  handleAccountClick = (account) => {
    const { onSelectAccount } = this.props;

    if (
      account.provider === "tiktok" ||
      account.provider === "tiktok_business"
    ) {
      this.setState({ showTikTokWarning: true });
      return;
    }

    if (onSelectAccount) {
      onSelectAccount(account);
    }
  };

  filterAccounts = (accounts) => {
    const { searchQuery } = this.state;
    if (!searchQuery.trim()) return accounts;
    return accounts.filter((a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  };

  render() {
    const { accounts = [], accountGroups = [] } = this.props;
    const {
      searchQuery,
      showTikTokWarning,
      activeTab,
      selectedGroupId,
      currentPage,
      itemsPerPage,
    } = this.state;

    const searchedAccounts = this.filterAccounts(accounts);

    let filteredAccounts = searchedAccounts.filter((account) => {
      if (activeTab === "all") return true;
      if (activeTab === "facebook") return account.provider === "facebook_page";
      if (activeTab === "instagram")
        return account.provider === "instagram_business";
      if (activeTab === "tiktok")
        return (
          account.provider === "tiktok" ||
          account.provider === "tiktok_business"
        );
      return true;
    });

    if (selectedGroupId) {
      const group = accountGroups.find((g) => g.id === selectedGroupId);
      if (group && group.accountIds) {
        filteredAccounts = filteredAccounts.filter(
          (acc) =>
            group.accountIds.includes(acc.id) ||
            group.accountIds.includes(acc.providerId),
        );
      }
    }

    const totalPages = Math.ceil(filteredAccounts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedAccounts = filteredAccounts.slice(
      startIndex,
      startIndex + itemsPerPage,
    );

    const hasAccounts = accounts.length > 0;

    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-800">Insights</h1>
            <p className="text-slate-500 text-sm mt-1">
              Choose a social account to view insights data.
            </p>
          </div>

          {hasAccounts ? (
            <>
              {accounts.length > SEARCH_VISIBILITY_THRESHOLD && (
                <div className="mb-8 max-w-md">
                  <div className="relative group">
                    <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      type="text"
                      placeholder="Search accounts..."
                      value={searchQuery}
                      onChange={this.handleSearchChange}
                      className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
                    />
                  </div>
                </div>
              )}
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: "All Accounts" },
                    ...Object.values(PLATFORM_CONFIG)
                      .filter(c => c.id !== 'google')
                      .map(c => ({
                        id: c.id,
                        label: c.name === 'Facebook' ? 'Facebook Pages' : c.name,
                        platform: c.id,
                      })),
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      data-tab-id={tab.id}
                      onClick={this.handleTabClick}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        activeTab === tab.id
                          ? "bg-white text-slate-900 ring-1 ring-slate-900 shadow-sm font-bold"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {tab.platform && (
                          <PlatformBadge
                            platform={tab.platform}
                            showBackground={false}
                            className="w-4 h-4"
                          />
                        )}
                        {tab.label}
                      </div>
                    </button>
                  ))}
                </div>

                {accountGroups.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <HiUserGroup className="w-4 h-4 text-slate-400" />
                    {accountGroups.map((group) => (
                      <button
                        key={group.id}
                        data-group-id={group.id}
                        onClick={this.handleGroupFilterClick}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                          selectedGroupId === group.id
                            ? "bg-white text-slate-900 ring-1 ring-slate-900 shadow-sm font-bold"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: group.color || "#94A3B8" }}
                        />
                        {group.name}
                      </button>
                    ))}
                    {selectedGroupId && (
                      <button
                        onClick={this.handleClearGroupFilter}
                        className="text-xs text-slate-400 hover:text-slate-600 ml-1 underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                {paginatedAccounts.length > 0 ? (
                  <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {paginatedAccounts.map((account) => (
                        <button
                          key={account.id}
                          type="button"
                          data-account-id={account.id}
                          onClick={this.handleAccountCardClick}
                          className={`flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200 hover:shadow-md transition-all text-left group relative ${
                            account.provider === "instagram_business"
                              ? "hover:border-pink-300"
                              : account.provider === "facebook_page"
                                ? "hover:border-blue-300"
                                : "hover:border-slate-400"
                          }`}
                        >
                          <div className="relative flex-shrink-0">
                            <AccountAvatar
                              account={account}
                              size="lg"
                              className="border-slate-100"
                            />
                            <PlatformBadge
                              platform={account.provider}
                              className="absolute -bottom-1 -right-1 w-4 h-4 shadow-sm"
                              showBackground={true}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div
                              className={`font-semibold text-slate-800 truncate text-sm transition-colors ${
                                account.provider === "instagram_business"
                                  ? "group-hover:text-pink-600"
                                  : account.provider === "facebook_page"
                                    ? "group-hover:text-blue-600"
                                    : "group-hover:text-black"
                              }`}
                            >
                              {formatAccountDisplayName(account)}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 capitalize">
                              {formatProviderLabel(account.provider)}
                            </div>
                          </div>
                          <HiChevronRight
                            className={`w-4 h-4 text-slate-300 transition-colors ${
                              account.provider === "instagram_business"
                                ? "group-hover:text-pink-500"
                                : account.provider === "facebook_page"
                                  ? "group-hover:text-blue-500"
                                  : "group-hover:text-black"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-white rounded-lg border border-dashed border-slate-200">
                    <p className="text-slate-500">
                      No accounts found matching your criteria.
                    </p>
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-slate-200 pt-6 mt-6">
                    <div className="text-sm text-slate-500">
                      Showing{" "}
                      <span className="font-medium">
                        {(currentPage - 1) * itemsPerPage + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-medium">
                        {Math.min(
                          currentPage * itemsPerPage,
                          filteredAccounts.length,
                        )}
                      </span>{" "}
                      of{" "}
                      <span className="font-medium">
                        {filteredAccounts.length}
                      </span>{" "}
                      results
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={this.handlePrevPage}
                        disabled={currentPage === 1}
                        className="p-2 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600"
                      >
                        <HiChevronLeft className="w-5 h-5" />
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from(
                          { length: Math.min(MAX_VISIBLE_PAGES, totalPages) },
                          (_, i) => {
                            let pageNum = i + 1;
                            if (totalPages > MAX_VISIBLE_PAGES && currentPage > PAGINATION_CENTER_OFFSET) {
                              pageNum = currentPage - 2 + i;
                              if (pageNum > totalPages)
                                pageNum = totalPages - (MAX_VISIBLE_PAGES - 1 - i);
                            }

                            return (
                              <button
                                key={pageNum}
                                data-page={pageNum}
                                onClick={this.handlePageClick}
                                className={`w-9 h-9 rounded-md text-sm font-medium transition-colors ${
                                  currentPage === pageNum
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          },
                        )}
                      </div>
                      <button
                        onClick={this.handleNextPage}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600"
                      >
                        <HiChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-4 text-center">
              <p className="text-amber-800 text-sm">
                No accounts are connected yet. Please connect at least one
                social media account in the Accounts page.
              </p>
            </div>
          )}
        </div>

        <ConfirmModal
          isOpen={showTikTokWarning}
          onClose={this.handleCloseTikTokWarning}
          onConfirm={this.handleConfirmTikTokWarning}
          title="TikTok Insights Unavailable"
          message={`TikTok's API currently does not provide analytics data to third-party applications.\n\nTo view your TikTok analytics, please visit TikTok Creator Center.`}
          confirmText="Open Creator Center"
          cancelText="Close"
          type="warning"
        />
      </div>
    );
  }
}

export default NoAccountPlaceholder;
