import React from "react";
import { cn } from "../../utils/uiUtils";

/**
 * Badge - Status badge component
 * @param {string} variant - 'success' | 'warning' | 'error' | 'info' | 'neutral'
 * @param {string} children - Badge text
 * @param {ReactNode} icon - Optional icon
 */
class Badge extends React.Component {
  render() {
    const { variant = "neutral", children, icon, className } = this.props;

    const variants = {
      success: "bg-emerald-50 text-emerald-700 border-emerald-200",
      warning: "bg-amber-50 text-amber-700 border-amber-200",
      error: "bg-rose-50 text-rose-700 border-rose-200",
      info: "bg-blue-50 text-blue-700 border-blue-200",
      neutral:
        "bg-[var(--color-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]",
      purple: "bg-purple-50 text-purple-700 border-purple-200",
      custom:
        "bg-[var(--color-primary)] text-[var(--color-primary-foreground)] border-transparent", // Fallback or custom
      pink: "bg-pink-50 text-pink-700 border-pink-200",
      primary:
        "bg-[var(--color-primary)] text-[var(--color-primary-foreground)] border-transparent",
      outline:
        "bg-transparent text-[var(--color-text-secondary)] border-[var(--color-border)]",
    };

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors",
          variants[variant],
          className,
        )}
      >
        {icon && <span className="flex-shrink-0 opacity-70">{icon}</span>}
        <span className="truncate">{children}</span>
      </span>
    );
  }
}

export default Badge;
