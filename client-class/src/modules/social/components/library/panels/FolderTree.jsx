import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiOutlineFolderPlus,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineSquares2X2,
  HiOutlineTrash,
} from "react-icons/hi2";

import { ConfirmationModal } from "../../shared/ui";
import { mediaLibraryService } from "../../../services/mediaLibraryService";
import { logError } from "../../../utils/logger";
import { cn } from "../../../utils/uiUtils";
import FolderItem from "../items/FolderItem";
import RootDropZone from "../utils/RootDropZone";

const ROOT_PARENT_ID = "__ROOT__";

class FolderTree extends Component {
  constructor(props) {
    super(props);
    this.state = {
      expandedFolders: new Set(),
      renamingFolder: null,
      renameValue: "",
      isDeleteConfirmationOpen: false,
      deleteFolderId: null,
      contextMenu: null,
    };
  }

  componentDidMount() {
    document.addEventListener("click", this.handleCloseContextMenu);
  }

  componentWillUnmount() {
    document.removeEventListener("click", this.handleCloseContextMenu);
  }

  handleCloseContextMenu = () => {
    if (this.state.contextMenu) {
      this.setState({ contextMenu: null });
    }
  };

  handleContextMenu = (e, folder) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      contextMenu: {
        x: e.clientX,
        y: e.clientY,
        folder,
      },
    });
  };

  toggleExpand = (folderId, e) => {
    if (e) e.stopPropagation();
    this.setState((prev) => {
      const next = new Set(prev.expandedFolders);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return { expandedFolders: next };
    });
  };

  handleRenameStart = (folder) => {
    this.setState({
      renamingFolder: folder.id,
      renameValue: folder.name,
      contextMenu: null,
    });
  };

  handleRenameChange = (e) => {
    this.setState({ renameValue: e.target.value });
  };

  handleRenameSubmit = async (folderId) => {
    const { renameValue } = this.state;
    const { onRename } = this.props;

    if (!renameValue.trim()) {
      this.setState({ renamingFolder: null });
      return;
    }

    try {
      await mediaLibraryService.renameFolder(folderId, renameValue.trim());
      this.setState({ renamingFolder: null });
      onRename?.();
      toast.success("Folder renamed successfully");
    } catch {
      toast.error("Failed to rename folder");
    }
  };

  handleDelete = (folderId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteFolderId: folderId,
      contextMenu: null,
    });
  };

  handleConfirmDelete = async () => {
    const { onDelete } = this.props;
    const { deleteFolderId } = this.state;

    try {
      await mediaLibraryService.deleteFolder(deleteFolderId, "root");
      onDelete?.();
      toast.success("Folder deleted successfully");
    } catch {
      toast.error("Failed to delete folder");
    } finally {
      this.setState({
        isDeleteConfirmationOpen: false,
        deleteFolderId: null,
      });
    }
  };

  handleCreateSubfolder = (parentFolder) => {
    const { onCreateSubfolder } = this.props;
    this.setState({ contextMenu: null });
    this.setState((prev) => {
      const next = new Set(prev.expandedFolders);
      next.add(parentFolder.id);
      return { expandedFolders: next };
    });
    onCreateSubfolder?.(parentFolder.id);
  };

  handleMoveFolder = async (item) => {
    const { onMove } = this.props;
    const dragId = item.id;
    if (!dragId) return;

    try {
      await mediaLibraryService.moveFolder(dragId, ROOT_PARENT_ID);
      onMove?.();
      toast.success("Moved to All Media");
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to move folder");
    }
  };

  handleDropAction = async (sourceItem, targetFolder, action) => {
    const { onMove, folders } = this.props;
    const sourceId = sourceItem.id;
    const targetId = targetFolder.id;

    if (sourceId === targetId) return;

    try {
      if (action === "nest" || action === "middle") {
        if (this.isDescendantOf(sourceId, targetId)) {
          toast.error("Cannot move a folder into its own subfolder");
          return;
        }
        await mediaLibraryService.moveFolder(sourceId, targetId);
        toast.success(`Moved into ${targetFolder.name}`);
      } else {
        const { parent: targetParent } = this.findParentAndIndex(
          folders,
          targetId,
        );
        const targetParentId = targetParent ? targetParent.id : null;

        await mediaLibraryService.moveFolder(
          sourceId,
          targetParentId,
          null,
          targetId,
          action,
        );
        toast.success(`Reordered ${action} ${targetFolder.name}`);
      }

      onMove?.();
    } catch (error) {
      logError("FolderTree.handleDrop", error);
      toast.error(error?.message || "Failed to move folder");
    }
  };

  findParentAndIndex = (list, targetId, parent = null) => {
    for (let i = 0; i < list.length; i++) {
      const node = list[i];
      if (node.id === targetId) {
        return { parent, index: i };
      }
      if (node.children) {
        const found = this.findParentAndIndex(node.children, targetId, node);
        if (found) return found;
      }
    }
    return null;
  };

  findFolderById = (list, id) => {
    if (!list) return null;
    for (const f of list) {
      if (f.id === id) return f;
      if (f.children) {
        const found = this.findFolderById(f.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  isDescendantOf = (potentialParentId, potentialChildId) => {
    const { folders } = this.props;
    if (!folders) return false;

    const findFolder = (list, id) => {
      for (const f of list) {
        if (f.id === id) return f;
        if (f.children) {
          const found = findFolder(f.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    const checkDescendant = (folder, targetId) => {
      if (!folder?.children) return false;
      for (const child of folder.children) {
        if (child.id === targetId) return true;
        if (checkDescendant(child, targetId)) return true;
      }
      return false;
    };

    const parentFolder = findFolder(folders, potentialParentId);
    return checkDescendant(parentFolder, potentialChildId);
  };

  handleRenameKeyDown = (e, folderId) => {
    if (e.key === "Enter") this.handleRenameSubmit(folderId);
    if (e.key === "Escape") this.setState({ renamingFolder: null });
  };

  getFolderDropHandler = (folderId) => {
    if (!this._folderDropHandlers) this._folderDropHandlers = {};
    if (!this._folderDropHandlers[folderId]) {
      this._folderDropHandlers[folderId] = (item, _monitor, action) => {
        const folder = this.findFolderById(this.props.folders, folderId);
        if (folder) {
          this.handleDropAction(item, folder, action || "nest");
        }
      };
    }
    return this._folderDropHandlers[folderId];
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleContextMenuCreateSubfolder = () => {
    const { contextMenu } = this.state;
    if (contextMenu?.folder) this.handleCreateSubfolder(contextMenu.folder);
  };

  handleContextMenuRename = () => {
    const { contextMenu } = this.state;
    if (contextMenu?.folder) this.handleRenameStart(contextMenu.folder);
  };

  handleContextMenuDeleteFolder = () => {
    const { contextMenu } = this.state;
    if (contextMenu?.folder) this.handleDelete(contextMenu.folder.id);
  };

  handleCreateFolderClick = (e) => {
    e.stopPropagation();
    this.props.onCreateFolder?.();
  };

  handleSelectRoot = () => {
    this.props.onSelect(null);
  };

  handleCloseDeleteConfirmation = () => {
    this.setState({
      isDeleteConfirmationOpen: false,
      deleteFolderId: null,
    });
  };

  renderFolder = (folder, index, siblings, depth = 0) => {
    const { selectedFolder, onSelect } = this.props;
    const { expandedFolders, renamingFolder, renameValue } = this.state;

    const isExpanded = expandedFolders.has(folder.id);
    const isSelected = selectedFolder === folder.id;
    const hasChildren = folder.children && folder.children.length > 0;
    const isRenaming = renamingFolder === folder.id;

    const menuItems = [
      {
        label: "New Subfolder",
        icon: <HiOutlineFolderPlus className="w-4 h-4" />,
        onClick: () => this.handleCreateSubfolder(folder),
      },
      {
        label: "Rename",
        icon: <HiOutlinePencil className="w-4 h-4" />,
        onClick: () => this.handleRenameStart(folder),
      },
      {
        label: "Delete",
        icon: <HiOutlineTrash className="w-4 h-4" />,
        onClick: () => this.handleDelete(folder.id),
        danger: true,
      },
    ];

    return (
      <div key={folder.id} className="animate-in fade-in duration-300">
        <FolderItem
          folder={folder}
          dragId={folder.id}
          dragData={{ name: folder.name }}
          index={index}
          depth={depth}
          isSelected={isSelected}
          isExpanded={isExpanded}
          hasChildren={hasChildren}
          isRenaming={isRenaming}
          renameValue={renameValue}
          enableSortPosition={true}
          onToggleExpand={this.toggleExpand}
          onSelect={onSelect}
          onRenameChange={this.handleRenameChange}
          onRenameSubmit={this.handleRenameSubmit}
          onRenameKeyDown={this.handleRenameKeyDown}
          onContextMenu={this.handleContextMenu}
          onDropItem={this.getFolderDropHandler(folder.id)}
          menuItems={menuItems}
        />

        {hasChildren && isExpanded && (
          <div className="border-l border-slate-100 ml-5 my-0">
            {folder.children.map((child, i) =>
              this.renderFolder(child, i, folder.children, depth + 1),
            )}
          </div>
        )}
      </div>
    );
  };

  renderContextMenu() {
    const { contextMenu } = this.state;
    if (!contextMenu) return null;

    const { x, y, folder } = contextMenu;

    return (
      <div
        className="fixed z-[2000] bg-white border border-gray-200 shadow-xl py-1 rounded-lg min-w-[180px] animate-in fade-in zoom-in-95 duration-200"
        style={{ left: x, top: y }}
        onClick={this.handleStopPropagation}
      >
        <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 rounded-t-lg">
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-0.5">
            Folder Action
          </p>
          <p className="text-sm font-medium text-gray-900 truncate">
            {folder.name}
          </p>
        </div>
        <div className="p-1">
          <button
            className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-md flex items-center gap-2 transition-colors"
            onClick={this.handleContextMenuCreateSubfolder}
          >
            <HiOutlineFolderPlus className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
            New Sub-folder
          </button>
          <button
            className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-md flex items-center gap-2 transition-colors"
            onClick={this.handleContextMenuRename}
          >
            <HiOutlinePencil className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
            Rename Folder
          </button>
          <div className="h-px bg-gray-100 my-1" />
          <button
            className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 rounded-md flex items-center gap-2 transition-colors"
            onClick={this.handleContextMenuDeleteFolder}
          >
            <HiOutlineTrash className="w-4 h-4" />
            Delete Folder
          </button>
        </div>
      </div>
    );
  }

  render() {
    const { folders, selectedFolder, onSelect } = this.props;
    const rootFolders = folders || [];

    return (
      <div className="space-y-0 select-none">
        <RootDropZone
          dragId="root"
          canDrag={false}
          onDropItem={(item) => this.handleMoveFolder(item)}
        >
          <div
            className={cn(
              "flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all duration-200 group relative border rounded-md mb-1 mx-2",
              selectedFolder === null
                ? "bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm"
                : "hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-transparent",
            )}
            onClick={this.handleSelectRoot}
          >
            <div
              className={cn(
                "w-5 h-5 flex items-center justify-center transition-colors shrink-0",
                selectedFolder === null
                  ? "text-indigo-500"
                  : "text-slate-400 group-hover:text-indigo-500",
              )}
            >
              <HiOutlineSquares2X2 className="w-5 h-5" />
            </div>
            <span className="flex-1 text-sm font-medium tracking-tight truncate">
              All Media
            </span>

            <button
              onClick={this.handleCreateFolderClick}
              className={cn(
                "opacity-0 group-hover:opacity-100 transition-all w-6 h-6 flex items-center justify-center rounded-md border",
                selectedFolder === null
                  ? "text-indigo-600 border-indigo-200 hover:bg-indigo-100"
                  : "text-slate-500 border-gray-200 hover:bg-white hover:text-indigo-600 shadow-sm",
              )}
              title="Create New Folder"
            >
              <HiOutlinePlus className="w-4 h-4" />
            </button>
          </div>
        </RootDropZone>

        <div className="py-1 space-y-0">
          {rootFolders.map((folder, index) =>
            this.renderFolder(folder, index, rootFolders),
          )}
        </div>

        {this.renderContextMenu()}

        <ConfirmationModal
          isOpen={this.state.isDeleteConfirmationOpen}
          onClose={this.handleCloseDeleteConfirmation}
          onConfirm={this.handleConfirmDelete}
          title="Delete Folder"
          message="Are you sure you want to delete this folder? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          variant="danger"
        />
      </div>
    );
  }
}

export default FolderTree;
