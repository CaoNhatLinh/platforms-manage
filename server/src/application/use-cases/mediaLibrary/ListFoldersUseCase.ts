/**
 * ListFoldersUseCase
 *
 * Use Case for listing media folders
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';

export interface ListFoldersRequest {
  userId: string;
  parentId?: string; // If provided, list subfolders of this parent
  includeAssetCount?: boolean;
}

export interface FolderDTO {
  id: string;
  name: string;
  parentId: string | null;
  color: string | null;
  icon: string | null;
  assetCount: number;
  subfolderCount: number;
  order: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListFoldersResponse {
  success: boolean;
  data: FolderDTO[];
}

export class ListFoldersUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: ListFoldersRequest): Promise<ListFoldersResponse> {
    const { userId, parentId, includeAssetCount = true } = request;

    let folders;
    if (parentId) {
      folders = await this.folderRepo.findByParentId(parentId);
    } else {
      folders = await this.folderRepo.findByUserId(userId);
    }

    // Filter by userId if listing all folders
    if (!parentId) {
      folders = folders.filter((f) => f.userId === userId);
    }

    // Sort folders by order (lexicographic) then by name
    folders.sort((a, b) => {
      if (a.order !== b.order) {
        return a.order < b.order ? -1 : 1; // Lexicographic comparison
      }
      return a.name.localeCompare(b.name);
    });

    const folderDTOs: FolderDTO[] = [];

    for (const folder of folders) {
      // Get subfolder count
      const subfolders = await this.folderRepo.findByParentId(folder.id.value);
      const subfolderCount = subfolders.length;

      const dto: FolderDTO = {
        id: folder.id.value,
        name: folder.name,
        parentId: folder.parentId?.value || null,
        color: folder.color,
        icon: folder.icon,
        assetCount: folder.assetCount,
        subfolderCount,
        order: folder.order,
        createdAt: folder.createdAt.toISOString(),
        updatedAt: folder.updatedAt.toISOString(),
      };

      folderDTOs.push(dto);
    }

    this.logger.info('Media folders listed', {
      userId,
      metadata: {
        parentId: parentId || null,
        folderCount: folderDTOs.length,
      },
    });

    return {
      success: true,
      data: folderDTOs,
    };
  }
}
