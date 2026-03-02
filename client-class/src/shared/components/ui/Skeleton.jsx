"use client";

import { cn } from "@/shared/utils/uiUtils";

const VARIANTS = {
  circle: "rounded-full border border-slate-100",
  rect: "rounded-md",
  text: "rounded-md h-3 w-full mb-2",
};

const getSkeletonClasses = (variant, className) => {
  return cn(
    "animate-pulse bg-slate-100 relative overflow-hidden",
    VARIANTS[variant] || VARIANTS.rect,
    className,
  );
};

const Skeleton = ({
  className = "",
  height,
  style = {},
  variant = "rect",
  width,
  ...props
}) => {
  const classes = getSkeletonClasses(variant, className);
  const skeletonStyle = { height, width, ...style };

  return (
    <div className={classes} style={skeletonStyle} {...props}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </div>
  );
};

export default Skeleton;
