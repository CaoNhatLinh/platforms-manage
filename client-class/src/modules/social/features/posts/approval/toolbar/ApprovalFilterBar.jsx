import React, { Component } from "react";

import {
  HiAdjustmentsHorizontal,
  HiArrowPath,
  HiCheckCircle,
  HiClock,
  HiXCircle,
} from "react-icons/hi2";

const APPROVAL_FILTERS = [
  {
    key: "all",
    label: "All",
    icon: HiAdjustmentsHorizontal,
    variant: "neutral",
  },
  {
    key: "pending_approval",
    label: "Pending",
    icon: HiClock,
    variant: "warning",
  },
  {
    key: "approved",
    label: "Approved",
    icon: HiCheckCircle,
    variant: "success",
  },
  {
    key: "revision_requested",
    label: "Needs Revision",
    icon: HiArrowPath,
    variant: "info",
  },
  { key: "rejected", label: "Rejected", icon: HiXCircle, variant: "error" },
];

class ApprovalFilterBar extends Component {
  render() {
    const {
      activeFilter,
      onFilterChange,
      counts = {},
      totalCount = 0,
    } = this.props;

    return (
      <div className="flex items-center gap-2 flex-wrap">
        {APPROVAL_FILTERS.map((filter) => {
          const Icon = filter.icon;
          const isActive = activeFilter === filter.key;
          const count =
            filter.key === "all" ? totalCount : counts[filter.key] || 0;

          return (
            <button
              key={filter.key}
              onClick={onFilterChange.bind(null, filter.key)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 border ${
                isActive
                  ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-sm"
                  : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-text-main)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{filter.label}</span>
              {count > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-semibold ${
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-[var(--color-secondary)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }
}

export default ApprovalFilterBar;
