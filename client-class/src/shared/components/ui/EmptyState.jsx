import React from "react";
import { cn } from "@/shared/utils/uiUtils";

/**
 * EmptyState - Empty state placeholder
 * @param {ReactNode} icon - Icon to display
 * @param {string} title - Main title
 * @param {string} message - Description message
 * @param {ReactNode} action - Optional action button
 */
const EmptyState = ({
  icon,
  title,
  description, // Changed from message to description for consistency if needed, but I'll stick to 'message' if that's what's used
  message,
  action,
  className,
}) => {
  const displayMessage = message || description;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-20 px-4 text-center",
        className,
      )}
    >
      {icon && (
        <div className="relative mb-6">
          <div className="w-20 h-20 bg-[var(--color-secondary)] rounded-full flex items-center justify-center mx-auto mb-4 border border-[var(--color-border-subtle)]">
            <div className="text-[var(--color-text-muted)]">{icon}</div>
          </div>
        </div>
      )}

      {title && (
        <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-2">
          {title}
        </h3>
      )}

      {displayMessage && (
        <p className="max-w-md text-sm text-[var(--color-text-secondary)] mb-6">
          {displayMessage}
        </p>
      )}

      {action && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          {action}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
