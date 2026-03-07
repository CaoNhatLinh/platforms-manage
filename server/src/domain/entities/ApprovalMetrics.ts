type BottleneckType =
  | 'long_pending'
  | 'no_reviewer'
  | 'reviewer_overload'
  | 'deadline_missed'
  | 'revision_loop';

interface ReviewerStats {
  userId: string;
  userName: string;
  userAvatar?: string;
  totalReviewed: number;
  approved: number;
  rejected: number;
  revisionRequested: number;
  avgReviewTimeHours: number;
  avgCommentsPerReview: number;
  lastActiveAt: Date;
}

interface TeamPerformanceSummary {
  period: 'today' | 'week' | 'month';
  startDate: Date;
  endDate: Date;
  totalSubmissions: number;
  totalReviewed: number;
  totalPending: number;
  avgReviewTimeHours: number;
  approvalRate: number;
  rejectionRate: number;
  revisionRate: number;
  reviewerStats: ReviewerStats[];
  topPerformers: ReviewerStats[];
  bottlenecks: BottleneckAlert[];
}

interface BottleneckAlert {
  id: string;
  type: BottleneckType;
  severity: 'warning' | 'critical';
  postId: string;
  postContent?: string;
  creatorId: string;
  creatorName: string;
  reviewerId?: string;
  reviewerName?: string;
  pendingHours: number;
  revisionCount?: number;
  deadline?: Date;
  message: string;
  suggestedAction: string;
  detectedAt: Date;
  resolvedAt?: Date;
}

interface PostApprovalStats {
  postId: string;
  submittedAt: Date;
  reviewedAt?: Date;
  timeToReviewHours?: number;
  revisionCount: number;
  commentCount: number;
  status: string;
  reviewerId?: string;
  reviewerName?: string;
}

interface CreatorStats {
  userId: string;
  userName: string;
  userAvatar?: string;
  totalSubmissions: number;
  approved: number;
  rejected: number;
  revisionRequested: number;
  approvalRate: number;
  avgTimeToApproval: number;
  commonRejectionReasons: Array<{ reason: string; count: number }>;
}

interface ApprovalDashboard {
  overview: {
    pending: number;
    overdueCount: number;
    avgPendingHours: number;
    todaySubmissions: number;
    todayReviewed: number;
  };
  urgentPosts: Array<{
    postId: string;
    content: string;
    creatorName: string;
    pendingHours: number;
    deadline?: Date;
    urgencyLevel: 'warning' | 'critical' | 'overdue';
  }>;
  teamPerformance: TeamPerformanceSummary;
  recentActivity: Array<{
    type: 'submitted' | 'approved' | 'rejected' | 'revision';
    postId: string;
    actorName: string;
    timestamp: Date;
  }>;
  bottleneckAlerts: BottleneckAlert[];
}

type BottleneckMessageGenerator = (alert: Omit<BottleneckAlert, 'message' | 'suggestedAction'>) => { message: string; suggestedAction: string };

const BOTTLENECK_MESSAGES: Record<BottleneckType, (alert: Omit<BottleneckAlert, 'message' | 'suggestedAction'>) => { message: string; suggestedAction: string }> = {
  long_pending: (alert) => ({
    message: `Post pending for ${Math.round(alert.pendingHours)}h without review`,
    suggestedAction: 'Assign a reviewer or escalate to manager',
  }),
  no_reviewer: () => ({
    message: 'No reviewer assigned to this post',
    suggestedAction: 'Assign a reviewer to handle this submission',
  }),
  reviewer_overload: (alert) => ({
    message: `${alert.reviewerName} has too many pending reviews`,
    suggestedAction: 'Redistribute workload or add more reviewers',
  }),
  deadline_missed: (alert) => ({
    message: `Deadline missed by ${Math.round(alert.pendingHours)}h`,
    suggestedAction: 'Immediate action required - review or escalate',
  }),
  revision_loop: (alert) => ({
    message: `${alert.revisionCount} revision cycles - possible communication issue`,
    suggestedAction: 'Schedule a direct conversation to resolve',
  }),
};

const DEFAULT_BOTTLENECK_MESSAGE = { message: 'Attention needed', suggestedAction: 'Review this item' };

const generateBottleneckMessage: BottleneckMessageGenerator = (alert) =>
  (BOTTLENECK_MESSAGES[alert.type]?.(alert)) ?? DEFAULT_BOTTLENECK_MESSAGE;

export {
  ApprovalDashboard,
  BottleneckAlert,
  BottleneckMessageGenerator,
  BottleneckType,
  CreatorStats,
  generateBottleneckMessage,
  PostApprovalStats,
  ReviewerStats,
  TeamPerformanceSummary,
};
