import React from "react";
import { getPlatformConfig } from "@/shared/constants/platformConfig";
import { FaFacebook, FaInstagram, FaTiktok } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { HiQuestionMarkCircle } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

/**
 * A standardized platform badge component.
 * Renders an "Authentic" colored platform icon (Blue FB, Gradient Insta, Colorful Google).
 * Designed to look good on both white backgrounds and as stickers/badges on images.
 *
 * Default: Renders with a white circular background (badge style).
 *
 * Usage:
 * <PlatformBadge platform="facebook" className="w-5 h-5" />
 */
const PlatformBadge = ({
  platform,
  className = "w-5 h-5",
  iconClassName = "",
  iconSize,
  showBackground = true,
}) => {
  const config = getPlatformConfig(platform);
  const platformId = config.id || "facebook";

  const renderIcon = () => {
    const defaultScale = showBackground ? "60%" : "100%";
    const style = !iconSize
      ? { width: defaultScale, height: defaultScale }
      : { width: iconSize, height: iconSize };
    const commonClass = cn("transition-all", iconClassName);

    let Icon;

    switch (platformId) {
      case "facebook":
        Icon = (
          <FaFacebook
            className={cn("text-[#1877F2]", commonClass)}
            style={style}
          />
        );
        break;
      case "instagram":
        Icon = (
          <>
            <svg width="0" height="0" className="absolute">
              <radialGradient
                id="badge-insta-gradient"
                r="150%"
                cx="30%"
                cy="107%"
              >
                <stop stopColor="#fdf497" offset="0" />
                <stop stopColor="#fdf497" offset="0.05" />
                <stop stopColor="#fd5949" offset="0.45" />
                <stop stopColor="#d6249f" offset="0.6" />
                <stop stopColor="#285AEB" offset="0.9" />
              </radialGradient>
            </svg>
            <FaInstagram
              className={commonClass}
              style={{ ...style, fill: "url(#badge-insta-gradient)" }}
            />
          </>
        );
        break;
      case "tiktok":
        Icon = (
          <FaTiktok className={cn("text-black", commonClass)} style={style} />
        );
        break;
      case "google":
        Icon = <FcGoogle className={commonClass} style={style} />;
        break;
      default:
        Icon = (
          <HiQuestionMarkCircle
            className={cn("text-slate-400", commonClass)}
            style={style}
          />
        );
        break;
    }

    return Icon;
  };

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-full flex-shrink-0 border-2 border-white/50",
        showBackground ? "bg-white shadow-sm ring-1 ring-slate-100" : "",
        className,
      )}
    >
      {renderIcon()}
    </div>
  );
};

export default PlatformBadge;
