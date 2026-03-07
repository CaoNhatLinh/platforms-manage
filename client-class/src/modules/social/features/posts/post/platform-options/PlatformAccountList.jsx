import React from "react";

import { PLATFORM_CONFIG } from "../../../../constants/platformConfig";
import { cn } from "../../../../utils/uiUtils";

const PlatformAccountList = ({
  selectedPlatforms = [],
  onChange,
  contentType = "post",
  accounts = [],
  disabled = false,
  className,
}) => {
  const availablePlatforms = Object.values(PLATFORM_CONFIG).filter((platform) => {
    const supportsType = platform.supportedContentTypes.includes(contentType);
    const hasAccount = accounts.some(
      (acc) => platform.providerAliases.includes(acc.provider),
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

  const handlePlatformClick = (e) => {
    const platformId = e.currentTarget.dataset.platformId;
    handleToggle(platformId);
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
            data-platform-id={platform.id}
            onClick={handlePlatformClick}
            disabled={disabled}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-md border-2 transition-all",
              isSelected
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
              disabled && "opacity-50 cursor-not-allowed",
            )}
          >
            <div className={cn("w-4 h-4 rounded-full", platform.bgGradient)} />

            <span className="text-sm font-medium">{platform.name}</span>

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

export default PlatformAccountList;
