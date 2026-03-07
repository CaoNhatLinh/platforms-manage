"use client";

import { cn } from "../../../utils/uiUtils";

const DEFAULT_DIRECTION = "col";
const DEFAULT_GAP = 4;

const getStackClasses = ({
  align,
  className,
  direction = DEFAULT_DIRECTION,
  fullWidth = false,
  gap = DEFAULT_GAP,
  justify,
  wrap = false,
}) => {
  return cn(
    "flex",
    direction === "row" ? "flex-row" : "flex-col",
    gap ? `gap-${gap}` : undefined,
    align ? `items-${align}` : undefined,
    justify ? `justify-${justify}` : undefined,
    wrap ? "flex-wrap" : undefined,
    fullWidth ? "w-full" : undefined,
    className,
  );
};

const Stack = ({
  align,
  children,
  className,
  direction = DEFAULT_DIRECTION,
  fullWidth = false,
  gap = DEFAULT_GAP,
  justify,
  wrap = false,
  ...props
}) => {
  const classes = getStackClasses({
    align,
    className,
    direction,
    fullWidth,
    gap,
    justify,
    wrap,
  });

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

export default Stack;
