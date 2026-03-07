/**
 * CreateTagUseCase
 *
 * Use Case for creating media tags
 */

import { MediaTag } from '../../../domain/entities/MediaTag';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaTagRepository } from '../../../domain/ports/IMediaTagRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface CreateTagRequest {
  userId: string;
  name: string;
  color?: string;
}

export interface CreateTagResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    color: string | null;
    usageCount: number;
    createdAt: string;
  };
}

export class CreateTagUseCase {
  constructor(
    private readonly tagRepo: IMediaTagRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreateTagRequest, requestId: string): Promise<CreateTagResponse> {
    const { userId, name, color } = request;

    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'create_tag',
          metadata: { name },
        },
        'Tag name is required'
      );
    }

    // Kiểm tra tag đã tồn tại chưa (case-insensitive)
    const existingTag = await this.tagRepo.findByName(userId, trimmedName);
    if (existingTag) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'create_tag',
          metadata: { name: trimmedName, existingTagId: existingTag.id.value },
        },
        `Tag "${trimmedName}" already exists`
      );
    }

    // Tạo tag mới
    const tagId = IdGenerator.generateTagId();
    const tag = MediaTag.create({
      id: { value: tagId },
      userId,
      name: trimmedName,
      color: color || null,
    });

    await this.tagRepo.save(tag);

    this.logger.info('Media tag created', {
      userId,
      metadata: {
        tagId,
        name: trimmedName,
      },
    });

    return {
      success: true,
      data: {
        id: tag.id.value,
        name: tag.name,
        color: tag.color,
        usageCount: tag.usageCount,
        createdAt: tag.createdAt.toISOString(),
      },
    };
  }
}
