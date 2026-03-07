import React, { Component } from "react";

import { HiCheck, HiMagnifyingGlass, HiUserGroup } from "react-icons/hi2";

import AccountAvatar from "../../../accounts/account/AccountAvatar";
import PlatformBadge from "../../../shared/badges/PlatformBadge";
import { cn } from "../../../../utils/uiUtils";
import { formatProviderLabel } from "../../../../utils/platformUtils";

class AccountSelector extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchTerm: "",
      showGroupDropdown: false,
    };
    this.groupDropdownRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutsideGroup);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutsideGroup);
  }

  handleClickOutsideGroup = (event) => {
    if (
      this.groupDropdownRef.current &&
      !this.groupDropdownRef.current.contains(event.target)
    ) {
      this.setState({ showGroupDropdown: false });
    }
  };

  handleToggle = (accountId) => {
    const { disabled, onToggleAccount } = this.props;
    if (disabled) return;
    onToggleAccount(accountId);
  };

  handleSelectGroup = (group) => {
    const { onToggleAccount, disabled } = this.props;
    if (disabled || !group.accountIds) return;

    group.accountIds.forEach((accountId) => {
      const account = this.props.socialAccounts.find(
        (a) => a.id === accountId || a.providerId === accountId,
      );

      if (account) {
        const toggleId = account.providerId || account.id;
        const isSelected = this.props.selectedAccountIds.some(
          (id) => id === account.id || id === account.providerId,
        );
        if (!isSelected) {
          onToggleAccount(toggleId);
        }
      }
    });
    this.setState({ showGroupDropdown: false });
  };

  handleSearchChange = (e) => {
    this.setState({ searchTerm: e.target.value });
  };

  handleToggleGroupDropdown = () => {
    this.setState((prev) => ({ showGroupDropdown: !prev.showGroupDropdown }));
  };

  handleSelectGroupClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    const { accountGroups } = this.props;
    const group = accountGroups.find((g) => g.id === groupId);
    if (group) this.handleSelectGroup(group);
  };

  handleAccountClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.handleToggle(accountId);
  };

  render() {
    const {
      socialAccounts,
      selectedAccountIds,
      disabled = false,
      accountGroups = [],
    } = this.props;
    const { searchTerm, showGroupDropdown } = this.state;

    const filteredAccounts = socialAccounts.filter((acc) =>
      acc.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    return (
      <div className="flex flex-col h-full bg-background/50 transition-all duration-300">
        <div className="p-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="relative group flex-1">
              <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-primary transition-colors w-4 h-4" />
              <input
                type="text"
                placeholder="Search accounts..."
                className={cn(
                  "w-full pl-9 pr-4 py-2 text-sm rounded-md transition-all",
                  "bg-surface border border-border text-text-main placeholder:text-text-muted",
                  "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary",
                )}
                value={searchTerm}
                onChange={this.handleSearchChange}
                disabled={disabled}
              />
            </div>
            {accountGroups.length > 0 && (
              <div ref={this.groupDropdownRef} className="relative">
                <button
                  onClick={this.handleToggleGroupDropdown}
                  className={cn(
                    "p-2 rounded-md border transition-all",
                    showGroupDropdown
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-surface",
                  )}
                  title="Select by group"
                  disabled={disabled}
                >
                  <HiUserGroup className="w-4 h-4 text-text-muted" />
                </button>
                {showGroupDropdown && (
                  <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden">
                    <div className="p-1.5 max-h-48 overflow-y-auto">
                      {accountGroups.map((group) => (
                        <button
                          key={group.id}
                          data-group-id={group.id}
                          onClick={this.handleSelectGroupClick}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-left"
                        >
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{
                              backgroundColor: group.color || "#94A3B8",
                            }}
                          />
                          <span className="text-sm text-slate-700 truncate flex-1">
                            {group.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {group.accountCount || 0}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-2 scrollbar-thin scrollbar-thumb-border">
          {filteredAccounts.map((account) => {
            const accountId = account.providerId || account.id;
            const isSelected = selectedAccountIds.some(
              (id) => id === account.id || id === account.providerId,
            );
            return (
              <div
                key={accountId}
                data-account-id={accountId}
                onClick={this.handleAccountClick}
                className={cn(
                  "group relative p-3 rounded-lg border transition-all duration-200 ease-out select-none cursor-pointer",
                  disabled && "cursor-not-allowed opacity-70",
                  isSelected
                    ? "bg-surface border-primary shadow-sm ring-1 ring-primary/20"
                    : "bg-surface border-transparent hover:border-border hover:shadow-sm",
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "w-5 h-5 rounded border flex items-center justify-center transition-all duration-200 flex-shrink-0",
                      isSelected
                        ? "bg-primary border-primary"
                        : "border-border bg-background group-hover:border-primary/50",
                    )}
                  >
                    <HiCheck
                      className={cn(
                        "text-primary-foreground transition-transform duration-200 w-3.5 h-3.5",
                        isSelected ? "scale-100" : "scale-0",
                      )}
                      strokeWidth={3}
                    />
                  </div>
                  <div className="relative flex-shrink-0">
                    <AccountAvatar
                      account={account}
                      size="md"
                      className="ring-1 ring-border"
                      showBorder={false}
                    />
                    <PlatformBadge
                      platform={account.provider}
                      className="absolute -bottom-1 -right-1 w-4 h-4 shadow-sm"
                      showBackground={true}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4
                      className={cn(
                        "font-semibold text-sm truncate",
                        isSelected ? "text-primary" : "text-text-main",
                      )}
                    >
                      {account.name}
                    </h4>
                    <p className="text-xs text-text-secondary capitalize truncate">
                      {formatProviderLabel(account.provider)}
                    </p>
                  </div>
                </div>
                {account.provider === "facebook_page" &&
                  account.connectedInstagram && (
                    <div
                      className={cn(
                        "mt-2 ml-8 flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium transition-colors border",
                        isSelected
                          ? "bg-primary/5 border-primary/10 text-primary"
                          : "bg-background border-border text-text-muted",
                      )}
                    >
                      <PlatformBadge
                        platform="instagram"
                        className="w-3.5 h-3.5"
                        showBackground={false}
                      />
                      <span className="truncate">
                        @{account.connectedInstagram.username}
                      </span>
                    </div>
                  )}
              </div>
            );
          })}
          {filteredAccounts.length === 0 && (
            <div className="text-center py-10 px-4">
              <div className="w-12 h-12 bg-background rounded-full flex items-center justify-center mx-auto mb-3 text-text-muted">
                <HiMagnifyingGlass className="w-6 h-6 opacity-50" />
              </div>
              <p className="text-sm text-text-secondary font-medium">
                No accounts found
              </p>
              <p className="text-xs text-text-muted mt-1">
                Try a different search term
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }
}

export default AccountSelector;
