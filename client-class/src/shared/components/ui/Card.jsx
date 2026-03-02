import React from "react";
import { cn } from "../../utils/uiUtils";

/**
 * Card - Base card component
 * @param {ReactNode} children
 * @param {string} title - Optional card title
 * @param {ReactNode} action - Optional action button/element
 * @param {boolean} hoverable - Enable hover effect
 */
class Card extends React.Component {
  render() {
    const {
      children,
      title,
      action,
      hoverable = false,
      className,
      contentClassName,
      ...props
    } = this.props;

    return (
      <div
        className={cn(
          "bg-[var(--color-surface)] rounded-[var(--radius-xl)] border border-[var(--color-border)] shadow-sm overflow-hidden",
          "transition-all duration-300",
          hoverable &&
            "hover:shadow-md cursor-pointer group hover:border-[var(--color-primary)]/20",
          className,
        )}
        {...props}
      >
        {(title || action) && (
          <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--color-border-subtle)]">
            {title && (
              <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
                {title}
              </h3>
            )}
            {action && <div className="flex items-center gap-2">{action}</div>}
          </div>
        )}
        <div className={cn("p-6", contentClassName)}>{children}</div>
      </div>
    );
  }
}

export default Card;
