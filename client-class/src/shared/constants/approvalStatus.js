import {
    HiArchiveBox,
    HiArrowPath,
    HiCheckCircle,
    HiClock,
    HiExclamationTriangle,
    HiXCircle,
} from 'react-icons/hi2';

export const ApprovalStatus = {
    APPROVED: 'approved',
    ARCHIVED: 'archived',
    ESCALATED: 'escalated',
    EXPIRED: 'expired',
    MISSED_DEADLINE: 'missed_deadline',
    NONE: 'none',
    PENDING: 'pending',
    PENDING_APPROVAL: 'pending_approval',
    REJECTED: 'rejected',
    REVISION_REQUESTED: 'revision_requested',
};

export const APPROVAL_STATUS_CONFIG = {
    [ApprovalStatus.APPROVED]: {
        label: 'Approved',
        variant: 'success',
        icon: HiCheckCircle,
        text: 'text-emerald-600',
        bg: 'bg-emerald-50',
    },
    [ApprovalStatus.ARCHIVED]: {
        label: 'Archived',
        variant: 'neutral',
        icon: HiArchiveBox,
        text: 'text-slate-600',
        bg: 'bg-slate-50',
    },
    [ApprovalStatus.ESCALATED]: {
        label: 'Escalated',
        variant: 'error',
        icon: HiExclamationTriangle,
        text: 'text-red-600',
        bg: 'bg-red-50',
    },
    [ApprovalStatus.EXPIRED]: {
        label: 'Expired',
        variant: 'error',
        icon: HiExclamationTriangle,
        text: 'text-red-600',
        bg: 'bg-red-50',
    },
    [ApprovalStatus.MISSED_DEADLINE]: {
        label: 'Overdue',
        variant: 'error',
        icon: HiExclamationTriangle,
        text: 'text-orange-600',
        bg: 'bg-orange-50',
    },
    [ApprovalStatus.NONE]: {
        label: 'Draft',
        variant: 'neutral',
        icon: null,
        text: 'text-slate-500',
        bg: 'bg-slate-50',
    },
    [ApprovalStatus.PENDING]: {
        label: 'Pending',
        variant: 'warning',
        icon: HiClock,
        text: 'text-amber-600',
        bg: 'bg-amber-50',
    },
    [ApprovalStatus.PENDING_APPROVAL]: {
        label: 'Pending',
        variant: 'warning',
        icon: HiClock,
        text: 'text-amber-600',
        bg: 'bg-amber-50',
    },
    [ApprovalStatus.REJECTED]: {
        label: 'Rejected',
        variant: 'error',
        icon: HiXCircle,
        text: 'text-rose-600',
        bg: 'bg-rose-50',
    },
    [ApprovalStatus.REVISION_REQUESTED]: {
        label: 'Revision',
        variant: 'info',
        icon: HiArrowPath,
        text: 'text-blue-600',
        bg: 'bg-blue-50',
    },
};

export const resolveApprovalStatus = (raw, fallback = ApprovalStatus.NONE) => {
    const lower = (raw || fallback).toString().toLowerCase();
    return Object.keys(APPROVAL_STATUS_CONFIG).find(k => lower.includes(k)) || fallback;
};

export const getApprovalStatusConfig = (raw, fallback = ApprovalStatus.NONE) =>
    APPROVAL_STATUS_CONFIG[resolveApprovalStatus(raw, fallback)] || APPROVAL_STATUS_CONFIG[fallback];

export const isApprovalPending = (raw) => {
    const status = resolveApprovalStatus(raw);
    return status === ApprovalStatus.PENDING || status === ApprovalStatus.PENDING_APPROVAL;
};

export const resolveDisplayAccountName = (displayAccount, post, accounts) =>
    displayAccount?.name
    || post?.targetAccounts?.[0]?.name
    || accounts?.[0]?.name
    || post?.pageName
    || null;

export const resolveCreatorInfo = (creator, post) => {
    const info = creator || post?.creator || post?.user;
    if (!info) return null;
    const rawName = info.displayName || info.name || info.email || null;
    const name = rawName && !rawName.toLowerCase().includes('unknown') ? rawName : null;
    return { ...info, resolvedName: name };
};

export const buildDisplayPost = (post) => ({
    ...post,
    media: post.media || (post.mediaUrls || []).map(url => ({
        url: typeof url === 'string' ? url : url.url,
        type: typeof url === 'string' && (url.includes('mp4') || url.includes('video')) ? 'video' : 'image',
    })),
    type: post.type || (post.media?.some(m => m.type === 'video' || m.url?.includes('mp4')) ? 'reel' : 'feed'),
});
