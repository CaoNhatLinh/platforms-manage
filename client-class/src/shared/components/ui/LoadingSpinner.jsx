import React from "react";
import { cn } from "@/shared/utils/uiUtils";

/**
 * LoadingSpinner - Loading indicator
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {string} text - Optional loading text
 */
class LoadingSpinner extends React.Component {
  render() {
    const { size = "md", text, className } = this.props;

    const sizes = {
      sm: "h-6 w-6 border-2",
      md: "h-12 w-12 border-2",
      lg: "h-20 w-20 border-4",
    };

    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-4",
          className,
        )}
      >
        <div className="relative">
          <div
            className={cn(
              "animate-spin rounded-full border-slate-200 border-t-slate-900",
              sizes[size],
            )}
          ></div>
          <div
            className={cn(
              "absolute inset-0 animate-ping opacity-20 border-slate-900 border-2 rounded-full",
              size === "sm" ? "hidden" : "",
            )}
          ></div>
        </div>
        {text && (
          <div className="flex flex-col items-center gap-1.5 px-4 overflow-hidden">
            <span className="text-xs font-medium text-indigo-500 animate-pulse">
              Loading...
            </span>
            <p className="text-xs font-medium text-slate-400">{text}</p>
          </div>
        )}
      </div>
    );
  }
}

export default LoadingSpinner;
