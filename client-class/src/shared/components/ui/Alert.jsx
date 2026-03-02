import React from "react";
import {
  HiCheckCircle,
  HiExclamationTriangle,
  HiXCircle,
  HiInformationCircle,
} from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

/**
 * Alert - Alert/Banner component
 * @param {string} variant - 'success' | 'warning' | 'error' | 'info'
 * @param {string} title - Alert title
 * @param {string} message - Alert message
 * @param {Function} onClose - Close handler
 */
class Alert extends React.Component {
  render() {
    const { variant = "info", title, message, onClose, className } = this.props;

    const variants = {
      success: {
        container: "bg-emerald-50 border-emerald-500 text-emerald-900",
        icon: HiCheckCircle,
        status: "protocol.success",
      },
      warning: {
        container: "bg-amber-50 border-amber-500 text-amber-900",
        icon: HiExclamationTriangle,
        status: "system.warning",
      },
      error: {
        container: "bg-rose-50 border-rose-500 text-rose-900",
        icon: HiXCircle,
        status: "critical.error",
      },
      info: {
        container: "bg-indigo-50 border-indigo-500 text-indigo-900",
        icon: HiInformationCircle,
        status: "data.information",
      },
    };

    const config = variants[variant] || variants.info;
    const Icon = config.icon;

    return (
      <div
        className={cn(
          "border-l-4 rounded-[var(--radius-md)] p-4 transition-all duration-300 animate-in slide-in-from-left duration-300",
          config.container,
          className,
        )}
      >
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 mt-0.5">
            <Icon className="w-5 h-5 opacity-80" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-medium opacity-50">
                {config.status}
              </span>
              {title && (
                <h4 className="text-sm font-semibold leading-none">{title}</h4>
              )}
            </div>
            {message && (
              <p className="text-xs opacity-80 leading-relaxed">{message}</p>
            )}
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="hover:bg-black/5 p-1 transition-colors rounded-md"
            >
              <HiXCircle className="w-4 h-4 opacity-50" />
            </button>
          )}
        </div>
      </div>
    );
  }
}

export default Alert;
