import React from "react";

import {
  HiArrowPath,
  HiCheckCircle,
  HiClock,
  HiDocumentDuplicate,
  HiInboxStack,
  HiXCircle,
} from "react-icons/hi2";

import { logInfo } from "../../../../../utils/logger";

const PUBLISH_STATUS_CONFIGS = {
  scheduled: {
    label: "Scheduled",
    color: "bg-blue-100 text-blue-700 border border-blue-200",
    Icon: HiClock,
    iconColor: "text-blue-500",
  },
  pending: {
    label: "Pending",
    color: "bg-blue-100 text-blue-700 border border-blue-200",
    Icon: HiClock,
    iconColor: "text-blue-500",
  },
  queued: {
    label: "Queued",
    color: "bg-blue-100 text-blue-700 border border-blue-200",
    Icon: HiClock,
    iconColor: "text-blue-500",
  },

  publishing: {
    label: "Publishing...",
    color: "bg-yellow-100 text-yellow-700 border border-yellow-200",
    Icon: HiArrowPath,
    iconColor: "text-yellow-500 animate-spin",
  },
  processing: {
    label: "Processing...",
    color: "bg-yellow-100 text-yellow-700 border border-yellow-200",
    Icon: HiArrowPath,
    iconColor: "text-yellow-500 animate-spin",
  },

  published: {
    label: "Published",
    color: "bg-green-100 text-green-700 border border-green-200",
    Icon: HiCheckCircle,
    iconColor: "text-green-500",
  },
  delivered: {
    label: "Delivered",
    color: "bg-green-100 text-green-700 border border-green-200",
    Icon: HiCheckCircle,
    iconColor: "text-green-500",
  },
  success: {
    label: "Published",
    color: "bg-green-100 text-green-700 border border-green-200",
    Icon: HiCheckCircle,
    iconColor: "text-green-500",
  },

  failed: {
    label: "Failed",
    color: "bg-red-100 text-red-700 border border-red-200",
    Icon: HiXCircle,
    iconColor: "text-red-500",
  },
  error: {
    label: "Error",
    color: "bg-red-100 text-red-700 border border-red-200",
    Icon: HiXCircle,
    iconColor: "text-red-500",
  },

  paused: {
    label: "Paused",
    color: "bg-amber-100 text-amber-600 border border-amber-200",
    Icon: HiClock,
    iconColor: "text-amber-500",
  },
  hold: {
    label: "On Hold",
    color: "bg-amber-100 text-amber-600 border border-amber-200",
    Icon: HiClock,
    iconColor: "text-amber-500",
  },

  draft: {
    label: "Draft",
    color: "bg-slate-100 text-slate-600 border border-slate-200",
    Icon: HiDocumentDuplicate,
    iconColor: "text-slate-400",
  },
  unscheduled: {
    label: "Unscheduled",
    color: "bg-slate-100 text-slate-600 border border-slate-200",
    Icon: HiInboxStack,
    iconColor: "text-slate-400",
  },
};

/**
 * Pure function to render a publish status badge.
 * @param {string} status - The post's publish status string
 * @returns {React.ReactElement|null}
 */
export function getPostStatusBadge(status) {
  const statusLower = (status || "").toLowerCase().trim();

  if (!statusLower) {
    return null;
  }

  const config = PUBLISH_STATUS_CONFIGS[statusLower];

  if (!config) {
    logInfo("[PostManagement] Unknown post status", status);
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
        <HiDocumentDuplicate className="w-3.5 h-3.5 text-slate-400" />
        {status}
      </span>
    );
  }

  const IconComponent = config.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border ${config.color}`}
    >
      <IconComponent className={`w-3.5 h-3.5 ${config.iconColor}`} />
      {config.label}
    </span>
  );
}
