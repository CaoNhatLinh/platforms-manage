import React from "react";
import { cn } from "../../utils/uiUtils";

/**
 * Section - Semantic section container
 * @param {string} title - Optional section title
 * @param {string} description - Optional section description
 */
const Section = ({
  children,
  title,
  description,
  className,
  headerClassName,
  // as: Tag = 'section',
  ...props
}) => {
  return (
    <section className={cn("flex flex-col gap-6 py-6", className)} {...props}>
      {(title || description) && (
        <div className={cn("flex flex-col gap-1", headerClassName)}>
          {title && (
            <h2 className="text-xl font-semibold text-text-main tracking-tight">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-sm text-text-muted">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  );
};

export default Section;
