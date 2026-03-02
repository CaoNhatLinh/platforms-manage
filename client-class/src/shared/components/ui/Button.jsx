import React from "react";
import { cn } from "../../utils/uiUtils";

/**
 * Button - Modern button component
 * @param {string} variant - 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
 * @param {string} size - 'sm' | 'md' | 'lg'
 * @param {ReactNode} icon - Optional icon
 * @param {boolean} disabled
 * @param {boolean} loading
 */
class Button extends React.Component {
  render() {
    const {
      variant = "primary",
      size = "md",
      icon,
      children,
      disabled,
      loading,
      className = "",
      ...props
    } = this.props;

    const variants = {
      primary:
        "bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] shadow-sm hover:shadow-md active:translate-y-[1px]",
      secondary:
        "bg-[var(--color-surface)] text-[var(--color-text-main)] border border-[var(--color-border-main)] hover:bg-[var(--color-secondary)] shadow-sm active:translate-y-[1px]",
      outline:
        "bg-transparent border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-text-main)]",
      ghost:
        "bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-text-main)]",
      danger:
        "bg-red-600 text-white hover:bg-red-700 shadow-sm hover:shadow-md active:translate-y-[1px]",
      indigo:
        "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] shadow-sm hover:shadow-md active:translate-y-[1px]",
    };

    const sizes = {
      sm: "h-7 px-3 text-xs gap-1.5 rounded-[var(--radius-sm)]",
      md: "h-9 px-4 text-sm gap-2 rounded-[var(--radius-md)]",
      lg: "h-11 px-6 text-base gap-2.5 rounded-[var(--radius-md)]",
      icon: "h-9 w-9 p-0 justify-center rounded-[var(--radius-md)]",
    };

    return (
      <button
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-all duration-200 outline-none border-transparent",
          "focus:ring-2 focus:ring-[var(--color-text-muted)]/20 focus:ring-offset-1",
          variants[variant],
          sizes[size],
          (disabled || loading) &&
            "opacity-50 cursor-not-allowed pointer-events-none grayscale",
          className,
        )}
        {...props}
      >
        {loading ? (
          <svg
            className="animate-spin h-3.5 w-3.5 mr-2"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        ) : icon ? (
          <span className="flex items-center shrink-0">{icon}</span>
        ) : null}
        {children}
      </button>
    );
  }
}

export default Button;
