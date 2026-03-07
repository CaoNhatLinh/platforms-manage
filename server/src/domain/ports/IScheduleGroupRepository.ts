import { ScheduleGroup, ScheduleGroupId, GroupStatus } from '../entities/ScheduleGroup';

interface ScheduleGroupFilter {
  userId?: string;
  platform?: string;
  status?: GroupStatus | GroupStatus[];
  includeDeleted?: boolean;
  accountId?: string;
}

interface ScheduleGroupQueryOptions {
  limit?: number;
  cursor?: string;
  sortBy?: 'createdAt' | 'updatedAt' | 'scheduleTimes';
  sortOrder?: 'asc' | 'desc';
}

interface PaginatedScheduleGroups {
  groups: ScheduleGroup[];
  nextCursor?: string;
  hasMore: boolean;
  total?: number;
}

class VersionConflictError extends Error {
  constructor(
    public readonly groupId: string,
    public readonly expectedVersion: number,
    public readonly actualVersion: number
  ) {
    super(`Version conflict for group ${groupId}: expected ${expectedVersion}, got ${actualVersion}`);
    this.name = 'VersionConflictError';
  }
}

interface IScheduleGroupRepository {
  create(group: ScheduleGroup): Promise<void>;
  update(group: ScheduleGroup): Promise<void>;
  findById(groupId: ScheduleGroupId, includeDeleted?: boolean): Promise<ScheduleGroup | null>;
  findByFilter(
    filter: ScheduleGroupFilter,
    options?: ScheduleGroupQueryOptions
  ): Promise<PaginatedScheduleGroups>;
  findByUserId(userId: string, includeDeleted?: boolean): Promise<ScheduleGroup[]>;
  findByUserAndPlatform(
    userId: string,
    platform: string,
    includeDeleted?: boolean
  ): Promise<ScheduleGroup[]>;
  softDelete(groupId: ScheduleGroupId, deletedBy: string): Promise<void>;
  restore(groupId: ScheduleGroupId): Promise<void>;
  hardDelete(groupId: ScheduleGroupId): Promise<void>;
  cleanupExpiredGroups(retentionDays: number): Promise<number>;
  findExpiredSoftDeleted(retentionDays: number): Promise<ScheduleGroup[]>;
  updateStatus(groupId: ScheduleGroupId, status: GroupStatus): Promise<void>;
  findGroupsNeedingStatusUpdate(userId?: string): Promise<ScheduleGroup[]>;
  getCurrentVersion(groupId: ScheduleGroupId): Promise<number | null>;
  count(filter: ScheduleGroupFilter): Promise<number>;
  hasPublishingPosts(groupId: ScheduleGroupId): Promise<boolean>;
}

export {
  IScheduleGroupRepository,
  PaginatedScheduleGroups,
  ScheduleGroupFilter,
  ScheduleGroupQueryOptions,
  VersionConflictError
};
