import React, { Component } from "react";
import {
  HiLockClosed,
  HiUserGroup,
  HiUsers,
  HiGlobeAlt,
  HiChatBubbleLeft,
  HiMusicalNote,
  HiCloudArrowUp,
  HiInboxArrowDown,
} from "react-icons/hi2";
import { SiTiktok } from "react-icons/si";
import PlatformOptionsWrapper from "../shared/PlatformOptionsWrapper";
import ToggleSwitch from "../shared/ToggleSwitch";

/**
 * TikTok Options - Privacy settings và Video controls
 * Hiển thị khi activeTab === 'tiktok'
 */
class TikTokOptions extends Component {
  handleChange = (field, value) => {
    const { tiktokOptions, setTiktokOptions } = this.props;
    setTiktokOptions({ ...tiktokOptions, [field]: value });
  };

  render() {
    const { tiktokOptions = {}, hasVideo = true } = this.props;
    const {
      title = "",
      privacyLevel = "SELF_ONLY",
      disableComment = false,
      disableDuet = false,
      disableStitch = false,
      autoAddMusic = true,
      uploadAsDraft = false,
    } = tiktokOptions;

    const privacyOptions = [
      { value: "PUBLIC_TO_EVERYONE", label: "Public", icon: HiGlobeAlt },
      { value: "MUTUAL_FOLLOW_FRIENDS", label: "Friends", icon: HiUserGroup },
      { value: "FOLLOWER_OF_CREATOR", label: "Followers", icon: HiUsers },
      { value: "SELF_ONLY", label: "Private", icon: HiLockClosed },
    ];

    return (
      <PlatformOptionsWrapper
        title="TikTok Options"
        icon={SiTiktok}
        badge={hasVideo ? "Video" : "Photo"}
        badgeColor="pink"
      >
        <div className="space-y-4">
          {/* Title (Photos only) */}
          {!hasVideo && (
            <input
              type="text"
              value={title}
              onChange={(e) => this.handleChange("title", e.target.value)}
              maxLength={90}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-pink-500 focus:ring-1 focus:ring-pink-200 outline-none transition-all placeholder:text-slate-400"
              placeholder="Title (max 90 chars)..."
            />
          )}

          {/* Mode & Privacy */}
          <div className="grid grid-cols-[auto,1fr] gap-3">
            {/* Publish Mode - Segmented Control */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Mode
              </label>
              <div className="inline-flex p-1 bg-slate-100 rounded-md border border-slate-200">
                <button
                  type="button"
                  onClick={() => this.handleChange("uploadAsDraft", true)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    uploadAsDraft
                      ? "bg-white text-pink-600 shadow-md border border-white/50"
                      : "text-slate-500 hover:text-slate-700 hover:bg-white/30"
                  }`}
                >
                  <HiInboxArrowDown className="w-3.5 h-3.5" />
                  Draft
                </button>
                <button
                  type="button"
                  onClick={() => this.handleChange("uploadAsDraft", false)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    !uploadAsDraft
                      ? "bg-white text-pink-600 shadow-md border border-white/50"
                      : "text-slate-500 hover:text-slate-700 hover:bg-white/30"
                  }`}
                >
                  Publish
                  <HiCloudArrowUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Privacy Level */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Privacy
              </label>
              <div className="relative">
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                  {(() => {
                    const selected = privacyOptions.find(
                      (opt) => opt.value === privacyLevel,
                    );
                    const Icon = selected?.icon || HiLockClosed;
                    return <Icon className="w-3.5 h-3.5" />;
                  })()}
                </div>
                <select
                  value={privacyLevel}
                  onChange={(e) =>
                    this.handleChange("privacyLevel", e.target.value)
                  }
                  className="w-full pl-8 pr-7 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md focus:border-pink-500 focus:ring-1 focus:ring-pink-200 outline-none appearance-none cursor-pointer transition-all"
                >
                  {privacyOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Permissions */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Permissions
            </label>
            <div className="grid grid-cols-2 gap-2">
              {/* Comments */}
              <div className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-md hover:border-pink-300 transition-colors">
                <div className="flex items-center gap-1.5">
                  <HiChatBubbleLeft className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-xs font-medium text-slate-700">
                    Comments
                  </span>
                </div>
                <ToggleSwitch
                  checked={!disableComment}
                  onChange={(checked) =>
                    this.handleChange("disableComment", !checked)
                  }
                  color="pink"
                  size="sm"
                />
              </div>

              {/* Video options */}
              {hasVideo && (
                <>
                  <div className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-md hover:border-pink-300 transition-colors">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                        DUET
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={!disableDuet}
                      onChange={(checked) =>
                        this.handleChange("disableDuet", !checked)
                      }
                      color="pink"
                      size="sm"
                    />
                  </div>

                  <div className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-md hover:border-pink-300 transition-colors">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                        STITCH
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={!disableStitch}
                      onChange={(checked) =>
                        this.handleChange("disableStitch", !checked)
                      }
                      color="pink"
                      size="sm"
                    />
                  </div>
                </>
              )}

              {/* Photo option */}
              {!hasVideo && (
                <div className="flex items-center justify-between px-2.5 py-2 bg-white border border-slate-200 rounded-md hover:border-pink-300 transition-colors">
                  <div className="flex items-center gap-1.5">
                    <HiMusicalNote className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-xs font-medium text-slate-700">
                      Auto Music
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={autoAddMusic}
                    onChange={(checked) =>
                      this.handleChange("autoAddMusic", checked)
                    }
                    color="pink"
                    size="sm"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Note */}
          <p className="text-[10px] text-slate-500 italic leading-snug">
            Note: Public posting requires TikTok app review. Sandbox mode limits
            to private only.
          </p>
        </div>
      </PlatformOptionsWrapper>
    );
  }
}

export default TikTokOptions;
