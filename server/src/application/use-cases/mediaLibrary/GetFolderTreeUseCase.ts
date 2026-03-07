/**
 * GetFolderTreeUseCase
 *
 * Use Case for getting media folders as a tree structure
 */

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaFolderRepository } from '../../../domain/ports/IMediaFolderRepository';

export interface GetFolderTreeRequest {
  userId: string;
}

export interface FolderTreeNode {
  id: string;
  name: string;
  parentId: string | null;
  color: string | null;
  icon: string | null;
  assetCount: number;
  subfolderCount: number;
  children: FolderTreeNode[];
  createdAt: string;
  updatedAt: string;
}

export interface GetFolderTreeResponse {
  success: boolean;
  data: FolderTreeNode[];
}

export class GetFolderTreeUseCase {
  constructor(
    private readonly folderRepo: IMediaFolderRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: GetFolderTreeRequest): Promise<GetFolderTreeResponse> {
    const { userId } = request;

    // Get all folders for the user
    const folders = await this.folderRepo.findByUserId(userId);

    // Build tree structure
    const folderMap = new Map<string, FolderTreeNode>();
    const rootFolders: FolderTreeNode[] = [];

    // First pass: create all nodes
    for (const folder of folders) {
      const node: FolderTreeNode = {
        id: folder.id.value,
        name: folder.name,
        parentId: folder.parentId?.value || null,
        color: folder.color,
        icon: folder.icon,
        assetCount: folder.assetCount || 0,
        subfolderCount: 0, // Will calculate later
        children: [],
        createdAt: folder.createdAt.toISOString(),
        updatedAt: folder.updatedAt.toISOString(),
      };
      folderMap.set(folder.id.value, node);
    }

    // Second pass: build hierarchy
    for (const node of folderMap.values()) {
      if (node.parentId) {
        const parent = folderMap.get(node.parentId);
        if (parent) {
          parent.children.push(node);
          parent.subfolderCount++;
        }
      } else {
        rootFolders.push(node);
      }
    }

    return {
      success: true,
      data: rootFolders,
    };
  }
}
