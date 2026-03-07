/**
 * CreateFolderUseCase
 *
 * Use Case for creating media folders
 */

import { MediaFolder } from '../../../domain/entities/MediaFolder';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface CreateFolderRequest {
  userId: string;
  name: string;
  parentId?: string;
  color?: string;
  icon?: string;
}

export interface CreateFolderResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    parentId: string | null;
    color: string | null;
    icon: string | null;
    assetCount: number;
    order: string;
    createdAt: string;
    updatedAt: string;
  };
}

export class CreateFolderUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreateFolderRequest, requestId: string): Promise<CreateFolderResponse> {
    const { userId, name, parentId, color, icon } = request;

    // Validate parent folder exists if provided
    if (parentId) {
      const parentFolder = await this.folderRepo.findById({ value: parentId });
      if (!parentFolder) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Parent folder not found: ${parentId}`,
          context: {
            requestId,
            businessId: userId,
            platform: 'system',
            action: 'create_folder',
            metadata: { parentId },
          },
          isRecoverable: false,
        });
      }
    }

    // Check for duplicate folder name in the same parent
    const existingFolders = await this.folderRepo.findByUserId(userId);
    const duplicate = existingFolders.find(
      (f) => f.name.toLowerCase() === name.toLowerCase() && f.parentId?.value === parentId
    );

    if (duplicate) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'create_folder',
          metadata: { name, parentId, duplicateFolderId: duplicate.id.value },
        },
        `Folder with name '${name}' already exists in this location`
      );
    }

    // Create folder
    const folderId = IdGenerator.generateFolderId();
    const folder = MediaFolder.create({
      id: { value: folderId },
      userId,
      name,
      parentId: parentId ? { value: parentId } : null,
      color: color || null,
      icon: icon || null,
    });

    await this.folderRepo.save(folder);

    this.logger.info('Media folder created', {
      userId,
      metadata: {
        folderId,
        name,
        parentId,
      },
    });

    return {
      success: true,
      data: {
        id: folder.id.value,
        name: folder.name,
        parentId: folder.parentId?.value || null,
        color: folder.color,
        icon: folder.icon,
        assetCount: folder.assetCount,
        order: folder.order,
        createdAt: folder.createdAt.toISOString(),
        updatedAt: folder.updatedAt.toISOString(),
      },
    };
  }
}
