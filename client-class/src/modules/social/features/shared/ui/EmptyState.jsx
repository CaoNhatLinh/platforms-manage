import React from "react";

import { cn } from "../../../utils/uiUtils";

const EmptyState = ({
  icon,
  title,
  description,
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
