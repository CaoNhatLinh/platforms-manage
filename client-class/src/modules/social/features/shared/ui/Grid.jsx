import React from "react";

import { cn } from "../../../utils/uiUtils";

const Grid = ({
  children,
  cols = 1,
  gap = 4,
  align,
  className,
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
