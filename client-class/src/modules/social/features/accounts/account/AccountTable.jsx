import React, { Component } from "react";
import { FaFacebook, FaInstagram, FaTiktok } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import InstagramGradientIcon from "../../shared/ui/InstagramGradientIcon";
import {
  HiArrowTopRightOnSquare,
  HiEllipsisVertical,
  HiTrash,
} from "react-icons/hi2";

import AccountHealthBadge from "./status/AccountHealthBadge";
import AccountAvatar from "./AccountAvatar";
import AccountGroupBadge from "./groups/AccountGroupBadge";
import { withRouter, withUser } from "../../../hoc";
import withAccountHealth from "../../../hoc/withAccountHealth";
import { formatAccountDisplayName, getPlatformConfig } from "../../../utils/platformUtils";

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

  handleRowClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.props.navigate(`/accounts/${accountId}/posts`);
  };

  handleMenuClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.toggleMenu(accountId, e);
  };

  handleDisconnectClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.handleDisconnect(accountId, e);
  };

  renderPlatformIcon = (provider) => {
    switch (provider) {
      case "facebook_page":
        return <FaFacebook size={28} className="text-[#1877F2]" />;
      case "instagram_business":
        return <InstagramGradientIcon size={28} />;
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
              const providerInfo = getPlatformConfig(account.provider);

              const isMenuOpen = openMenuId === account.id;

              const accountHealthData = healthMap[account.id];
              const healthStatus = accountHealthData?.status || "healthy";

              return (
                <tr
                  key={account.id}
                  data-account-id={account.id}
                  className="hover:bg-slate-50 transition-all cursor-pointer group/row"
                  onClick={this.handleRowClick}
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
                        data-account-id={account.id}
                        onClick={this.handleMenuClick}
                      >
                        <HiEllipsisVertical size={20} />
                      </button>
                      {isMenuOpen && (
                        <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1.5 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                          <button
                            data-account-id={account.id}
                            onClick={this.handleDisconnectClick}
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

const HEALTH_REFRESH_INTERVAL_MS = 300000;

const AccountTableWithHealth = withAccountHealth(AccountTable, {
  autoRefresh: true,
  refreshInterval: HEALTH_REFRESH_INTERVAL_MS,
});
const AccountTableWithUserAndRouter = withUser(
  withRouter(AccountTableWithHealth),
);

export default AccountTableWithUserAndRouter;
