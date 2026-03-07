/**
 * HashtagUseCase
 *
 * Application Layer - Use Case for Hashtag Groups management
 *
 * Follows Clean Architecture:
 * Controller → UseCase → Repository
 *
 * Note: Although this is mostly CRUD, having UseCase layer allows:
 * - Consistent architecture
 * - Future business logic extension (e.g., AI hashtag suggestions, analytics)
 * - Logging and caching
 * - Cross-cutting concerns
 */

import { ValidationError } from '../../../domain/errors/DomainError';
import { ILogger } from '../../../domain/ports/ILogger';
import { IHashtagRepository, HashtagGroup } from '../../../domain/ports/IHashtagRepository';

export interface CreateHashtagGroupDTO {
  name: string;
  tags: string[];
  platform?: string | null;
}

export interface UpdateHashtagGroupDTO {
  name?: string;
  tags?: string[];
  platform?: string | null;
}

export interface GetHashtagGroupsRequest {
  userId: string;
  platform?: string;
  page?: number;
  pageSize?: number;
}

export interface GetHashtagGroupsResponse {
  success: boolean;
  data: HashtagGroup[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IHashtagUseCase {
  getGroups(request: GetHashtagGroupsRequest): Promise<GetHashtagGroupsResponse>;
  getGroupById(userId: string, id: string): Promise<HashtagGroup | null>;
  createGroup(userId: string, data: CreateHashtagGroupDTO): Promise<HashtagGroup>;
  updateGroup(userId: string, id: string, data: UpdateHashtagGroupDTO): Promise<void>;
  deleteGroup(userId: string, id: string): Promise<void>;
}

export class HashtagUseCase implements IHashtagUseCase {
  constructor(
    private readonly repository: IHashtagRepository,
    private readonly logger: ILogger
  ) {}

  /**
   * Get all hashtag groups for a user
   * Optionally filter by platform (includes general groups)
   */
  public async getGroups(request: GetHashtagGroupsRequest): Promise<GetHashtagGroupsResponse> {
    const { userId, platform, page = 1, pageSize = 50 } = request;

    this.logger.info('Getting hashtag groups', {
      userId,
      action: 'get_hashtag_groups',
      metadata: { platform, page, pageSize },
    });

    const groups = await this.repository.getByUser(userId, platform);

    // Apply pagination client-side for now (can be moved to repository later)
    const total = groups.length;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedGroups = groups.slice(startIndex, endIndex);

    const response: GetHashtagGroupsResponse = {
      success: true,
      data: paginatedGroups,
    };

    // Add pagination info if pagination is requested
    if (request.pageSize) {
      response.pagination = {
        page,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      };
    }

    return response;
  }

  /**
   * Get a specific hashtag group by ID
   */
  public async getGroupById(userId: string, id: string): Promise<HashtagGroup | null> {
    this.logger.info('Getting hashtag group by ID', {
      userId,
      action: 'get_hashtag_group',
      metadata: { groupId: id },
    });

    return this.repository.getById(userId, id);
  }

  /**
   * Create a new hashtag group
   */
  public async createGroup(userId: string, data: CreateHashtagGroupDTO): Promise<HashtagGroup> {
    // Validate input
    if (!data.name || data.name.trim().length === 0) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'create_group' },
        'Group name is required'
      );
    }

    if (!data.tags || !Array.isArray(data.tags) || data.tags.length === 0) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'create_group' },
        'At least one tag is required'
      );
    }

    // Clean tags - remove empty strings, trim whitespace, ensure # prefix
    const cleanedTags = data.tags
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0)
      .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`));

    if (cleanedTags.length === 0) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'create_group' },
        'At least one valid tag is required'
      );
    }

    // Limit tags count
    if (cleanedTags.length > 50) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'create_group' },
        'Maximum 50 tags per group'
      );
    }

    this.logger.info('Creating hashtag group', {
      userId,
      action: 'create_hashtag_group',
      metadata: { name: data.name, tagsCount: cleanedTags.length },
    });

    return this.repository.create(userId, {
      name: data.name.trim(),
      tags: cleanedTags,
      platform: data.platform || null,
    });
  }

  /**
   * Update an existing hashtag group
   */
  public async updateGroup(userId: string, id: string, data: UpdateHashtagGroupDTO): Promise<void> {
    // Check if group exists and belongs to user
    const existing = await this.repository.getById(userId, id);
    if (!existing) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'update_group' },
        'Hashtag group not found or access denied'
      );
    }

    const updateData: Partial<Pick<HashtagGroup, 'name' | 'tags' | 'platform'>> = {};

    if (data.name !== undefined) {
      if (data.name.trim().length === 0) {
        throw new ValidationError(
          { requestId: '', businessId: userId, platform: 'hashtags', action: 'update_group' },
          'Group name cannot be empty'
        );
      }
      updateData.name = data.name.trim();
    }

    if (data.tags !== undefined) {
      const cleanedTags = data.tags
        .map((tag: string) => tag.trim())
        .filter((tag: string) => tag.length > 0)
        .map((tag: string) => (tag.startsWith('#') ? tag : `#${tag}`));

      if (cleanedTags.length === 0) {
        throw new ValidationError(
          { requestId: '', businessId: userId, platform: 'hashtags', action: 'update_group' },
          'At least one valid tag is required'
        );
      }

      if (cleanedTags.length > 50) {
        throw new ValidationError(
          { requestId: '', businessId: userId, platform: 'hashtags', action: 'update_group' },
          'Maximum 50 tags per group'
        );
      }

      updateData.tags = cleanedTags;
    }

    if (data.platform !== undefined) {
      updateData.platform = data.platform || null;
    }

    this.logger.info('Updating hashtag group', {
      userId,
      action: 'update_hashtag_group',
      metadata: { groupId: id, fields: Object.keys(updateData) },
    });

    await this.repository.update(userId, id, updateData);
  }

  /**
   * Delete a hashtag group
   */
  public async deleteGroup(userId: string, id: string): Promise<void> {
    // Check if group exists and belongs to user
    const existing = await this.repository.getById(userId, id);
    if (!existing) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'hashtags', action: 'delete_group' },
        'Hashtag group not found or access denied'
      );
    }

    this.logger.info('Deleting hashtag group', {
      userId,
      action: 'delete_hashtag_group',
      metadata: { groupId: id, name: existing.name },
    });

    await this.repository.delete(userId, id);
  }
}
