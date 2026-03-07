import {
  HiCheckCircle,
  HiClock,
  HiDocumentDuplicate,
  HiEye,
  HiInboxStack,
  HiPencilSquare,
  HiXCircle,
} from "react-icons/hi2";

export const PUBLISH_STATUS_TABS = [
  {
    id: "queued",
    label: "Scheduled",
    icon: HiClock,
    color: "blue",
    status: "scheduled",
  },
  {
    id: "unscheduled",
    label: "Drafts",
    icon: HiInboxStack,
    color: "slate",
    status: "draft",
  },
  {
    id: "pending_review",
    label: "Pending Approval",
    icon: HiEye,
    color: "amber",
    status: null,
  },
  {
    id: "delivered",
    label: "Published",
    icon: HiCheckCircle,
    color: "green",
    status: "published",
  },
  {
    id: "error",
    label: "Failed",
    icon: HiXCircle,
    color: "red",
    status: "failed",
  },
];

export const APPROVAL_STATUS = {
  PENDING_APPROVAL: {
    label: "Pending Approval",
    color: "bg-amber-100 text-amber-700 border border-amber-200",
    Icon: HiClock,
    iconColor: "text-amber-500",
  },
  PENDING_CORRECTION: {
    label: "Needs Revision",
    color: "bg-orange-100 text-orange-700 border border-orange-200",
    Icon: HiPencilSquare,
    iconColor: "text-orange-500",
  },
  PENDING_CLIENT_APPROVAL: {
    label: "Client Review",
    color: "bg-purple-100 text-purple-700 border border-purple-200",
    Icon: HiEye,
    iconColor: "text-purple-500",
  },
  APPROVED: {
    label: "Approved",
    color: "bg-green-100 text-green-700 border border-green-200",
    Icon: HiCheckCircle,
    iconColor: "text-green-500",
  },
  DRAFT: {
    label: "Draft",
    color: "bg-slate-100 text-slate-600 border border-slate-200",
    Icon: HiDocumentDuplicate,
    iconColor: "text-slate-400",
  },
};

export const POSTS_PER_PAGE = 15;

export const APPROVAL_SUB_FILTER_MAP = {
  pending_approval: "pending_approval",
  approved: "approved",
  revision_requested: "revision_requested",
  rejected: "rejected",
};

export const APPROVAL_STATUS_NORMALIZE_MAP = {
  pending: "pending_approval",
  pending_approval: "pending_approval",
  pending_correction: "revision_requested",
  approved: "approved",
  rejected: "rejected",
  none: "none",
  draft: "none",
};

export const normalizeApprovalStatus = (status) => {
  const raw = (status || "PENDING").toLowerCase();
  return APPROVAL_STATUS_NORMALIZE_MAP[raw] || "pending_approval";
};

export const deduplicateById = (arr) =>
  Array.from(new Map(arr.map((p) => [p.id, p])).values());
