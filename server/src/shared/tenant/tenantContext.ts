
import { Request, Response, NextFunction } from 'express';
export interface TenantContext {
  tenantId: string;
  userId: string;
  plan?: TenantPlan;
}
export enum TenantPlan {
  FREE = 'free',
  STARTER = 'starter',
  PROFESSIONAL = 'professional',
  BUSINESS = 'business',
  ENTERPRISE = 'enterprise',
}
export const PLAN_LIMITS: Record<TenantPlan, PlanLimits> = {
  [TenantPlan.FREE]: {
    maxAccounts: 3,
    maxPostsPerMonth: 50,
    maxScheduleGroups: 1,
    maxBulkPostsPerBatch: 10,
    aiRequestsPerDay: 10,
    mediaStorageMB: 500,
    hasApprovalWorkflow: false,
    hasAdvancedInsights: false,
    hasCustomBranding: false,
  },
  [TenantPlan.STARTER]: {
    maxAccounts: 10,
    maxPostsPerMonth: 200,
    maxScheduleGroups: 5,
    maxBulkPostsPerBatch: 50,
    aiRequestsPerDay: 50,
    mediaStorageMB: 2000,
    hasApprovalWorkflow: false,
    hasAdvancedInsights: true,
    hasCustomBranding: false,
  },
  [TenantPlan.PROFESSIONAL]: {
    maxAccounts: 25,
    maxPostsPerMonth: 1000,
    maxScheduleGroups: 20,
    maxBulkPostsPerBatch: 200,
    aiRequestsPerDay: 200,
    mediaStorageMB: 10000,
    hasApprovalWorkflow: true,
    hasAdvancedInsights: true,
    hasCustomBranding: true,
  },
  [TenantPlan.BUSINESS]: {
    maxAccounts: 50,
    maxPostsPerMonth: 5000,
    maxScheduleGroups: 50,
    maxBulkPostsPerBatch: 500,
    aiRequestsPerDay: 1000,
    mediaStorageMB: 50000,
    hasApprovalWorkflow: true,
    hasAdvancedInsights: true,
    hasCustomBranding: true,
  },
  [TenantPlan.ENTERPRISE]: {
    maxAccounts: Infinity,
    maxPostsPerMonth: Infinity,
    maxScheduleGroups: Infinity,
    maxBulkPostsPerBatch: 1000,
    aiRequestsPerDay: Infinity,
    mediaStorageMB: Infinity,
    hasApprovalWorkflow: true,
    hasAdvancedInsights: true,
    hasCustomBranding: true,
  },
};

export interface PlanLimits {
  maxAccounts: number;
  maxPostsPerMonth: number;
  maxScheduleGroups: number;
  maxBulkPostsPerBatch: number;
  aiRequestsPerDay: number;
  mediaStorageMB: number;
  hasApprovalWorkflow: boolean;
  hasAdvancedInsights: boolean;
  hasCustomBranding: boolean;
}
export function getTenantId(req: Request): string | null {
  const user = (req as any).user;
  return user?.uid ?? null;
}
export function getTenantPlanLimits(tenantId: string): PlanLimits {
  return PLAN_LIMITS[TenantPlan.PROFESSIONAL];
}
export function tenantMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const tenantId = getTenantId(req);
  if (tenantId) {
    (req as any).tenantId = tenantId;
    (req as any).tenantPlan = TenantPlan.PROFESSIONAL; // Default until billing is connected
  }
  next();
}
