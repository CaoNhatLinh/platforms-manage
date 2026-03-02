import React from "react";
import {
  HiClock,
  HiCheckCircle,
  HiPauseCircle,
  HiExclamationCircle,
  HiDocumentText,
} from "react-icons/hi2";

/**
 * PostStatusBadge - Badge hiển thị trạng thái post
 *
 * @param {Object} props
 * @param {'scheduled' | 'published' | 'paused' | 'failed' | 'draft'} props.status
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.showIcon - Hiển thị icon hay không
 * @param {'sm' | 'md'} props.size - Kích thước badge
 */
const PostStatusBadge = ({
  status,
  className = "",
  showIcon = true,
  size = "sm",
}) => {
  const normalizedStatus = status?.toLowerCase() || "draft";

  const config = {
    scheduled: {
      label: "Scheduled",
      icon: HiClock,
      bgColor: "bg-blue-50",
      textColor: "text-blue-700",
      borderColor: "border-blue-200",
      iconColor: "text-blue-500",
    },
    published: {
      label: "Published",
      icon: HiCheckCircle,
      bgColor: "bg-green-50",
      textColor: "text-green-700",
      borderColor: "border-green-200",
      iconColor: "text-green-500",
    },
    paused: {
      label: "Paused",
      icon: HiPauseCircle,
      bgColor: "bg-amber-50",
      textColor: "text-amber-700",
      borderColor: "border-amber-200",
      iconColor: "text-amber-500",
    },
    failed: {
      label: "Failed",
      icon: HiExclamationCircle,
      bgColor: "bg-red-50",
      textColor: "text-red-700",
      borderColor: "border-red-200",
      iconColor: "text-red-500",
    },
    draft: {
      label: "Draft",
      icon: HiDocumentText,
      bgColor: "bg-slate-50",
      textColor: "text-slate-600",
      borderColor: "border-slate-200",
      iconColor: "text-slate-400",
    },
  };

  const statusConfig = config[normalizedStatus] || config.draft;
  const Icon = statusConfig.icon;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
  };

  const iconSizes = {
    sm: 12,
    md: 14,
  };

  return (
    <span
      className={`
                inline-flex items-center gap-1 font-semibold rounded-full border
                ${statusConfig.bgColor} ${statusConfig.textColor} ${statusConfig.borderColor}
                ${sizeClasses[size]}
                ${className}
            `}
    >
      {showIcon && (
        <Icon size={iconSizes[size]} className={statusConfig.iconColor} />
      )}
      {statusConfig.label}
    </span>
  );
};

export default PostStatusBadge;
