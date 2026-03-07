import React from "react";

import {
  HiArrowPath,
  HiCheckCircle,
  HiExclamationCircle,
  HiExclamationTriangle,
  HiXCircle,
} from "react-icons/hi2";

import { ACCOUNT_STATUS, getStatusConfig } from "../../../../constants/accountStatus";

const STATUS_ICONS = {
  [ACCOUNT_STATUS.CONNECTED]: HiCheckCircle,
  [ACCOUNT_STATUS.WARNING]: HiExclamationTriangle,
  [ACCOUNT_STATUS.DISCONNECTED]: HiXCircle,
  [ACCOUNT_STATUS.EXPIRED]: HiExclamationCircle,
  [ACCOUNT_STATUS.RECONNECT_REQUIRED]: HiArrowPath,
};

const BADGE_SIZE_CLASSES = {
  xs: "text-xs px-1.5 py-0.5",
  sm: "text-sm px-2 py-1",
  md: "text-base px-3 py-1.5",
};

const ICON_SIZE_CLASSES = {
  xs: "w-3 h-3",
  sm: "w-4 h-4",
  md: "w-5 h-5",
};

const AccountStatusBadge = ({
  status,
  size = "sm",
  showLabel = true,
  className = "",
}) => {
  const config = getStatusConfig(status);
  const Icon = STATUS_ICONS[status] || HiCheckCircle;

  return (
    <span
      className={`
                inline-flex items-center gap-1 rounded-full font-medium
                ${config.bgColor} ${config.textColor} ${config.borderColor}
                border ${BADGE_SIZE_CLASSES[size]} ${className}
            `}
    >
      <Icon className={ICON_SIZE_CLASSES[size]} />
      {showLabel && <span>{config.label}</span>}
    </span>
  );
};

const DOT_SIZE_CLASSES = {
  xs: "w-2 h-2",
  sm: "w-2.5 h-2.5",
  md: "w-3 h-3",
};

const DOT_COLOR_CLASSES = {
  green: "bg-green-500",
  yellow: "bg-yellow-500",
  red: "bg-red-500",
  orange: "bg-orange-500",
  purple: "bg-purple-500",
};

const AccountStatusDot = ({ status, size = "sm", className = "" }) => {
  const config = getStatusConfig(status);

  return (
    <span
      className={`
                inline-block rounded-full ${DOT_SIZE_CLASSES[size]} ${DOT_COLOR_CLASSES[config.color]}
                ${className}
            `}
      title={config.label}
    />
  );
};

const SEVERITY_COLORS = {
  CRITICAL: "text-red-600 bg-red-50",
  ERROR: "text-red-500 bg-red-50",
  WARNING: "text-yellow-600 bg-yellow-50",
};

const DEFAULT_SEVERITY_COLOR = "text-blue-600 bg-blue-50";

const getSeverityColor = (severity) =>
  SEVERITY_COLORS[severity] || DEFAULT_SEVERITY_COLOR;

const getSeverityIcon = (severity) => {
  if (severity === "CRITICAL" || severity === "ERROR") return HiXCircle;
  if (severity === "WARNING") return HiExclamationTriangle;
  return HiExclamationCircle;
};

const HealthIssueList = ({ issues = [], className = "" }) => {
  if (!issues || issues.length === 0) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {issues.reduce((acc, issue, index) => {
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
};

export { ACCOUNT_STATUS, AccountStatusBadge, AccountStatusDot, HealthIssueList };
export default AccountStatusBadge;
