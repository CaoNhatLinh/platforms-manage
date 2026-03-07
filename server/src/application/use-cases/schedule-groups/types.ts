/**
 * Schedule Group Use Case Types
 *
 * Type definitions and interfaces for Schedule Group use cases
 */

export interface CreateScheduleGroupRequest {
  userId: string;
  platform: string;
  content: string;
  title?: string;
  mediaUrls?: string[];
  scheduleTimes: Date[];
  timezone: string;
  accountIds: string[];
  firstComment?: string;
  platformOptions?: Record<string, unknown>;
}

export interface UpdateScheduleGroupRequest {
  groupId: string;
  expectedVersion: number;
  content?: string;
  title?: string;
  mediaUrls?: string[];
  scheduleTimes?: Date[];
  firstComment?: string;
  platformOptions?: Record<string, unknown>;
  updateAllPosts?: boolean; // Override customized posts
  updateDetachedSchedules?: boolean; // Update manually rescheduled posts
}

export interface AddAccountRequest {
  groupId: string;
  accountId: string;
  userId: string;
}

export interface RemoveAccountRequest {
  groupId: string;
  accountId: string;
  userId: string;
}

import { ScheduleGroup } from '../../../domain/entities/ScheduleGroup';

export interface ScheduleGroupResponse {
  group: ScheduleGroup;
  postsCreated?: number;
  postsUpdated?: number;
}

export interface ConflictResponse {
  isConflict: true;
  currentVersion: number;
  currentGroup: ScheduleGroup;
  message: string;
}

export interface ShiftScheduleRequest {
  groupId: string;
  offsetMinutes: number; // Can be positive (delay) or negative (advance)
}

export interface UpdateTimezoneRequest {
  groupId: string;
  timezone: string;
}
