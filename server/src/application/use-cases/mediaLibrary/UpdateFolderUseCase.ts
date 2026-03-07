/**
 * UpdateFolderUseCase
 *
 * Use Case for updating media folders
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';

export interface UpdateFolderRequest {
  folderId: string;
  userId: string;
  name?: string;
  color?: string;
  icon?: string;
}

export interface UpdateFolderResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    parentId: string | null;
    color: string | null;
    icon: string | null;
    assetCount: number;
    createdAt: string;
    updatedAt: string;
  };
}

export class UpdateFolderUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: UpdateFolderRequest): Promise<UpdateFolderResponse> {
    const { folderId, userId, name, color, icon } = request;

    const folder = await this.folderRepo.findById({ value: folderId });
    if (!folder) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Folder not found: ${folderId}`,
        context: { requestId: '', businessId: folderId, platform: 'media', action: 'update_folder' },
        isRecoverable: false
      });
    }

    if (folder.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to update this folder',
        context: { requestId: '', businessId: folderId, platform: 'media', action: 'update_folder' },
        isRecoverable: false
      });
    }

    // Check for duplicate name if name is being changed
    if (name !== undefined && name !== folder.name) {
      const existingFolders = await this.folderRepo.findByUserId(userId);
      const duplicate = existingFolders.find(
        (f) =>
          f.name.toLowerCase() === name.toLowerCase() &&
          f.parentId === folder.parentId &&
          f.id.value !== folderId
      );

      if (duplicate) {
        throw new ValidationError(
          { requestId: '', businessId: folderId, platform: 'media', action: 'update_folder' },
          `Folder with name '${name}' already exists in this location`
        );
      }
    }

    const updated = folder.update({
      name: name ?? folder.name,
      color: color ?? folder.color,
      icon: icon ?? folder.icon,
    });

    await this.folderRepo.save(updated);

    this.logger.info('Media folder updated', {
      userId,
      metadata: { folderId },
    });

    return {
      success: true,
      data: {
        id: updated.id.value,
        name: updated.name,
        parentId: updated.parentId?.value || null,
        color: updated.color,
        icon: updated.icon,
        assetCount: updated.assetCount,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  }
}
