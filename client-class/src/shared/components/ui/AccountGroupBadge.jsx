/**
 * AccountGroupBadge
 *
 * Small badge/chip showing an account group with color indicator.
 * Used inline in account lists, tables, and selectors.
 *
 * Lives in shared/components/ui because it's used across multiple features:
 * Accounts page, AccountTable, Insights/NoAccountPlaceholder.
 */

import React, { Component } from "react";

class AccountGroupBadge extends React.Component {
  render() {
    const { group, size = "sm", onClick, className = "" } = this.props;

    if (!group) return null;

    const sizeClasses = {
      xs: "text-[7px] px-1.5 py-0.5 gap-1",
      sm: "text-[8px] px-2 py-0.5 gap-1.5",
      md: "text-[9px] px-2.5 py-1 gap-1.5",
    };

    return (
      <span
        onClick={onClick}
        className={`inline-flex items-center rounded-full font-semibold border transition-all duration-200 ${
          onClick ? "cursor-pointer hover:shadow-md hover:scale-105" : ""
        } ${sizeClasses[size] || sizeClasses.sm} ${className}`}
        style={{
          borderColor: group.color ? `${group.color}60` : "#e2e8f0",
          backgroundColor: group.color ? `${group.color}15` : "#f8fafc",
          color: group.color || "#64748b",
        }}
      >
        <span
          className="w-2 h-2 rounded-full flex-shrink-0 border border-white/50"
          style={{ backgroundColor: group.color || "#94a3b8" }}
        />
        <span className="truncate">{group.name}</span>
      </span>
    );
  }
}

export default AccountGroupBadge;
