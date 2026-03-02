/**
 * Account Status Badge Component
 *
 * Hiển thị trạng thái health của account với màu sắc phù hợp
 */
import React from "react";
import {
  HiCheckCircle,
  HiExclamationCircle,
  HiExclamationTriangle,
  HiXCircle,
  HiArrowPath,
} from "react-icons/hi2";
import { AccountStatus, getStatusConfig } from "../constants/accountStatus";

// Re-export for backward compatibility
export { AccountStatus };

// Icon mapping (kept in component file since icons are React-specific)
const STATUS_ICONS = {
  [AccountStatus.CONNECTED]: HiCheckCircle,
  [AccountStatus.WARNING]: HiExclamationTriangle,
  [AccountStatus.DISCONNECTED]: HiXCircle,
  [AccountStatus.EXPIRED]: HiExclamationCircle,
  [AccountStatus.RECONNECT_REQUIRED]: HiArrowPath,
};

/**
 * Account Status Badge
 */
export function AccountStatusBadge({
  status,
  size = "sm",
  showLabel = true,
  className = "",
}) {
  const config = getStatusConfig(status);
  const Icon = STATUS_ICONS[status] || HiCheckCircle;

  const sizeClasses = {
    xs: "text-xs px-1.5 py-0.5",
    sm: "text-sm px-2 py-1",
    md: "text-base px-3 py-1.5",
  };

  const iconSizes = {
    xs: "w-3 h-3",
    sm: "w-4 h-4",
    md: "w-5 h-5",
  };

  return (
    <span
      className={`
                inline-flex items-center gap-1 rounded-full font-medium
                ${config.bgColor} ${config.textColor} ${config.borderColor}
                border ${sizeClasses[size]} ${className}
            `}
    >
      <Icon className={iconSizes[size]} />
      {showLabel && <span>{config.label}</span>}
    </span>
  );
}

/**
 * Account Status Dot (minimal version)
 */
export function AccountStatusDot({ status, size = "sm", className = "" }) {
  const config = getStatusConfig(status);

  const sizeClasses = {
    xs: "w-2 h-2",
    sm: "w-2.5 h-2.5",
    md: "w-3 h-3",
  };

  const colorClasses = {
    green: "bg-green-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
    orange: "bg-orange-500",
    purple: "bg-purple-500",
  };

  return (
    <span
      className={`
                inline-block rounded-full ${sizeClasses[size]} ${colorClasses[config.color]}
                ${className}
            `}
      title={config.label}
    />
  );
}

/**
 * Health Issue List
 */
export function HealthIssueList({ issues = [], className = "" }) {
  if (!issues || issues.length === 0) return null;

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "CRITICAL":
        return "text-red-600 bg-red-50";
      case "ERROR":
        return "text-red-500 bg-red-50";
      case "WARNING":
        return "text-yellow-600 bg-yellow-50";
      default:
        return "text-blue-600 bg-blue-50";
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case "CRITICAL":
      case "ERROR":
        return HiXCircle;
      case "WARNING":
        return HiExclamationTriangle;
      default:
        return HiExclamationCircle;
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Performance: Combine filter + map into single reduce iteration */}
      {issues.reduce((acc, issue, index) => {
        // Skip resolved issues
        if (issue.resolvedAt) return acc;

        const Icon = getSeverityIcon(issue.severity);
        acc.push(
          <div
            key={index}
            className={`
                            flex items-start gap-2 p-2 rounded-md
                            ${getSeverityColor(issue.severity)}
                        `}
          >
            <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm">{issue.message}</p>
              <p className="text-xs opacity-75 mt-1">
                {new Date(issue.detectedAt).toLocaleString("vi-VN")}
              </p>
            </div>
          </div>,
        );
        return acc;
      }, [])}
    </div>
  );
}

export default AccountStatusBadge;
