import React, { Component } from "react";
import { HiInformationCircle } from "react-icons/hi2";

/**
 * MetricCard - Hiển thị một metric với icon, label và value
 * Class Component để consistent với codebase
 */
class MetricCard extends Component {
  render() {
    const {
      icon,
      label,
      value,
      iconBg = "bg-transparent",
      iconColor = "text-slate-600",
      infoIcon = false,
      className = "",
    } = this.props;

    return (
      <div
        className={`bg-slate-50 rounded-lg p-4 border border-slate-300 ${className}`}
      >
        <div className="flex items-center gap-2 mb-2">
          {icon && (
            <div className={`p-1.5 rounded ${iconBg}`}>
              {React.cloneElement(icon, { size: 18, className: iconColor })}
            </div>
          )}
          <span className="text-xs text-slate-500 font-medium">{label}</span>
          {infoIcon && (
            <HiInformationCircle size={12} className="text-slate-400" />
          )}
        </div>
        <p className="text-2xl font-light text-slate-900">{value}</p>
      </div>
    );
  }
}

export default MetricCard;
