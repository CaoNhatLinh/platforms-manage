import React, { Component } from "react";

import { ConfirmationModal } from "../shared/ui";

import CreateFolderModal from "./modals/CreateFolderModal";
import MoveAssetsModal from "./modals/MoveAssetsModal";
import UploadModal from "./modals/UploadModal";

class LibraryModals extends Component {
  handleCloseUploadModal = () => {
    this.props.onCloseModal("upload");
  };

  handleCloseCreateFolderModal = () => {
    this.props.onCloseModal("createFolder");
  };

  handleCloseMoveModal = () => {
    this.props.onCloseModal("move");
  };

  handleCloseDeleteModal = () => {
    this.props.onCloseModal("delete");
  };

  handleCloseMoveConfirmModal = () => {
    this.props.onCloseModal("moveConfirm");
  };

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
            onClose={this.handleCloseUploadModal}
          />
        )}

        {isCreateFolderModalOpen && (
          <CreateFolderModal
            onSubmit={onCreateFolder}
            onClose={this.handleCloseCreateFolderModal}
          />
        )}

        {isMoveModalOpen && (
          <MoveAssetsModal
            assetCount={selectedAssets.length}
            onMove={onBatchMove}
            onClose={this.handleCloseMoveModal}
          />
        )}

        <ConfirmationModal
          isOpen={isDeleteConfirmationOpen}
          onClose={this.handleCloseDeleteModal}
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
          onClose={this.handleCloseMoveConfirmModal}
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
