import React, { Component } from "react";
import { FaInstagram, FaFacebook, FaTiktok } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import {
  HiEllipsisVertical,
  HiTrash,
  HiArrowPath,
  HiArrowTopRightOnSquare,
} from "react-icons/hi2";
import { withRouter, withUser, withAccountHealth } from "@/shared/hoc";
import { getPlatformConfig } from "@/shared/utils/platformUtils";
import AccountHealthBadge from "@/shared/components/badges/AccountHealthBadge";
import AccountGroupBadge from "@/shared/components/ui/AccountGroupBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import { formatAccountDisplayName } from "@/shared/utils/platformUtils";

class AccountTable extends Component {
  constructor(props) {
    super(props);
    this.state = {
      openMenuId: null,
    };
    this.menuRef = React.createRef();
  }
  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }
  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }
  handleClickOutside = (event) => {
    if (this.menuRef.current && !this.menuRef.current.contains(event.target)) {
      this.setState({ openMenuId: null });
    }
  };
  toggleMenu = (accountId, e) => {
    e.stopPropagation();
    this.setState((prev) => ({
      openMenuId: prev.openMenuId === accountId ? null : accountId,
    }));
  };

  handleDisconnect = (accountId, e) => {
    e.stopPropagation();
    this.setState({ openMenuId: null });
    const { onDisconnect } = this.props;
    if (onDisconnect) {
      onDisconnect(accountId);
    }
  };

  renderPlatformIcon = (provider) => {
    switch (provider) {
      case "facebook_page":
        return <FaFacebook size={28} className="text-[#1877F2]" />;
      case "instagram_business":
        return (
          <div className="relative flex items-center justify-center">
            <svg width="0" height="0">
              <radialGradient
                id="instagram-gradient-table"
                r="150%"
                cx="30%"
                cy="107%"
              >
                <stop stopColor="#fdf497" offset="0" />
                <stop stopColor="#fdf497" offset="0.05" />
                <stop stopColor="#fd5949" offset="0.45" />
                <stop stopColor="#d6249f" offset="0.6" />
                <stop stopColor="#285AEB" offset="0.9" />
              </radialGradient>
            </svg>
            <FaInstagram
              size={28}
              style={{ fill: "url(#instagram-gradient-table)" }}
            />
          </div>
        );
      case "tiktok_business":
        return <FaTiktok size={24} className="text-[#000000]" />;
      case "google_business":
        return <FcGoogle size={28} />;
      default:
        return <div className="w-7 h-7 bg-slate-200 rounded-full" />;
    }
  };

  render() {
    const { socialAccounts = [], accountHealth } = this.props;
    const { openMenuId } = this.state;

    // Map account health data by accountId
    const healthMap = {};
    if (accountHealth?.accounts) {
      accountHealth.accounts.forEach((h) => {
        healthMap[h.accountId] = h;
      });
    }
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="py-3 px-6">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Platform
                </span>
              </th>
              <th className="py-3 px-6">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Account
                </span>
              </th>
              <th className="py-3 px-6">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Groups
                </span>
              </th>
              <th className="py-3 px-6">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Connected
                </span>
              </th>
              <th className="py-3 px-6">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Status
                </span>
              </th>
              <th className="py-3 px-6 w-16"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {socialAccounts.map((account) => {
              // Use centralized config for label only
              const providerInfo = getPlatformConfig(account.provider);

              const isMenuOpen = openMenuId === account.id;

              // Get health data for this account
              const accountHealthData = healthMap[account.id];
              const healthStatus = accountHealthData?.status || "healthy";

              return (
                <tr
                  key={account.id}
                  className="hover:bg-slate-50 transition-all cursor-pointer group/row"
                  onClick={() =>
                    this.props.navigate(`/accounts/${account.id}/posts`)
                  }
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center shrink-0">
                        {this.renderPlatformIcon(account.provider)}
                      </div>
                      <span className="text-sm font-bold text-slate-700">
                        {providerInfo.label.split(" ")[0]}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <AccountAvatar
                        account={account}
                        size="lg"
                        className="border-slate-200 shadow-sm"
                      />
                      <div>
                        <p className="font-medium text-slate-900">
                          {formatAccountDisplayName(account)}
                        </p>
                        {account.connectedInstagram && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <FaInstagram size={12} className="text-pink-500" />
                            <span>
                              Connected: @{account.connectedInstagram.username}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-6">
                    <div className="flex flex-wrap gap-1">
                      {(this.props.accountGroups || [])
                        .filter((g) => g.accountIds?.includes(account.id))
                        .map((g) => (
                          <AccountGroupBadge key={g.id} group={g} size="xs" />
                        ))}
                    </div>
                  </td>

                  <td className="py-4 px-6">
                    <span className="text-sm text-slate-600">
                      {account.createdAt
                        ? new Date(account.createdAt).toLocaleDateString()
                        : "Unknown"}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <AccountHealthBadge status={healthStatus} size="md" />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="relative" ref={this.menuRef}>
                      <button
                        className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition-colors"
                        onClick={(e) => this.toggleMenu(account.id, e)}
                      >
                        <HiEllipsisVertical size={20} />
                      </button>
                      {isMenuOpen && (
                        <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1.5 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                          <button
                            onClick={(e) =>
                              this.handleDisconnect(account.id, e)
                            }
                            className="w-full text-left px-4 py-3 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-all font-medium"
                          >
                            <HiTrash size={16} />
                            <span>DROP_CONNECTION</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {socialAccounts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mb-1 ring-1 ring-slate-100">
                      <HiArrowTopRightOnSquare
                        size={36}
                        className="text-slate-300"
                      />
                    </div>
                    <div>
                      <p className="text-slate-700 font-semibold text-lg">
                        No accounts connected
                      </p>
                      <p className="text-sm text-slate-500 max-w-xs mx-auto mt-1">
                        Connect your social media accounts to start publishing
                        and tracking performance.
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }
}

// Apply HOCs: health monitoring + user + router
const AccountTableWithHealth = withAccountHealth(AccountTable, {
  autoRefresh: true,
  refreshInterval: 5 * 60 * 1000,
});
const AccountTableWithUserAndRouter = withUser(
  withRouter(AccountTableWithHealth),
);

export default AccountTableWithUserAndRouter;
