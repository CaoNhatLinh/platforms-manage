import React, { Component } from "react";
import {
  HiUsers,
  HiHeart,
  HiPhoto,
  HiArrowTopRightOnSquare,
} from "react-icons/hi2";
import { formatNumber } from "@/shared/utils/formatters";
import PlatformBadge from "@/shared/components/badges/PlatformBadge";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import { shallowEqual } from "@/shared/utils/memoization";

class ProfileCard extends Component {
  shouldComponentUpdate(nextProps, nextState) {
    return (
      !shallowEqual(this.props, nextProps) ||
      !shallowEqual(this.state, nextState)
    );
  }
  static defaultProps = {
    profile: null,
    loading: false,
    className: "",
    variant: "card", // 'card' | 'header'
    controls: null, // NEW: for injecting action buttons/selectors
  };

  getPlatformColor() {
    const { profile } = this.props;
    if (!profile) return "from-slate-100 to-slate-200";

    if (profile.platform === "facebook") {
      return "from-blue-50 to-indigo-50";
    }
    if (profile.platform === "instagram") {
      return "from-pink-50 to-purple-50";
    }
    return "from-slate-50 to-slate-100";
  }

  renderSkeleton() {
    const { variant } = this.props;

    if (variant === "header") {
      return (
        <div
          className={`flex items-center gap-4 animate-pulse ${this.props.className}`}
        >
          <div className="w-12 h-12 bg-slate-200 rounded-full" />
          <div className="space-y-2">
            <div className="h-4 bg-slate-200 rounded w-32" />
            <div className="h-3 bg-slate-200 rounded w-24" />
          </div>
          <div className="w-px h-8 bg-slate-200 mx-2" />
          <div className="h-4 bg-slate-200 rounded w-64 flex-1" />
        </div>
      );
    }

    return (
      <div
        className={`bg-gradient-to-r from-slate-100 to-slate-200 rounded-lg p-5 animate-pulse ${this.props.className}`}
      >
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-slate-300 rounded-full" />
          <div className="flex-1">
            <div className="h-5 bg-slate-300 rounded w-40 mb-2" />
            <div className="h-4 bg-slate-300 rounded w-24 mb-3" />
            <div className="h-3 bg-slate-300 rounded w-full max-w-md" />
          </div>
        </div>
        <div className="flex gap-6 mt-4">
          <div className="h-5 bg-slate-300 rounded w-24" />
          <div className="h-5 bg-slate-300 rounded w-24" />
          <div className="h-5 bg-slate-300 rounded w-24" />
        </div>
      </div>
    );
  }

  render() {
    const {
      profile,
      loading,
      className,
      simple,
      variant: propVariant,
      controls,
    } = this.props;

    const variant = simple ? "header" : propVariant;

    if (loading) {
      return this.renderSkeleton();
    }

    if (!profile) {
      return null;
    }

    if (variant === "header") {
      return (
        <div className={`flex items-center gap-6 ${className}`}>
          {/* Identity Section */}
          <div className="flex items-center gap-3 min-w-max">
            <div className="relative">
              <AccountAvatar
                src={profile.avatar}
                name={profile.name}
                size="xl"
                className="border-slate-200 shadow-sm"
              />
              <PlatformBadge
                platform={profile.platform}
                className="absolute -bottom-1 -right-1 w-4 h-4 shadow-sm bg-white rounded-full p-[2px]"
                showBackground={false}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  className="text-sm font-bold text-slate-900 truncate max-w-[200px]"
                  title={profile.name}
                >
                  {profile.name}
                </h2>
                {profile.website && (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    <HiArrowTopRightOnSquare className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              {profile.username && (
                <p className="text-xs text-slate-500 font-medium">
                  @{profile.username}
                </p>
              )}
            </div>
          </div>

          <div className="w-px h-8 bg-slate-200 hidden md:block" />

          {/* Description (Visible on larger screens) */}
          {profile.description && (
            <div
              className="hidden lg:block max-w-xs text-xs text-slate-500 leading-relaxed line-clamp-2"
              title={profile.description}
            >
              {profile.description}
            </div>
          )}

          {/* Stats - Horizontal Row */}
          <div className="flex items-center gap-6 ml-auto">
            <div className="flex items-center gap-2" title="Followers">
              <div className="p-1.5 bg-slate-100 rounded-full text-slate-500">
                <HiUsers className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {formatNumber(profile.followers)}
                </p>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">
                  Followers
                </p>
              </div>
            </div>

            {profile.following !== undefined && (
              <div className="flex items-center gap-2" title="Following">
                <div className="p-1.5 bg-slate-100 rounded-full text-slate-500">
                  <HiUsers className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {formatNumber(profile.following)}
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">
                    Following
                  </p>
                </div>
              </div>
            )}

            {profile.pageLikes !== undefined &&
              profile.platform === "facebook" && (
                <div className="flex items-center gap-2" title="Likes">
                  <div className="p-1.5 bg-rose-50 rounded-full text-rose-500">
                    <HiHeart className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {formatNumber(profile.pageLikes)}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">
                      Likes
                    </p>
                  </div>
                </div>
              )}

            {profile.postsCount !== undefined && (
              <div className="flex items-center gap-2" title="Posts">
                <div className="p-1.5 bg-blue-50 rounded-full text-blue-500">
                  <HiPhoto className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {formatNumber(profile.postsCount)}
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">
                    Posts
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    // Default 'card' variant
    return (
      <div
        className={`bg-white border border-slate-100 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow ${className}`}
      >
        <div className="flex items-center gap-4">
          <div className="relative">
            <AccountAvatar
              src={profile.avatar}
              name={profile.name}
              size="2xl"
              className="border-slate-100"
            />
            <PlatformBadge
              platform={profile.platform}
              className="absolute -bottom-1 -right-1 w-5 h-5 shadow-sm bg-white rounded-full p-0.5"
              showBackground={false}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 mb-0.5">
              {this.props.renderName ? (
                <div className="-ml-1">{this.props.renderName}</div>
              ) : (
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {profile.name}
                </h2>
              )}

              {profile.website && !this.props.renderName && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-slate-700 transition-colors mt-1"
                >
                  <HiArrowTopRightOnSquare className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {profile.username && (
              <p className="text-xs text-slate-500 font-medium">
                @{profile.username}
              </p>
            )}

            {profile.description && (
              <p className="text-xs text-slate-500 line-clamp-1 mt-2">
                {profile.description}
              </p>
            )}
          </div>
          {/* Injected Controls (Top Right) */}
          {controls && (
            <div className="ml-auto flex items-center gap-3 self-start">
              {controls}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-6 mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <HiUsers className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-800">
              {formatNumber(profile.followers)}
            </span>
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">
              Followers
            </span>
          </div>
          {profile.following !== undefined && (
            <div className="flex items-center gap-2">
              <HiUsers className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-bold text-slate-800">
                {formatNumber(profile.following)}
              </span>
              <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                Following
              </span>
            </div>
          )}
          {profile.pageLikes !== undefined &&
            profile.platform === "facebook" && (
              <div className="flex items-center gap-2">
                <HiHeart className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-bold text-slate-800">
                  {formatNumber(profile.pageLikes)}
                </span>
                <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                  Likes
                </span>
              </div>
            )}

          {profile.postsCount !== undefined && (
            <div className="flex items-center gap-2">
              <HiPhoto className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-bold text-slate-800">
                {formatNumber(profile.postsCount)}
              </span>
              <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                Posts
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
}

export default ProfileCard;
