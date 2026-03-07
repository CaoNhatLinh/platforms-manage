/**
 * MoveFolderUseCase
 *
 * Use Case for moving media folders within the folder hierarchy
 * Supports fractional indexing for flexible ordering
 */

import { ROOT_FOLDER_ID } from '../../../constants/media.constants';
import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';
import { generateKeyAfter, generateKeyBefore, generateKeyBetween } from '../../../shared/utils/fractionalIndexing';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors/DomainError';

export interface MoveFolderRequest {
  folderId: string;
  userId: string;
  targetParentId?: string; // Null to move to root
  newOrder?: string; // Deprecated: use referenceId + position instead
  referenceId?: string; // Folder to insert before/after
  position?: 'before' | 'after'; // Position relative to referenceId
}

export interface MoveFolderResponse {
  success: boolean;
  data: {
    folderId: string;
    oldParentId: string | null;
    newParentId: string | null;
    newOrder?: string;
    movedAt: string;
  };
}

export class MoveFolderUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: MoveFolderRequest): Promise<MoveFolderResponse> {
    const { folderId, userId, targetParentId, newOrder, referenceId, position } = request;

    const folder = await this.folderRepo.findById({ value: folderId });
    if (!folder) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Folder not found: ${folderId}`,
        context: { requestId: '', businessId: folderId, platform: 'media', action: 'move_folder' },
        isRecoverable: false
      });
    }

    if (folder.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Unauthorized to move this folder',
        context: { requestId: '', businessId: folderId, platform: 'media', action: 'move_folder' },
        isRecoverable: false
      });
    }

    // Prevent moving folder into itself or its subfolders
    // Only validate target if it's NOT the ROOT folder
    if (targetParentId && targetParentId !== ROOT_FOLDER_ID) {
      if (targetParentId === folderId) {
        throw new ValidationError(
          { requestId: '', businessId: folderId, platform: 'media', action: 'move_folder' },
          'Cannot move folder into itself'
        );
      }

      // Check if target is a subfolder of the folder being moved
      const isSubfolder = await this.isSubfolder(folderId, targetParentId);
      if (isSubfolder) {
        throw new ValidationError(
          { requestId: '', businessId: folderId, platform: 'media', action: 'move_folder' },
          'Cannot move folder into its own subfolder'
        );
      }

      // Verify target parent exists and belongs to user
      const targetParent = await this.folderRepo.findById({ value: targetParentId });
      if (!targetParent) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Target parent folder not found: ${targetParentId}`,
          context: { requestId: '', businessId: targetParentId, platform: 'media', action: 'move_folder' },
          isRecoverable: false
        });
      }

      if (targetParent.userId !== userId) {
        throw new DomainError({
          code: ErrorCode.UNAUTHORIZED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: 'Unauthorized to move folder to this location',
          context: { requestId: '', businessId: targetParentId, platform: 'media', action: 'move_folder' },
          isRecoverable: false
        });
      }
    }

    const oldParentId = folder.parentId;

    // Move the folder and update order if provided
    // If target is ROOT_FOLDER_ID, treat as null (root)
    const finalTargetId =
      targetParentId === ROOT_FOLDER_ID ? null : targetParentId ? { value: targetParentId } : null;

    let movedFolder = folder.moveToParent(finalTargetId);

    // Handle order assignment
    let finalOrder = newOrder;
    
    // Priority: referenceId + position > newOrder > auto-append
    if (referenceId && position) {
      // Position-based ordering relative to reference folder
      const referenceFolder = await this.folderRepo.findById({ value: referenceId });
      if (!referenceFolder) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Reference folder not found: ${referenceId}`,
          context: { requestId: '', businessId: referenceId, platform: 'media', action: 'move_folder' },
          isRecoverable: false
        });
      }

      // Get siblings to find adjacent folders
      let siblings = finalTargetId
        ? await this.folderRepo.findChildren(finalTargetId)
        : await this.folderRepo.findRootFolders(userId);
      
      // Filter out the folder being moved
      siblings = siblings.filter((f) => f.id.value !== folderId);
      
      // Sort siblings by order
      siblings.sort((a, b) => (a.order || '').localeCompare(b.order || ''));
      
      const refIndex = siblings.findIndex(f => f.id.value === referenceId);
      
      if (refIndex === -1) {
        // Reference not found in siblings, fallback to append
        if (siblings.length === 0) {
          finalOrder = 'a0';
        } else {
          finalOrder = generateKeyAfter(siblings[siblings.length - 1].order || 'a0');
        }
      } else {
        if (position === 'before') {
          // Insert before reference
          const prevFolder = refIndex > 0 ? siblings[refIndex - 1] : null;
          const refOrder = referenceFolder.order || 'a0';
          const prevOrder = prevFolder?.order || null;
          
          if (!prevOrder) {
            // Insert at start
            finalOrder = generateKeyBefore(refOrder);
          } else {
            // Insert between prev and reference
            finalOrder = generateKeyBetween(prevOrder, refOrder);
          }
        } else {
          // Insert after reference
          const nextFolder = refIndex < siblings.length - 1 ? siblings[refIndex + 1] : null;
          const refOrder = referenceFolder.order || 'a0';
          const nextOrder = nextFolder?.order || null;
          
          if (!nextOrder) {
            // Insert at end
            finalOrder = generateKeyAfter(refOrder);
          } else {
            // Insert between reference and next
            finalOrder = generateKeyBetween(refOrder, nextOrder);
          }
        }
      }
    } else if (finalOrder === null || finalOrder === undefined) {
      // Auto-generate order: append to end of target parent's children
      let siblings = finalTargetId
        ? await this.folderRepo.findChildren(finalTargetId)
        : await this.folderRepo.findRootFolders(userId);

      // Filter out the folder being moved (to avoid including itself)
      siblings = siblings.filter((f) => f.id.value !== folderId);

      if (siblings.length === 0) {
        // First child, use default
        finalOrder = 'a0';
      } else {
        // Append after last sibling
        const lastFolder = siblings[siblings.length - 1];
        const lastOrder = lastFolder.order;

        // Validate lastOrder is a valid string
        if (typeof lastOrder === 'string' && lastOrder.length > 0) {
          finalOrder = generateKeyAfter(lastOrder);
        } else {
          // Fallback if lastOrder is invalid (e.g., old numeric value)
          finalOrder = 'z0'; // Put at end
        }
      }
    }

    if (finalOrder) {
      movedFolder = movedFolder.update({ order: finalOrder });
    }

    await this.folderRepo.save(movedFolder);

    this.logger.info('Media folder moved', {
      userId,
      metadata: {
        folderId,
        oldParentId,
        newParentId: targetParentId || null,
        newOrder,
      },
    });

    return {
      success: true,
      data: {
        folderId,
        oldParentId: oldParentId?.value || null,
        newParentId: targetParentId || null,
        newOrder: movedFolder.order,
        movedAt: new Date().toISOString(),
      },
    };
  }

  private async isSubfolder(parentId: string, potentialChildId: string): Promise<boolean> {
    const subfolders = await this.folderRepo.findByParentId(parentId);
    for (const subfolder of subfolders) {
      if (subfolder.id.value === potentialChildId) {
        return true;
      }
      // Recursively check deeper levels
      if (await this.isSubfolder(subfolder.id.value, potentialChildId)) {
        return true;
      }
    }
    return false;
  }
}
