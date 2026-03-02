/**
 * UnreadBadge
 *
 * Elegant badge component to show unread counts.
 * Supports multiple sizes, animated appearance, and pulsing effect.
 */

import React, { Component } from "react";

class UnreadBadge extends Component {
  formatCount = (count) => {
    if (count > 99) return "99+";
    if (count > 9 && this.props.size === "xs") return "9+";
    return count.toString();
  };

  render() {
    const {
      count = 0,
      size = "md",
      variant = "primary", // primary, danger, warning
      animate = true,
      pulse = false,
      showZero = false,
      className = "",
    } = this.props;

    // Don't render if count is 0 and showZero is false
    if (count === 0 && !showZero) return null;

    const sizeClasses = {
      xs: "min-w-[16px] h-[16px] text-[10px] px-1",
      sm: "min-w-[18px] h-[18px] text-[11px] px-1.5",
      md: "min-w-[20px] h-[20px] text-xs px-1.5",
      lg: "min-w-[24px] h-[24px] text-sm px-2",
    };

    const variantClasses = {
      primary: "bg-indigo-500 text-white",
      danger: "bg-rose-500 text-white",
      warning: "bg-amber-500 text-white",
      success: "bg-emerald-500 text-white",
    };

    return (
      <span
        className={`
                    inline-flex items-center justify-center
                    font-semibold rounded-full
                    ${sizeClasses[size]}
                    ${variantClasses[variant]}
                    ${animate ? "animate-in zoom-in-50 duration-200" : ""}
                    ${pulse ? "animate-pulse" : ""}
                    ${className}
                `}
      >
        {this.formatCount(count)}
      </span>
    );
  }
}

/**
 * UnreadDot
 *
 * Simple dot indicator without count.
 */
export class UnreadDot extends Component {
  render() {
    const {
      size = "md",
      variant = "primary",
      pulse = true,
      className = "",
    } = this.props;

    const sizeClasses = {
      xs: "w-1.5 h-1.5",
      sm: "w-2 h-2",
      md: "w-2.5 h-2.5",
      lg: "w-3 h-3",
    };

    const variantClasses = {
      primary: "bg-indigo-500",
      danger: "bg-rose-500",
      warning: "bg-amber-500",
      success: "bg-emerald-500",
    };

    return (
      <span className={`relative flex ${sizeClasses[size]} ${className}`}>
        <span
          className={`
                        absolute inline-flex h-full w-full rounded-full
                        ${variantClasses[variant]}
                        ${pulse ? "animate-ping opacity-75" : ""}
                    `}
        />
        <span
          className={`
                        relative inline-flex rounded-full
                        ${sizeClasses[size]}
                        ${variantClasses[variant]}
                    `}
        />
      </span>
    );
  }
}

/**
 * UnreadIndicator
 *
 * Combined badge/dot with smart display based on count.
 * Shows dot for 1, badge for 2+.
 */
export class UnreadIndicator extends Component {
  render() {
    const { count = 0, showDotOnly = false, ...rest } = this.props;

    if (count === 0) return null;

    if (showDotOnly || count === 1) {
      return <UnreadDot {...rest} />;
    }

    return <UnreadBadge count={count} {...rest} />;
  }
}

export default UnreadBadge;
