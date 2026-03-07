import React, { Component } from "react";
import {
  HiArrowPath,
  HiXMark,
  HiExclamationTriangle,
  HiExclamationCircle,
  HiShieldExclamation,
} from "react-icons/hi2";
import { cn } from "../../../../utils/uiUtils";

import { API } from "../../../../api";
import { PLATFORM_CONFIG, PROVIDER_TO_PLATFORM } from "../../../../constants/platformConfig";

const OAUTH_URLS = {
  facebook: API.OAUTH_FACEBOOK,
  facebook_page: API.OAUTH_FACEBOOK,
  instagram: API.OAUTH_FACEBOOK, // Instagram uses Facebook OAuth
  instagram_business: API.OAUTH_FACEBOOK,
  google: API.OAUTH_GOOGLE,
  google_business: API.OAUTH_GOOGLE,
  tiktok: API.OAUTH_TIKTOK,
  tiktok_business: API.OAUTH_TIKTOK,
};

const getPlatformName = (provider) => {
  const platformId = PROVIDER_TO_PLATFORM[provider];
  if (platformId) {
    const config = PLATFORM_CONFIG[platformId];
    // For aliases like "facebook_page" → "Facebook Page"
    if (provider !== platformId && provider.includes('_')) {
      return config.name + ' ' + provider.split('_').pop().replace(/^\w/, c => c.toUpperCase());
    }
    return config.name;
  }
  return provider;
};

export class ReconnectBanner extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isReconnecting: false,
    };
  }

  handleReconnect = async () => {
    const { account, onReconnect } = this.props;
    this.setState({ isReconnecting: true });
    try {
      if (onReconnect) {
        await onReconnect(account);
      } else {
        const oauthUrl = OAUTH_URLS[account.provider] || API.OAUTH_FACEBOOK;
        window.location.href = `${oauthUrl}?reconnect=${account.id}`;
      }
    } finally {
      this.setState({ isReconnecting: false });
    }
  };

  handleDismiss = () => {
    const { onDismiss, account } = this.props;
    if (onDismiss) onDismiss(account.id);
  };

  render() {
    const { account, issue, onDismiss, className = "" } = this.props;
    const { isReconnecting } = this.state;

    return (
      <div
        className={cn(
          "bg-slate-900 border border-slate-900 px-5 py-4 shadow-xl shadow-black/5 animate-in slide-in-from-top-4 duration-300",
          className,
        )}
      >
        <div className="flex items-start gap-4">
          <HiExclamationTriangle className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />

          <div className="flex-1 min-w-0">
            <p className="text-xs text-white font-semibold mb-1.5 leading-none">
              Connection Alert: {account.name}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              {issue?.message ||
                "Access token invalid / scope mismatch detected. Re-authentication protocol required."}
            </p>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={this.handleReconnect}
                disabled={isReconnecting}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-95"
              >
                <HiArrowPath
                  className={`w-3.5 h-3.5 ${isReconnecting ? "animate-spin" : ""}`}
                />
                {isReconnecting ? "Finalizing..." : "Execute Reconnect"}
              </button>

              {onDismiss && (
                <button
                  onClick={this.handleDismiss}
                  className="text-sm font-medium text-slate-500 hover:text-white transition-colors"
                >
                  Later
                </button>
              )}
            </div>
          </div>

          {onDismiss && (
            <button
              onClick={this.handleDismiss}
              className="text-slate-500 hover:text-white transition-colors"
            >
              <HiXMark className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    );
  }
}

export class ReconnectModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isReconnecting: false,
    };
  }

  handleReconnect = async () => {
    const { account, onReconnect } = this.props;
    this.setState({ isReconnecting: true });
    try {
      if (onReconnect) {
        await onReconnect(account);
      } else {
        const oauthUrl = OAUTH_URLS[account.provider] || API.OAUTH_FACEBOOK;
        window.location.href = `${oauthUrl}?reconnect=${account.id}`;
      }
    } finally {
      this.setState({ isReconnecting: false });
    }
  };

  getIssueIcon = (issue) => {
    switch (issue?.severity) {
      case "CRITICAL":
        return <HiShieldExclamation className="w-10 h-10 text-red-500" />;
      case "ERROR":
        return <HiExclamationCircle className="w-10 h-10 text-red-500" />;
      default:
        return <HiExclamationTriangle className="w-10 h-10 text-indigo-400" />;
    }
  };

  render() {
    const { isOpen, onClose, account, issue } = this.props;
    const { isReconnecting } = this.state;

    if (!isOpen || !account) return null;

    return (
      <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-xl shadow-lg max-w-md w-full animate-in zoom-in-95 duration-300 overflow-hidden border border-slate-200">
          <div className="px-8 py-5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Identity Re-verification
            </h3>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-black transition-colors"
            >
              <HiXMark className="w-5 h-5" />
            </button>
          </div>

          <div className="p-8 text-center flex flex-col items-center">
            <div className="mb-6">{this.getIssueIcon(issue)}</div>

            <div className="space-y-1 mb-6">
              <h4 className="text-lg font-semibold text-slate-900">
                {account.name}
              </h4>
              <p className="text-sm text-slate-500">
                Protocol: {getPlatformName(account.provider)}
              </p>
            </div>

            <div className="w-full p-4 bg-slate-50 border border-slate-100 mb-6">
              <p className="text-xs text-slate-600 leading-relaxed">
                {issue?.message ||
                  "Access credentials have expired or internal permissions have been revoked by the provider."}
              </p>
            </div>

            <p className="text-xs text-slate-400">
              Execution will grant new session permissions for this application
              node.
            </p>
          </div>

          <div className="px-8 py-6 border-t border-slate-100 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 text-sm font-medium text-slate-500 hover:text-slate-600 transition-colors"
            >
              Abort
            </button>
            <button
              onClick={this.handleReconnect}
              disabled={isReconnecting}
              className="flex-[2] bg-slate-900 text-white px-4 py-3 text-sm font-medium hover:bg-slate-800 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              {isReconnecting ? (
                <HiArrowPath className="w-3.5 h-3.5 animate-spin" />
              ) : (
                "Reconnect Node"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export class AccountIssueAlert extends Component {
  getAlertStyle = (status) => {
    switch (status) {
      case "DISCONNECTED":
        return "bg-red-50 border-red-200 text-red-700";
      case "EXPIRED":
      case "RECONNECT_REQUIRED":
        return "bg-orange-50 border-orange-200 text-orange-700";
      case "WARNING":
        return "bg-yellow-50 border-yellow-200 text-yellow-700";
      default:
        return "bg-gray-50 border-gray-200 text-gray-700";
    }
  };

  getAlertIcon = (status) => {
    switch (status) {
      case "DISCONNECTED":
        return <HiShieldExclamation className="w-4 h-4" />;
      case "EXPIRED":
      case "RECONNECT_REQUIRED":
        return <HiArrowPath className="w-4 h-4" />;
      default:
        return <HiExclamationTriangle className="w-4 h-4" />;
    }
  };

  getMessage = (account) => {
    const issue = account.healthIssues?.find((i) => !i.resolvedAt);
    if (issue) return issue.message;

    switch (account.healthStatus) {
      case "DISCONNECTED":
        return "Account has been disconnected";
      case "EXPIRED":
        return "Token has expired";
      case "RECONNECT_REQUIRED":
        return "Needs to reconnect";
      case "WARNING":
        return "Issue needs checking";
      default:
        return "Unknown status";
    }
  };

  handleClick = () => {
    const { onClick, account } = this.props;
    onClick?.(account);
  };

  render() {
    const { account, onClick, className = "" } = this.props;

    if (!account.healthStatus || account.healthStatus === "CONNECTED") {
      return null;
    }

    return (
      <button
        onClick={this.handleClick}
        className={`w-full flex items-center gap-2 p-2 rounded-md border text-left text-sm ${this.getAlertStyle(account.healthStatus)} ${className} hover:opacity-90 transition-opacity`}
      >
        {this.getAlertIcon(account.healthStatus)}
        <span className="flex-1 truncate">{this.getMessage(account)}</span>
        <HiArrowPath className="w-4 h-4 opacity-50" />
      </button>
    );
  }
}

export default ReconnectModal;
