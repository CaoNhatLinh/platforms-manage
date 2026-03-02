/**
 * SearchInput Component
 *
 * Reusable search input với icon và submit on Enter
 *
 * Usage:
 * <SearchInput
 *   value={searchQuery}
 *   onChange={(value) => setSearchQuery(value)}
 *   onSubmit={() => handleSearch()}
 *   placeholder="Search posts..."
 * />
 */
import React from "react";
import { HiMagnifyingGlass, HiXMark } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

const SearchInput = ({
  value = "",
  onChange,
  onSubmit,
  onClear,
  placeholder = "Search...",
  className = "",
  size = "md", // 'sm' | 'md' | 'lg'
  showClearButton = true,
}) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && onSubmit) {
      onSubmit();
    }
  };

  const handleClear = () => {
    if (onChange) {
      onChange("");
    }
    if (onClear) {
      onClear();
    }
  };

  const sizeClasses = {
    sm: "py-1 pl-8 pr-8 text-xs",
    md: "py-1.5 pl-9 pr-9 text-sm",
    lg: "py-2 pl-10 pr-10 text-base",
  };

  const iconSizes = {
    sm: 14,
    md: 16,
    lg: 18,
  };

  const iconPositions = {
    sm: "left-2.5",
    md: "left-3",
    lg: "left-3.5",
  };

  return (
    <div className={cn("relative", className)}>
      <HiMagnifyingGlass
        className={cn(
          "absolute top-1/2 -translate-y-1/2 text-slate-400",
          iconPositions[size],
        )}
        size={iconSizes[size]}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn(
          "w-full border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent",
          sizeClasses[size],
        )}
      />
      {showClearButton && value && (
        <button
          onClick={handleClear}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 right-2.5 text-slate-400 hover:text-slate-600",
          )}
        >
          <HiXMark size={iconSizes[size]} />
        </button>
      )}
    </div>
  );
};

export default SearchInput;
