import { Component } from "react";

import { HiCheck, HiChevronDown } from "react-icons/hi2";

import PlatformBadge from "../../shared/badges/PlatformBadge";
import AccountAvatar from "../../accounts/account/AccountAvatar";
import { formatProviderLabel } from "../../../utils/platformUtils";

class AccountSelector extends Component {
  static defaultProps = {
    accounts: [],
    selectedAccountId: null,
    onSelect: null,
    className: "",
    showAvatar: true,
  };

  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
    };
  }

  getButtonClass() {
    const { variant = "default", className } = this.props;
    const baseClass = "flex items-center gap-2 transition-all";

    if (variant === "minimal") {
      return `${baseClass} hover:opacity-70 ${className}`;
    }

    return `${baseClass} px-3 py-2 bg-white border border-slate-200 rounded-md hover:border-slate-300 hover:bg-slate-50 min-w-40 shadow-sm ${className}`;
  }

  handleSelect = (account) => {
    const { onSelect } = this.props;
    onSelect?.(account);
    this.setState({ isOpen: false });
  };

  toggleOpen = () => {
    this.setState((s) => ({ isOpen: !s.isOpen }));
  };

  closeDropdown = () => {
    this.setState({ isOpen: false });
  };

  handleAccountClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    const { accounts } = this.props;
    const safeAccounts = Array.isArray(accounts) ? accounts : [];
    const account = safeAccounts.find((a) => a.id === accountId);
    if (account) this.handleSelect(account);
  };

  render() {
    const { accounts, selectedAccountId, className, showAvatar } = this.props;
    const { isOpen } = this.state;

    const safeAccounts = Array.isArray(accounts) ? accounts : [];
    const supportedAccounts = safeAccounts.filter(
      (a) => a.provider !== "tiktok" && a.provider !== "tiktok_business",
    );

    const selectedAccount = safeAccounts.find(
      (a) => a.id === selectedAccountId,
    );

    return (
      <div className={`relative ${className}`}>
        <button
          type="button"
          onClick={this.toggleOpen}
          className={this.getButtonClass()}
        >
          {showAvatar ? (
            <div className="relative">
              <AccountAvatar
                account={selectedAccount}
                size="sm"
                className="border-slate-100"
              />
              <PlatformBadge
                platform={selectedAccount?.provider}
                className="absolute -bottom-1 -right-1 w-3.5 h-3.5 shadow-sm"
                showBackground={true}
              />
            </div>
          ) : (
            this.props.variant !== "minimal" && (
              <PlatformBadge
                platform={selectedAccount?.provider}
                className="w-5 h-5 shadow-sm"
                showBackground={false}
              />
            )
          )}
          <span className="flex-1 text-left text-sm font-medium text-slate-800 truncate">
            {selectedAccount?.name || "Chọn tài khoản"}
          </span>
          <HiChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={this.closeDropdown}
            />

            <div className="absolute top-full right-0 mt-2 w-72 bg-white border border-slate-100 rounded-lg shadow-xl z-20 py-2 max-h-80 overflow-y-auto ring-1 ring-slate-900/5">
              {supportedAccounts.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-500 italic text-center">
                  No accounts available
                </div>
              ) : (
                supportedAccounts.map((account) => {
                  const isSelected = account.id === selectedAccountId;

                  return (
                    <button
                      key={account.id}
                      type="button"
                      data-account-id={account.id}
                      onClick={this.handleAccountClick}
                      className={`w-full px-4 py-3 flex items-center gap-3 transition-colors text-left group ${
                        isSelected ? "bg-slate-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        <AccountAvatar
                          account={account}
                          size="md"
                          className="border-slate-200 group-hover:border-slate-300 transition-colors"
                        />
                        <PlatformBadge
                          platform={account.provider}
                          className="absolute -bottom-1 -right-1 w-4 h-4 shadow-sm bg-white rounded-full p-0.5"
                          showBackground={false}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-sm truncate mb-0.5 ${isSelected ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}
                        >
                          {account.name}
                        </div>
                        <div className="text-xs text-slate-500 capitalize truncate flex items-center gap-1">
                          {formatProviderLabel(account.provider)}
                          {isSelected && (
                            <span className="w-1 h-1 rounded-full bg-slate-400" />
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <HiCheck className="w-5 h-5 text-slate-900" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    );
  }
}

export default AccountSelector;
