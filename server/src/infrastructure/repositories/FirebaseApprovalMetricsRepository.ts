
import admin from 'firebase-admin';
import {
  IApprovalMetricsRepository,
} from '../../domain/ports/IApprovalEnhancedRepository';
import {
  ReviewerStats,
  TeamPerformanceSummary,
  BottleneckAlert,
  PostApprovalStats,
  CreatorStats,
  ApprovalDashboard,
  generateBottleneckMessage,
  BottleneckType,
} from '../../domain/entities/ApprovalMetrics';
import { ApprovalStatus } from '../../domain/entities/Post';

export class FirebaseApprovalMetricsRepository implements IApprovalMetricsRepository {
  constructor(private readonly firestore: admin.firestore.Firestore) {}

  async getTeamPerformance(
    businessId: string,
    period: 'today' | 'week' | 'month'
  ): Promise<TeamPerformanceSummary> {
    const { startDate, endDate } = this.getPeriodDates(period);
    const postsSnapshot = await this.firestore
      .collection('posts')
      .where('userId.value', '==', businessId)
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .where('createdAt', '<=', admin.firestore.Timestamp.fromDate(endDate))
      .get();
    const reviewActions: Array<{
      postId: string;
      reviewerId: string;
      reviewerName: string;
      action: string;
      timestamp: Date;
    }> = [];
    const commentsSnapshot = await this.firestore
      .collection('approval_comments')
      .where('type', '==', 'action')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .get();

    commentsSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.action && ['approved', 'rejected', 'revision_requested'].includes(data.action)) {
        reviewActions.push({
          postId: data.postId,
          reviewerId: data.userId,
          reviewerName: data.userName,
          action: data.action,
          timestamp: data.createdAt.toDate(),
        });
      }
    });
    const reviewerMap = new Map<string, ReviewerStats>();
    for (const action of reviewActions) {
      const existing = reviewerMap.get(action.reviewerId) || {
        userId: action.reviewerId,
        userName: action.reviewerName,
        totalReviewed: 0,
        approved: 0,
        rejected: 0,
        revisionRequested: 0,
        avgReviewTimeHours: 0,
        avgCommentsPerReview: 0,
        lastActiveAt: new Date(0),
      };

      existing.totalReviewed++;
      if (action.action === 'approved') existing.approved++;
      if (action.action === 'rejected') existing.rejected++;
      if (action.action === 'revision_requested') existing.revisionRequested++;
      if (action.timestamp > existing.lastActiveAt) existing.lastActiveAt = action.timestamp;

      reviewerMap.set(action.reviewerId, existing);
    }

    const reviewerStats = Array.from(reviewerMap.values());
    const topPerformers = [...reviewerStats]
      .sort((a, b) => b.totalReviewed - a.totalReviewed)
      .slice(0, 5);
    const totalSubmissions = postsSnapshot.docs.filter(
      (doc) => doc.data().approvalStatus !== 'none'
    ).length;
    const totalReviewed = reviewActions.length;
    const totalPending = postsSnapshot.docs.filter(
      (doc) => doc.data().approvalStatus === 'pending_approval'
    ).length;

    const approved = reviewActions.filter((a) => a.action === 'approved').length;
    const rejected = reviewActions.filter((a) => a.action === 'rejected').length;
    const revisions = reviewActions.filter((a) => a.action === 'revision_requested').length;
    const bottlenecks = await this.detectBottlenecks(postsSnapshot.docs);

    return {
      period,
      startDate,
      endDate,
      totalSubmissions,
      totalReviewed,
      totalPending,
      avgReviewTimeHours: 0, // Would need submission timestamps
      approvalRate: totalReviewed > 0 ? (approved / totalReviewed) * 100 : 0,
      rejectionRate: totalReviewed > 0 ? (rejected / totalReviewed) * 100 : 0,
      revisionRate: totalReviewed > 0 ? (revisions / totalReviewed) * 100 : 0,
      reviewerStats,
      topPerformers,
      bottlenecks,
    };
  }

  async getReviewerStats(
    reviewerId: string,
    period: 'today' | 'week' | 'month'
  ): Promise<ReviewerStats> {
    const { startDate, endDate } = this.getPeriodDates(period);

    const snapshot = await this.firestore
      .collection('approval_comments')
      .where('userId', '==', reviewerId)
      .where('type', '==', 'action')
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .get();

    let approved = 0;
    let rejected = 0;
    let revisionRequested = 0;
    let lastActiveAt = new Date(0);
    let userName = '';
    let userAvatar: string | undefined;

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      userName = data.userName;
      userAvatar = data.userAvatar;
      if (data.action === 'approved') approved++;
      if (data.action === 'rejected') rejected++;
      if (data.action === 'revision_requested') revisionRequested++;
      const ts = data.createdAt.toDate();
      if (ts > lastActiveAt) lastActiveAt = ts;
    });

    return {
      userId: reviewerId,
      userName,
      userAvatar,
      totalReviewed: approved + rejected + revisionRequested,
      approved,
      rejected,
      revisionRequested,
      avgReviewTimeHours: 0,
      avgCommentsPerReview: 0,
      lastActiveAt,
    };
  }

  async getCreatorStats(
    creatorId: string,
    period: 'today' | 'week' | 'month'
  ): Promise<CreatorStats> {
    const { startDate, endDate } = this.getPeriodDates(period);

    const postsSnapshot = await this.firestore
      .collection('posts')
      .where('userId.value', '==', creatorId)
      .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(startDate))
      .get();

    let approved = 0;
    let rejected = 0;
    let revisionRequested = 0;
    let totalSubmissions = 0;

    postsSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.approvalStatus && data.approvalStatus !== 'none') {
        totalSubmissions++;
        if (data.approvalStatus === 'approved') approved++;
        if (data.approvalStatus === 'rejected') rejected++;
        if (data.approvalStatus === 'revision_requested') revisionRequested++;
      }
    });

    return {
      userId: creatorId,
      userName: '',
      totalSubmissions,
      approved,
      rejected,
      revisionRequested,
      approvalRate: totalSubmissions > 0 ? (approved / totalSubmissions) * 100 : 0,
      avgTimeToApproval: 0,
      commonRejectionReasons: [],
    };
  }

  async getBottleneckAlerts(businessId: string): Promise<BottleneckAlert[]> {
    const postsSnapshot = await this.firestore
      .collection('posts')
      .where('approvalStatus', '==', 'pending_approval')
      .where('userId.value', '==', businessId)
      .limit(100)
      .get();

    return this.detectBottlenecks(postsSnapshot.docs);
  }

  async getDashboard(businessId: string): Promise<ApprovalDashboard> {
    const teamPerformance = await this.getTeamPerformance(businessId, 'week');
    const bottleneckAlerts = await this.getBottleneckAlerts(businessId);
    const pendingSnapshot = await this.firestore
      .collection('posts')
      .where('approvalStatus', '==', 'pending_approval')
      .where('userId.value', '==', businessId)
      .limit(50)
      .get();

    const urgentPosts = pendingSnapshot.docs
      .map((doc) => {
        const data = doc.data();
        const createdAt = data.createdAt?.toDate() || new Date();
        const pendingHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
        return {
          postId: doc.id,
          content: (data.content?.text || '').substring(0, 100),
          creatorName: data.userId?.value || 'Unknown',
          pendingHours,
          urgencyLevel: pendingHours > 24 ? 'overdue' : pendingHours > 12 ? 'critical' : 'warning',
        };
      })
      .filter((p) => p.pendingHours > 8)
      .sort((a, b) => b.pendingHours - a.pendingHours)
      .slice(0, 10) as ApprovalDashboard['urgentPosts'];
    const recentSnapshot = await this.firestore
      .collection('approval_comments')
      .where('type', '==', 'action')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();

    const recentActivity = recentSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        type: this.mapActionToActivityType(data.action),
        postId: data.postId,
        actorName: data.userName,
        timestamp: data.createdAt.toDate(),
      };
    }) as ApprovalDashboard['recentActivity'];

    return {
      overview: {
        pending: pendingSnapshot.size,
        overdueCount: urgentPosts.filter((p) => p.urgencyLevel === 'overdue').length,
        avgPendingHours: 0,
        todaySubmissions: teamPerformance.totalSubmissions,
        todayReviewed: teamPerformance.totalReviewed,
      },
      urgentPosts,
      teamPerformance,
      recentActivity,
      bottleneckAlerts,
    };
  }

  async getPostStats(postId: string): Promise<PostApprovalStats | null> {
    const postDoc = await this.firestore.collection('posts').doc(postId).get();
    if (!postDoc.exists) return null;

    const data = postDoc.data()!;
    const commentsSnapshot = await this.firestore
      .collection('approval_comments')
      .where('postId', '==', postId)
      .get();

    return {
      postId,
      submittedAt: data.createdAt?.toDate() || new Date(),
      commentCount: commentsSnapshot.size,
      revisionCount: commentsSnapshot.docs.filter(
        (d) => d.data().action === 'revision_requested'
      ).length,
      status: data.approvalStatus || 'none',
    };
  }

  async recordReviewAction(params: {
    postId: string;
    reviewerId: string;
    action: 'approved' | 'rejected' | 'revision_requested';
    timeToReviewMs: number;
  }): Promise<void> {
  }

  private async detectBottlenecks(
    postDocs: admin.firestore.QueryDocumentSnapshot[]
  ): Promise<BottleneckAlert[]> {
    const alerts: BottleneckAlert[] = [];
    const now = Date.now();

    for (const doc of postDocs) {
      const data = doc.data();
      if (data.approvalStatus !== 'pending_approval') continue;

      const createdAt = data.createdAt?.toDate() || new Date();
      const pendingHours = (now - createdAt.getTime()) / (1000 * 60 * 60);
      if (pendingHours > 24) {
        const alertBase = {
          id: `bottleneck_${doc.id}`,
          type: 'long_pending' as BottleneckType,
          severity: (pendingHours > 48 ? 'critical' : 'warning') as 'critical' | 'warning',
          postId: doc.id,
          postContent: (data.content?.text || '').substring(0, 100),
          creatorId: data.userId?.value || '',
          creatorName: data.userId?.value || 'Unknown',
          pendingHours,
          detectedAt: new Date(),
        };
        const { message, suggestedAction } = generateBottleneckMessage(alertBase);
        alerts.push({ ...alertBase, message, suggestedAction } as BottleneckAlert);
      }
    }

    return alerts;
  }

  private getPeriodDates(period: 'today' | 'week' | 'month'): { startDate: Date; endDate: Date } {
    const endDate = new Date();
    const startDate = new Date();

    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    return { startDate, endDate };
  }

  private mapActionToActivityType(
    action: string
  ): 'submitted' | 'approved' | 'rejected' | 'revision' {
    switch (action) {
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      case 'revision_requested':
        return 'revision';
      default:
        return 'submitted';
    }
  }
}
