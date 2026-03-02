import React, { Component } from "react";
import { createPortal } from "react-dom";
import { HiOutlineXMark, HiOutlineFolder } from "react-icons/hi2";
import { Button, Skeleton } from "@/shared/components/ui";
import FolderTree from "@/modules/social/features/library/components/features/FolderTree";
import { mediaLibraryService } from "@/shared/services/mediaLibraryService";
import { toast } from "react-hot-toast";
import { logError } from "@/shared/utils/logger";

/**
 * MoveAssetsModal Component
 *
 * Modal to select a destination folder for moving assets.
 */
class MoveAssetsModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      folders: [],
      selectedFolder: null, // null = root
      isLoading: true,
      isSubmitting: false,
    };
  }

  componentDidMount() {
    this.loadFolders();
  }

  loadFolders = async () => {
    try {
      const result = await mediaLibraryService.getFolderTree();
      if (result.success) {
        this.setState({ folders: result.data, isLoading: false });
      }
    } catch (error) {
      logError("Failed to load folders", error);
      toast.error("Failed to load folders");
      this.setState({ isLoading: false });
    }
  };

  handleFolderSelect = (folderId) => {
    this.setState({ selectedFolder: folderId });
  };

  handleSubmit = async () => {
    const { selectedFolder, isSubmitting } = this.state;
    const { onMove } = this.props;

    if (isSubmitting) return;

    this.setState({ isSubmitting: true });
    try {
      await onMove(selectedFolder);
    } catch {
      // Parent handles error
    } finally {
      this.setState({ isSubmitting: false });
    }
  };

  render() {
    const { onClose, assetCount } = this.props;
    const { folders, selectedFolder, isLoading, isSubmitting } = this.state;

    return createPortal(
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-lg w-full max-w-md h-[500px] flex flex-col border border-slate-200">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
            <h2 className="text-lg font-semibold text-text-main flex items-center gap-2">
              <HiOutlineFolder className="w-5 h-5" />
              Move {assetCount} Asset{assetCount !== 1 ? "s" : ""}
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded-md hover:bg-slate-50 transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5 text-slate-400 hover:text-black" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 min-h-0">
            <p className="text-sm text-text-secondary mb-3">
              Select destination folder:
            </p>

            {isLoading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-8 w-full rounded-md" />
                ))}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <FolderTree
                  folders={folders}
                  selectedFolder={selectedFolder}
                  onSelect={this.handleFolderSelect}
                  // Disable actions in move modal
                  onRename={null}
                  onDelete={null}
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 p-4 border-t border-border shrink-0">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={this.handleSubmit}
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting ? "Moving..." : "Move Here"}
            </Button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }
}

export default MoveAssetsModal;
