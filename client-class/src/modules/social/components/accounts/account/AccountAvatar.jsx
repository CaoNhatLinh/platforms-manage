import React, { Component } from "react";

import { resolveAccountAvatar } from "../../../utils/accountUtils";
import { logError } from "../../../utils/logger";
import { cn } from "../../../utils/uiUtils";

const SIZE_MAP = {
  "2xs": "w-4 h-4 text-[8px]",
  xs: "w-5 h-5 text-[9px]",
  sm: "w-7 h-7 text-[10px]",
  md: "w-9 h-9 text-xs",
  lg: "w-10 h-10 text-sm",
  xl: "w-12 h-12 text-base",
  "2xl": "w-14 h-14 text-lg",
};

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-pink-500",
  "bg-orange-500",
  "bg-lime-600",
  "bg-fuchsia-500",
];

const getColorForName = (name) => {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const resolveAvatarUrl = (src, account) => {
  if (src) return src;
  return resolveAccountAvatar(account);
};

const REFRESHABLE_PROVIDERS = ["instagram", "tiktok", "tiktok_business"];

let _refreshPromise = null;
let _lastRefreshTime = 0;
const REFRESH_COOLDOWN_MS = 60 * 1000;

const triggerAvatarRefresh = async () => {
  const now = Date.now();
  if (now - _lastRefreshTime < REFRESH_COOLDOWN_MS) return null;
  if (_refreshPromise) return _refreshPromise;

  _lastRefreshTime = now;
  _refreshPromise = import(
    /* webpackChunkName: "accountService" */
    "../../../services/accountService"
  )
    .then(({ refreshAccountAvatars }) => refreshAccountAvatars())
    .catch((err) => {
      logError("AccountAvatar: avatar refresh failed", err);
      return null;
    })
    .finally(() => {
      _refreshPromise = null;
    });

  return _refreshPromise;
};

class AccountAvatar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      imgError: false,
      retried: false,
      lastUrl: null,
    };
  }

  static getDerivedStateFromProps(props, state) {
    const url = resolveAvatarUrl(props.src, props.account);
    if (url !== state.lastUrl) {
      return { imgError: false, retried: false, lastUrl: url };
    }
    return null;
  }

  handleError = () => {
    const { retried } = this.state;
    const { account } = this.props;
    const provider = account?.provider || account?.platform || "";
    const isRefreshable = REFRESHABLE_PROVIDERS.includes(provider);

    if (!retried && isRefreshable) {
      this.setState({ retried: true });
      triggerAvatarRefresh().then((result) => {
        if (result?.data?.accounts) {
          const fresh = result.data.accounts.find(
            (a) => a.id === account?.id || a.providerId === account?.providerId,
          );
          if (fresh?.avatar) {
            this.setState({ imgError: false, lastUrl: fresh.avatar });
            return;
          }
        }
        this.setState({ imgError: true });
      });
    } else {
      this.setState({ imgError: true });
    }
  };

  render() {
    const {
      account,
      name,
      size = "md",
      className,
      showBorder = true,
    } = this.props;
    const { imgError, lastUrl } = this.state;

    const avatarUrl = lastUrl;
    const displayName = name || account?.name || account?.pageName || "";
    const initial = displayName ? displayName.charAt(0).toUpperCase() : "?";
    const bgColor = getColorForName(displayName);

    const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
    const borderClass = showBorder ? "border border-slate-200" : "";
    const showImage = avatarUrl && !imgError;

    return (
      <div
        className={cn(
          "relative inline-flex items-center justify-center rounded-full border-2 border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50 shadow-sm",
          sizeClass,
          borderClass,
          !showImage && bgColor,
          className,
        )}
      >
        {showImage ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-full h-full object-cover"
            onError={this.handleError}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="font-semibold text-white leading-none select-none">
            {initial}
          </span>
        )}
      </div>
    );
  }
}

export default AccountAvatar;
