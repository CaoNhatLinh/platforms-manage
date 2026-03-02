import React, { Component } from "react";
import {
  HiOutlineFolder,
  HiOutlineFolderOpen,
  HiOutlineChevronRight,
  HiOutlineChevronDown,
  HiOutlineEllipsisVertical,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineFolderPlus,
  HiOutlinePlus,
  HiOutlineSquares2X2,
} from "react-icons/hi2";
import { Dropdown, ConfirmationModal } from "@/shared/components/ui";
import { mediaLibraryService } from "@/shared/services/mediaLibraryService";
import { toast } from "react-hot-toast";
import { cn } from "@/shared/utils/uiUtils";
import { withDrop, withDragDrop, ItemTypes } from "@/shared/hoc/dndHoc";
import { logError } from "@/shared/utils/logger";

const FOLDER_DND_TYPE = ItemTypes.FOLDER || "folder";

class RootDropZoneComponent extends Component {
  render() {
    const { children, dragDropRef, isOver, canDrop } = this.props;
    // dragDropRef now combines both, although for Root we only need Drop really.
    // But our HOC provides dragDropRef.

    return (
      <div
        ref={dragDropRef}
        className={cn(
          "transition-all duration-300 rounded-lg relative",
          isOver && canDrop
            ? "bg-indigo-50/50 border-2 border-dashed border-indigo-400"
            : "border-2 border-transparent",
        )}
      >
        {isOver && canDrop && (
          <div className="absolute inset-0 flex items-center justify-center bg-indigo-50/80 rounded-lg z-20 pointer-events-none">
            <span className="text-indigo-600 font-semibold text-xs">
              Move to Root
            </span>
          </div>
        )}
        {children}
      </div>
    );
  }
}

const RootDropZone = withDragDrop(RootDropZoneComponent, FOLDER_DND_TYPE);

class FolderItemComponent extends Component {
  constructor(props) {
    super(props);
    this.hoverTimeout = null;
  }

  componentWillUnmount() {
    if (this.hoverTimeout) clearTimeout(this.hoverTimeout);
  }

  handleMouseEnter = () => {
    const { folder, isExpanded, hasChildren, onToggleExpand, isDragging } =
      this.props;
    if (isDragging) return;

    if (hasChildren && !isExpanded) {
      this.hoverTimeout = setTimeout(() => {
        onToggleExpand(folder.id, null);
      }, 800);
    }
  };

  handleMouseLeave = () => {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
  };

  renderDropIndicator = () => {
    const { isOver, folder, canDrop, isSortableOver, sortPosition } =
      this.props;

    if (!isOver || !canDrop) return null;

    // If sorting (hovering top/bottom edges) — before/after
    if (
      isSortableOver &&
      (sortPosition === "before" || sortPosition === "after")
    ) {
      const isTop = sortPosition === "before";
      return (
        <div
          className={cn(
            "absolute left-0 right-0 h-0.5 bg-indigo-500 z-50 pointer-events-none transition-all",
            isTop ? "-top-[1px]" : "-bottom-[1px]",
          )}
        >
          <div
            className={cn(
              "absolute w-2.5 h-2.5 bg-indigo-500 rounded-full -left-1",
              isTop ? "-top-[4px]" : "-bottom-[4px]",
            )}
          />
          <div
            className={cn(
              "absolute w-2.5 h-2.5 bg-indigo-500 rounded-full -right-1",
              isTop ? "-top-[4px]" : "-bottom-[4px]",
            )}
          />
        </div>
      );
    }

    // If nesting (hovering center)
    return (
      <>
        <div className="absolute inset-0 bg-indigo-50/60 border-2 border-indigo-500 rounded-lg pointer-events-none z-10" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-indigo-600 text-[10px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap z-20 pointer-events-none shadow-xl border border-indigo-100 animate-in zoom-in-95 duration-200 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          Move into {folder.name}
        </div>
      </>
    );
  };

  render() {
    const {
      folder,
      depth,
      isSelected,
      isExpanded,
      hasChildren,
      isRenaming,
      renameValue,
      onToggleExpand,
      onSelect,
      onRenameChange,
      onRenameSubmit,
      onRenameKeyDown,
      onContextMenu,
      dragDropRef,
      isDragging,
    } = this.props;

    return (
      <div
        ref={dragDropRef}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        style={{
          paddingLeft: `${depth * 16 + 8}px`,
          opacity: isDragging ? 0.3 : 1,
        }}
        className={cn(
          "flex items-center gap-2 px-3 py-2 cursor-pointer transition-all duration-200 group relative border rounded-md mx-2",
          isSelected
            ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm z-10"
            : "hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-transparent",
        )}
        onClick={() => onSelect(folder.id)}
        onContextMenu={(e) => onContextMenu(e, folder)}
      >
        {this.renderDropIndicator()}

        <button
          className={cn(
            "w-5 h-5 flex items-center justify-center transition-colors rounded-full hover:bg-black/5",
            hasChildren ? "visible" : "invisible",
            isSelected ? "text-blue-500" : "text-slate-400",
          )}
          onClick={(e) => onToggleExpand(folder.id, e)}
        >
          {isExpanded ? (
            <HiOutlineChevronDown className="w-3 h-3 stroke-[2]" />
          ) : (
            <HiOutlineChevronRight className="w-3 h-3 stroke-[2]" />
          )}
        </button>

        <div
          className={cn(
            "transition-all duration-300 transform shrink-0",
            isSelected
              ? "text-indigo-500"
              : "text-slate-400 group-hover:text-indigo-500",
          )}
        >
          {isExpanded ? (
            <HiOutlineFolderOpen className="w-5 h-5" />
          ) : (
            <HiOutlineFolder className="w-5 h-5" />
          )}
        </div>

        {isRenaming ? (
          <input
            type="text"
            value={renameValue}
            onChange={onRenameChange}
            onBlur={() => onRenameSubmit(folder.id)}
            onKeyDown={(e) => onRenameKeyDown(e, folder.id)}
            className="flex-1 text-sm font-medium bg-white border border-indigo-500 rounded px-2 py-0.5 text-slate-900 focus:ring-2 focus:ring-indigo-200 outline-none"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className={cn(
              "flex-1 text-sm font-medium truncate",
              isSelected ? "text-indigo-700" : "text-slate-700",
            )}
          >
            {folder.name}
          </span>
        )}

        {folder.assetCount > 0 && (
          <span
            className={cn(
              "text-[10px] font-semibold px-2 py-0.5 rounded-full transition-all",
              isSelected
                ? "bg-indigo-100 text-indigo-700"
                : "bg-gray-100 text-slate-500",
            )}
          >
            {folder.assetCount}
          </span>
        )}

        <div
          className={cn(
            "opacity-0 group-hover:opacity-100 transition-all ml-1",
            isSelected && "opacity-100",
          )}
        >
          <Dropdown
            trigger={
              <button
                className={cn(
                  "w-7 h-7 flex items-center justify-center transition-all rounded-md hover:bg-black/5",
                  isSelected
                    ? "text-indigo-500 hover:text-indigo-700 hover:bg-indigo-100"
                    : "text-slate-400 hover:text-slate-600",
                )}
              >
                <HiOutlineEllipsisVertical className="w-4 h-4" />
              </button>
            }
            items={folder.menuItems}
          />
        </div>
      </div>
    );
  }
}

const FolderItem = withDragDrop(FolderItemComponent, FOLDER_DND_TYPE);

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
    const newParentId = "__ROOT__"; // explicit constant matching backend

    if (!dragId) return;

    try {
      await mediaLibraryService.moveFolder(dragId, newParentId);
      onMove?.();
      toast.success("Moved to All Media");
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to move folder");
    }
  };

  handleDropFolder = async (sourceItem, targetFolder, monitor, action) => {
    // action comes from HOC: 'before', 'after', 'nest' ('middle')
    // But HOC currently passes it as 3rd arg to onDropItem
    // Note: The HOC update above passes `action` as 3rd argument to onDropItem(item, monitor, action)
    // Check handleDropFolder signature call in render
    // Wait, render passes: (item, monitor) => this.handleDropFolder(item, folder, monitor)
    // We need to capture the 3rd arg from HOC
  };

  // FIXED Handler
  handleDropAction = async (sourceItem, targetFolder, action) => {
    const { onMove, folders } = this.props;
    const sourceId = sourceItem.id;
    const targetId = targetFolder.id;

    if (sourceId === targetId) return;

    try {
      if (action === "nest" || action === "middle") {
        // Prevent moving folder into its own descendant
        if (this.isDescendantOf(sourceId, targetId)) {
          toast.error("Cannot move a folder into its own subfolder");
          return;
        }
        // Move into target folder - backend auto-appends
        await mediaLibraryService.moveFolder(sourceId, targetId);
        toast.success(`Moved into ${targetFolder.name}`);
      } else {
        // Reordering: 'before' or 'after'
        // Move to same parent as target, using referenceId + position

        // 1. Find parent of target
        const { parent: targetParent } = this.findParentAndIndex(
          folders,
          targetId,
        );
        const targetParentId = targetParent ? targetParent.id : null;

        // 2. Send referenceId (target) + position (before/after)
        // Backend will calculate fractional index automatically
        await mediaLibraryService.moveFolder(
          sourceId,
          targetParentId,
          null, // newOrder = null (not used)
          targetId, // referenceId
          action, // position: 'before' or 'after'
        );
        toast.success(`Reordered ${action} ${targetFolder.name}`);
      }

      onMove?.(); // Refresh tree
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

  // Legacy support or direct call
  handleMoveIntoFolder = (item, targetId) => {
    const folder = this.findFolderById(this.props.folders, targetId);
    if (folder) this.handleDropAction(item, folder, "nest");
  };

  findParentFolder = (list, childId) => {
    const found = this.findParentAndIndex(list, childId);
    return found ? found.parent : null;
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
          onDropItem={(item, monitor, action) => {
            this.handleDropAction(item, folder, action || "nest");
          }}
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
        onClick={(e) => e.stopPropagation()}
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
            onClick={() => this.handleCreateSubfolder(folder)}
          >
            <HiOutlineFolderPlus className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
            New Sub-folder
          </button>
          <button
            className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-md flex items-center gap-2 transition-colors"
            onClick={() => this.handleRenameStart(folder)}
          >
            <HiOutlinePencil className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
            Rename Folder
          </button>
          <div className="h-px bg-gray-100 my-1" />
          <button
            className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 rounded-md flex items-center gap-2 transition-colors"
            onClick={() => this.handleDelete(folder.id)}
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
            onClick={() => onSelect(null)}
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
              onClick={(e) => {
                e.stopPropagation();
                this.props.onCreateFolder?.();
              }}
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
          onClose={() =>
            this.setState({
              isDeleteConfirmationOpen: false,
              deleteFolderId: null,
            })
          }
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
