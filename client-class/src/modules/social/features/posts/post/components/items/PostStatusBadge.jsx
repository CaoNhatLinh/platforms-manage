import {
  HiCheckCircle,
  HiClock,
  HiDocumentText,
  HiExclamationCircle,
  HiPauseCircle,
} from "react-icons/hi2";

const STATUS_CONFIG = {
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

const SIZE_CLASSES = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs",
  lg: "px-3 py-1.5 text-sm",
};

const ICON_SIZES = {
  sm: 12,
  md: 14,
  lg: 16,
};

const PostStatusBadge = ({
  status,
  size = "md",
  showIcon = true,
  className = "",
}) => {
  const normalizedStatus = status?.toLowerCase() || "draft";
  const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.draft;
  const Icon = statusConfig.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1 font-semibold rounded-full border
        ${statusConfig.bgColor} ${statusConfig.textColor} ${statusConfig.borderColor}
        ${SIZE_CLASSES[size]}
        ${className}
      `}
    >
      {showIcon && (
        <Icon size={ICON_SIZES[size]} className={statusConfig.iconColor} />
      )}
      {statusConfig.label}
    </span>
  );
};

export default PostStatusBadge;
