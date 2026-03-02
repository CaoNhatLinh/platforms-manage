import React from "react";
import { cn } from "../../utils/uiUtils";

/**
 * Grid - Grid layout component
 * @param {number} cols - Number of columns (1-12)
 * @param {number} gap - Spacing (0-32)
 * @param {string} align - 'start' | 'center' | 'end' | 'stretch'
 */
const Grid = ({
  children,
  cols = 1,
  gap = 4,
  align,
  className,
  // as: Tag = 'div',
  ...props
}) => {
  return (
    <div
      className={cn(
        "grid",
        cols && `grid-cols-${cols}`,
        gap && `gap-${gap}`,
        align && `items-${align}`,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export default Grid;
