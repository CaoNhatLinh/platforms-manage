import React, { Component } from "react";
import { ConfirmationModal } from "@/shared/components/ui";

// Sub-components
import UploadModal from "./UploadModal";
import CreateFolderModal from "./CreateFolderModal";
import MoveAssetsModal from "./MoveAssetsModal";

/**
 * LibraryModals - All modal components
 */
class LibraryModals extends Component {
  render() {
    const {
      isUploadModalOpen,
      isCreateFolderModalOpen,
      isMoveModalOpen,
      isDeleteConfirmationOpen,
      isMoveConfirmationOpen,
      deleteConfirmationData,
      moveConfirmationData,
      selectedAssets,
      selectedFolder,
      onUploadComplete,
      onCreateFolder,
      onConfirmDelete,
      onConfirmMove,
      onBatchMove,
      onCloseModal,
    } = this.props;

    return (
      <>
        {isUploadModalOpen && (
          <UploadModal
            folderId={selectedFolder}
            onComplete={onUploadComplete}
            onClose={() => onCloseModal("upload")}
          />
        )}

        {isCreateFolderModalOpen && (
          <CreateFolderModal
            onSubmit={onCreateFolder}
            onClose={() => onCloseModal("createFolder")}
          />
        )}

        {isMoveModalOpen && (
          <MoveAssetsModal
            assetCount={selectedAssets.length}
            onMove={onBatchMove}
            onClose={() => onCloseModal("move")}
          />
        )}

        <ConfirmationModal
          isOpen={isDeleteConfirmationOpen}
          onClose={() => onCloseModal("delete")}
          onConfirm={onConfirmDelete}
          title={
            deleteConfirmationData?.type === "batch"
              ? `Delete ${selectedAssets.length} Assets`
              : deleteConfirmationData?.type === "archive"
                ? "Archive Asset"
                : "Delete Asset"
          }
          message={
            deleteConfirmationData?.type === "batch"
              ? `Are you sure you want to delete ${selectedAssets.length} selected assets? This action cannot be undone.`
              : deleteConfirmationData?.type === "archive"
                ? "Are you sure you want to archive this asset? You can restore it later from the archived view."
                : "Are you sure you want to delete this asset? This action cannot be undone."
          }
          confirmText={
            deleteConfirmationData?.type === "archive" ? "Archive" : "Delete"
          }
          variant={
            deleteConfirmationData?.type === "archive" ? "warning" : "danger"
          }
        />

        <ConfirmationModal
          isOpen={isMoveConfirmationOpen}
          onClose={() => onCloseModal("moveConfirm")}
          onConfirm={onConfirmMove}
          title={`Move ${moveConfirmationData?.assetCount || 0} Assets`}
          message={`Are you sure you want to move ${moveConfirmationData?.assetCount || 0} selected assets to the chosen folder?`}
          confirmText="Move"
          variant="primary"
        />
      </>
    );
  }
}

export default LibraryModals;
