/**
 * AccountHealthBadge Component
 *
 * Status badge hiển thị health status của account
 * Pattern: Class Component với React Icons (HI2)
 */

import React, { Component } from "react";
import {
  HiCheckCircle,
  HiExclamationTriangle,
  HiXCircle,
  HiCloud,
} from "react-icons/hi2";

/**
 * @typedef {'healthy' | 'warning' | 'error' | 'disconnected'} HealthStatus
 */

class AccountHealthBadge extends Component {
  /**
   * Get badge config based on status
   */
  getBadgeConfig(status) {
    const configs = {
      healthy: {
        Icon: HiCheckCircle,
        className: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
        iconClassName: "text-emerald-500",
        label: "Healthy",
        dotClassName: "bg-emerald-500 ring-emerald-200",
      },
      warning: {
        Icon: HiExclamationTriangle,
        className: "bg-amber-50 text-amber-700 border-amber-200/60",
        iconClassName: "text-amber-600",
        label: "Warning",
        dotClassName: "bg-amber-500 ring-amber-200",
      },
      error: {
        Icon: HiXCircle,
        className: "bg-red-50 text-red-700 border-red-200/60",
        iconClassName: "text-red-600",
        label: "Error",
        dotClassName: "bg-red-500 ring-red-200",
      },
      disconnected: {
        Icon: HiCloud,
        className: "bg-slate-50 text-slate-700 border-slate-200/60",
        iconClassName: "text-slate-500",
        label: "Disconnected",
        dotClassName: "bg-slate-400 ring-slate-200",
      },
    };

    return configs[status] || configs.disconnected;
  }

  render() {
    const {
      status,
      size = "md",
      showIcon = true,
      showLabel = true,
    } = this.props;
    const config = this.getBadgeConfig(status);
    const { Icon, className, label, dotClassName } = config;

    // Size variants
    const sizeClasses = {
      sm: {
        badge: "px-2 py-0.5 text-xs",
        icon: 10,
        dot: "w-1 h-1",
      },
      md: {
        badge: "px-2.5 py-1 text-xs",
        icon: 12,
        dot: "w-1.5 h-1.5",
      },
    };

    const sizeClass = sizeClasses[size] || sizeClasses.md;

    return (
      <span
        className={`inline-flex items-center gap-1.5 ${sizeClass.badge} rounded-full font-bold border shadow-sm ${className}`}
      >
        {showIcon && (
          <span
            className={`${sizeClass.dot} rounded-full ring-2 ${dotClassName}`}
          ></span>
        )}
        {showLabel && <span>{label}</span>}
      </span>
    );
  }
}

export default AccountHealthBadge;
