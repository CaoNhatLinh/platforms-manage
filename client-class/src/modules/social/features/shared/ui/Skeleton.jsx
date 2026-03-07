"use client";

import { cn } from "../../../utils/uiUtils";

export const SkeletonLine = ({ className = "" }) => (
  <div className={cn("bg-slate-200 rounded animate-pulse", className)} />
);

export const SkeletonCircle = ({ className = "" }) => (
  <div className={cn("bg-slate-200 rounded-full animate-pulse", className)} />
);

export const SkeletonRect = ({ className = "" }) => (
  <div className={cn("bg-slate-200 rounded-md animate-pulse", className)} />
);

export const PostDetailSkeleton = ({ platform = "facebook" }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-none w-full mx-auto">
      <div className="p-3 sm:p-4 flex items-center gap-3">
        <SkeletonCircle className="w-10 h-10 flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <SkeletonLine className="h-4 w-32" />
          <SkeletonLine className="h-3 w-20 opacity-60" />
        </div>
        <SkeletonCircle className="w-8 h-8 opacity-20" />
      </div>

      <div className="px-3 sm:px-4 pb-3 space-y-2">
        <SkeletonLine className="h-4 w-full" />
        <SkeletonLine className="h-4 w-[90%]" />
        <SkeletonLine className="h-4 w-[60%]" />
      </div>

      {platform === "tiktok" || platform === "instagram_reel" ? (
        <div className="w-full aspect-[9/16] bg-slate-100 animate-pulse relative">
          <div className="absolute inset-0 flex items-center justify-center text-slate-200">
            <div className="w-12 h-12 border-2 border-slate-200 rounded-full" />
          </div>
        </div>
      ) : (
        <div className="w-full aspect-square sm:aspect-video bg-slate-100 animate-pulse relative">
          <div className="absolute inset-0 flex items-center justify-center text-slate-200">
            <div className="w-16 h-16 border-4 border-slate-200 rounded-lg" />
          </div>
        </div>
      )}

      <div className="px-3 sm:px-4 py-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SkeletonRect className="w-6 h-6 rounded-md" />
          <SkeletonLine className="h-3 w-12 hidden sm:block" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonRect className="w-6 h-6 rounded-md" />
          <SkeletonLine className="h-3 w-16 hidden sm:block" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonRect className="w-6 h-6 rounded-md" />
          <SkeletonLine className="h-3 w-14 hidden sm:block" />
        </div>
      </div>
    </div>
  );
};

export const PostListSkeleton = ({ count = 5 }) => {
  return (
    <div className="space-y-4 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex gap-4 p-4 border border-slate-100 rounded-xl bg-white"
        >
          <SkeletonRect className="w-24 h-24 flex-shrink-0" />
          <div className="flex-1 space-y-3 py-1">
            <div className="flex justify-between">
              <SkeletonLine className="h-5 w-1/3" />
              <SkeletonLine className="h-5 w-20" />
            </div>
            <SkeletonLine className="h-4 w-full" />
            <SkeletonLine className="h-4 w-2/3" />
            <div className="flex gap-2 pt-2">
              <SkeletonRect className="h-6 w-16 rounded-md" />
              <SkeletonRect className="h-6 w-16 rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const VARIANTS = {
  circle: "rounded-full border border-slate-100",
  rect: "rounded-md",
  text: "rounded-md h-3 w-full mb-2",
};

/**
 * Skeleton for Grid View
 */
export const PostGridSkeleton = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-100 rounded-xl overflow-hidden h-full flex flex-col"
        >
          <div className="p-4 flex items-center gap-3">
            <SkeletonCircle className="w-10 h-10 flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonLine className="h-4 w-24" />
              <SkeletonLine className="h-3 w-16 opacity-60" />
            </div>
          </div>
          <SkeletonRect className="w-full aspect-square bg-slate-100 rounded-md" />
          <div className="p-4 space-y-2 flex-1">
            <SkeletonLine className="h-4 w-full" />
            <SkeletonLine className="h-4 w-2/3" />
          </div>
          <div className="p-4 border-t border-slate-100 flex justify-between">
            <SkeletonRect className="w-8 h-8 rounded-md" />
            <SkeletonRect className="w-8 h-8 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton for Calendar Grid Cell
 */
export const CalendarCellSkeleton = () => {
  return (
    <div className="flex flex-col gap-1 p-1 h-full min-h-[80px]">
      <div className="flex justify-between items-center">
        <SkeletonLine className="h-3 w-6" /> {/* Date number */}
      </div>
      <div className="space-y-1 mt-1 flex-1">
        <SkeletonRect className="h-8 w-full rounded-md opacity-70" />
        <SkeletonRect className="h-8 w-full rounded-md opacity-40" />
      </div>
    </div>
  );
};

/**
 * Skeleton for Hover Preview Card
 */
export const PostHoverSkeleton = () => (
  <div className="bg-white p-4 rounded-xl shadow-lg w-[300px] border border-gray-200">
    <div className="flex gap-3 mb-3">
      <SkeletonRect className="w-16 h-16 rounded-md flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonLine className="h-4 w-full" />
        <SkeletonLine className="h-3 w-1/2" />
      </div>
    </div>
    <div className="flex justify-between pt-2 border-t border-slate-100">
      <SkeletonLine className="h-3 w-10" />
      <SkeletonLine className="h-3 w-10" />
      <SkeletonLine className="h-3 w-10" />
    </div>
  </div>
);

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
