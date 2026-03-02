/**
 * PlatformCheckboxes Component
 *
 * Multi-select checkboxes cho platforms
 * Reusable cho ReelComposer và StoryComposer
 */
import React from "react";
import { cn } from "@/shared/utils/uiUtils";

// Platform configs
const PLATFORMS = {
  facebook: {
    id: "facebook",
    label: "Facebook",
    icon: "/icons/facebook.svg",
    color: "bg-blue-500",
    supportedTypes: ["post", "reel", "story"],
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    icon: "/icons/instagram.svg",
    color: "bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-500",
    supportedTypes: ["post", "reel", "story"],
  },
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    icon: "/icons/tiktok.svg",
    color: "bg-black",
    supportedTypes: ["reel"],
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    icon: "/icons/linkedin.svg",
    color: "bg-blue-700",
    supportedTypes: ["post"],
  },
  google: {
    id: "google",
    label: "Google Business",
    icon: "/icons/google.svg",
    color: "bg-green-500",
    supportedTypes: ["post"],
  },
};

const PlatformCheckboxes = ({
  selectedPlatforms = [],
  onChange,
  contentType = "post", // 'post', 'reel', 'story'
  accounts = [],
  disabled = false,
  className,
}) => {
  // Filter platforms that support this content type AND have connected accounts
  const availablePlatforms = Object.values(PLATFORMS).filter((platform) => {
    const supportsType = platform.supportedTypes.includes(contentType);
    const hasAccount = accounts.some(
      (acc) =>
        acc.provider === `${platform.id}_page` ||
        acc.provider === `${platform.id}_business` ||
        acc.provider === platform.id,
    );
    return supportsType && hasAccount;
  });

  const handleToggle = (platformId) => {
    if (disabled) return;

    const newSelection = selectedPlatforms.includes(platformId)
      ? selectedPlatforms.filter((p) => p !== platformId)
      : [...selectedPlatforms, platformId];

    onChange(newSelection);
  };

  if (availablePlatforms.length === 0) {
    return (
      <div className="text-sm text-slate-400 italic">
        No connected accounts for this content type
      </div>
    );
  }

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {availablePlatforms.map((platform) => {
        const isSelected = selectedPlatforms.includes(platform.id);

        return (
          <button
            key={platform.id}
            type="button"
            onClick={() => handleToggle(platform.id)}
            disabled={disabled}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-md border-2 transition-all",
              isSelected
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
              disabled && "opacity-50 cursor-not-allowed",
            )}
          >
            {/* Platform Icon/Color Dot */}
            <div className={cn("w-4 h-4 rounded-full", platform.color)} />

            {/* Platform Name */}
            <span className="text-sm font-medium">{platform.label}</span>

            {/* Checkbox Indicator */}
            <div
              className={cn(
                "w-4 h-4 rounded border-2 flex items-center justify-center transition-colors",
                isSelected
                  ? "border-blue-500 bg-blue-500"
                  : "border-slate-300 bg-white",
              )}
            >
              {isSelected && (
                <svg
                  className="w-3 h-3 text-white"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default PlatformCheckboxes;
