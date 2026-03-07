/**
 * UpdateTagUseCase
 *
 * Use Case for updating media tags
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface UpdateTagRequest {
  userId: string;
  tagId: string;
  name?: string;
  color?: string;
}

export interface UpdateTagResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    color: string | null;
    usageCount: number;
    createdAt: string;
    updatedAt: string;
  };
}

export class UpdateTagUseCase {
  constructor(
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger
  ) {
    // Debug: Verify repository is properly injected
    if (!this.tagRepo) {
      throw new Error('[UpdateTagUseCase] Repository not injected - tagRepo is undefined');
    }
  }

  async execute(request: UpdateTagRequest, requestId: string): Promise<UpdateTagResponse> {
    const { userId, tagId, name, color } = request;

    // Debug: Verify repository methods exist
    if (!this.tagRepo || typeof this.tagRepo.findById !== 'function') {
      throw new Error(
        `[UpdateTagUseCase.execute] Invalid repository state - tagRepo: ${typeof this.tagRepo}, findById: ${
          this.tagRepo ? typeof this.tagRepo.findById : 'undefined'
        }`
      );
    }

    let tag = await this.tagRepo.findById({ value: tagId });
    if (!tag) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Tag not found',
        context: {
          requestId,
          businessId: tagId,
          platform: 'system',
          action: 'update_tag',
          metadata: { tagId },
        },
        isRecoverable: false,
      });
    }

    if (tag.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to update this tag',
        context: {
          requestId,
          businessId: tagId,
          platform: 'system',
          action: 'update_tag',
          metadata: { tagId, userId, tagOwnerId: tag.userId },
        },
        isRecoverable: false,
      });
    }

    let isUpdated = false;
    const updateParams: { name?: string; color?: string | null } = {};

    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        throw new ValidationError(
          {
            requestId,
            businessId: tagId,
            platform: 'system',
            action: 'update_tag',
            metadata: { tagId, providedName: name },
          },
          'Tag name cannot be empty'
        );
      }
      if (trimmedName !== tag.name) {
        // Check duplicate check if name changed
        const existing = await this.tagRepo.findByName(userId, trimmedName);
        if (existing && existing.id.value !== tagId) {
          throw new ValidationError(
            {
              requestId,
              businessId: tagId,
              platform: 'system',
              action: 'update_tag',
              metadata: { tagId, newName: trimmedName, existingTagId: existing.id.value },
            },
            `Tag "${trimmedName}" already exists`
          );
        }
        updateParams.name = trimmedName;
        isUpdated = true;
      }
    }

    if (color !== undefined) {
      // Allow null/empty to clear color
      const newColor = color ? color.trim() : null;
      if (newColor !== tag.color) {
        updateParams.color = newColor;
        isUpdated = true;
      }
    }

    if (isUpdated) {
      tag = tag.update(updateParams);
      await this.tagRepo.save(tag);
      this.logger.info('Media tag updated', {
        userId,
        metadata: {
          tagId,
          name: tag.name,
        },
      });
    }

    return {
      success: true,
      data: {
        id: tag.id.value,
        name: tag.name,
        color: tag.color,
        usageCount: tag.usageCount,
        createdAt: tag.createdAt.toISOString(),
        updatedAt: tag.updatedAt.toISOString(),
      },
    };
  }
}
