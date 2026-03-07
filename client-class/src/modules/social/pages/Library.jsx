import React, { Component } from "react";

import { toast } from "react-hot-toast";

import { Button, ConfirmationModal } from "../features/shared/ui";
import { withRouter, withUser } from "../hoc";
import captionTemplateService from "../services/captionTemplateService";
import { mediaLibraryService } from "../services/mediaLibraryService";
import { logError } from "../utils/logger";
import {
  AssetDetailPanel,
  CaptionTemplatesTab,
  CategoryManagementModal,
  CustomDragLayer,
  LibraryContent,
  LibraryHeader,
  LibraryModals,
  LibrarySidebar,
  LibraryToolbar,
  RenameCategoryModal,
  TagManagementModal,
} from "../features/library";

const DEFAULT_PAGE_SIZE = 24;

class Library extends Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this._loadId = 0;
    this.state = {
      activeTab: "media",
      assets: [],
      folders: [],
      availableTags: [],
      selectedFolder: null,
      selectedAsset: null,
      selectedAssets: [],
      isSelectionMode: false,
      captionCategories: [],
      selectedCaptionCategory: null,
      searchQuery: "",
      typeFilter: null,
      tagFilter: [],
      groupFilter: null,
      sortBy: "createdAt",
      sortDir: "desc",
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      total: 0,
      totalPages: 1,
      isLoading: true,
      viewMode: "grid",
      showArchived: false,
      isUploadModalOpen: false,
      isCreateFolderModalOpen: false,
      isMoveModalOpen: false,
      isDeleteConfirmationOpen: false,
      deleteConfirmationData: null,
      isMoveConfirmationOpen: false,
      moveConfirmationData: null,
      isTagManagementModalOpen: false,
      isCaptionCategoryManagementOpen: false,
      isDeleteCategoryConfirmationOpen: false,
      deleteCategoryData: null,
      isRenameCategoryModalOpen: false,
      renamingCategoryData: { id: null, name: "" },
      isSavingCategory: false,
      error: null,
      hasError: false,
    };
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadFolders();
    this.loadAssets();
    this.loadTags();
    this.loadCaptionMeta();
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  handleReloadPage = () => {
    window.location.reload();
  };

  handleOpenCreateFolderModal = () => {
    this.setState({ isCreateFolderModalOpen: true });
  };

  handleOpenCategoryManagement = () => {
    this.setState({ isCaptionCategoryManagementOpen: true });
  };

  handleOpenUploadModal = () => {
    this.setState({ isUploadModalOpen: true });
  };

  handleViewModeChange = (mode) => {
    this.setState({ viewMode: mode });
  };

  handleOpenMoveModal = () => {
    this.setState({ isMoveModalOpen: true });
  };

  handleCloseAssetDetail = () => {
    this.setState({ selectedAsset: null });
  };

  handleCloseTagManagement = () => {
    this.setState({ isTagManagementModalOpen: false });
  };

  handleCloseCategoryManagement = () => {
    this.setState({ isCaptionCategoryManagementOpen: false });
  };

  handleCloseDeleteCategoryConfirmation = () => {
    this.setState({ isDeleteCategoryConfirmationOpen: false, deleteCategoryData: null });
  };

  handleConfirmDeleteCategory = async () => {
    await this.performDeleteCategory();
    this.setState({ isDeleteCategoryConfirmationOpen: false, deleteCategoryData: null });
  };

  handleCloseRenameCategoryModal = () => {
    this.setState({ isRenameCategoryModalOpen: false });
  };

  handleRenameCategoryNameChange = (e) => {
    this.setState((prev) => ({
      renamingCategoryData: { ...prev.renamingCategoryData, name: e.target.value },
    }));
  };

  componentDidCatch(error, errorInfo) {
    logError("[Library] Component error", error);
    this.setState({
      error,
      hasError: true,
    });
  }

  loadFolders = async () => {
    try {
      const result = await mediaLibraryService.getFolderTree();
      if (result.success && this._isMounted) {
        this.setState({ folders: result.data });
      }
    } catch (error) {
      logError("Failed to load folders", error);
    }
  };

  loadAssets = async () => {
    const {
      selectedFolder,
      searchQuery,
      typeFilter,
      tagFilter,
      sortBy,
      sortDir,
      page,
      pageSize,
      showArchived,
    } = this.state;

    const loadId = ++this._loadId;
    this.setState({ isLoading: true });

    try {
      const result = await mediaLibraryService.listAssets({
        folderId: selectedFolder || "root",
        type: typeFilter,
        tagIds: tagFilter.length > 0 ? tagFilter.join(",") : undefined,
        search: typeof searchQuery === "string" ? searchQuery : "",
        sortBy,
        sortDir,
        page,
        pageSize,
        includeArchived: showArchived,
        groupId: this.state.groupFilter,
      });

      if (loadId !== this._loadId) return;

      if (result.success) {
        if (this._isMounted) {
          this.setState({
            assets: result.data,
            total: result.meta.total,
            totalPages: result.meta.totalPages,
            isLoading: false,
          });
        }
      }
    } catch {
      if (loadId !== this._loadId) return;
      toast.error("Failed to load assets");
      if (this._isMounted) {
        this.setState({ isLoading: false });
      }
    }
  };

  loadTags = async () => {
    try {
      const result = await mediaLibraryService.getTags();
      if (result.success && this._isMounted) {
        const tags = Array.isArray(result.data) ? result.data : [];
        this.setState({ availableTags: tags });
      }
    } catch (error) {
      logError("Failed to load tags", error);
    }
  };

  loadCaptionMeta = async () => {
    try {
      const response = await captionTemplateService.getCategoriesWithDetails();
      if (response.success && this._isMounted) {
        this.setState({ captionCategories: response.data || [] });
      }
    } catch (error) {
      logError("Error loading caption meta", error);
    }
  };

  handleTabChange = (tab) => {
    this.setState(
      (prev) => ({
        activeTab: tab,
        // clear archived toggle when not on media tab
        showArchived: tab === "media" ? prev.showArchived : false,
      }),
      () => {
        if (tab === "media") {
          this.loadAssets();
        }
      }
    );
  };

  handleFolderSelect = (folderId) => {
    this.setState(
      {
        selectedFolder: folderId === "__ROOT__" ? null : folderId,
        selectedAsset: null,
        selectedAssets: [],
        page: 1,
      },
      () => {
        this.loadAssets();
      },
    );
  };

  handleCaptionCategorySelect = (category) => {
    this.setState({ selectedCaptionCategory: category });
  };

  handleDeleteCaptionCategory = (category) => {
    this.setState({
      isDeleteCategoryConfirmationOpen: true,
      deleteCategoryData: category,
    });
  };

  handleEditCaptionCategory = (category) => {
    const id = typeof category === "object" ? category.id : null;
    const name = typeof category === "object" ? category.name : category;

    if (!id) {
      toast.error("Cannot edit legacy categories");
      return;
    }

    this.setState({
      isRenameCategoryModalOpen: true,
      renamingCategoryData: { id, name },
    });
  };

  handleAssetSelect = (asset) => {
    if (this.state.isSelectionMode) {
      this.handleMultiSelect(
        asset.id,
        !this.state.selectedAssets.includes(asset.id),
      );
    } else {
      this.setState({ selectedAsset: asset });
    }
  };

  handleMultiSelect = (assetId, isSelected) => {
    this.setState((prev) => ({
      selectedAssets: isSelected
        ? [...prev.selectedAssets, assetId]
        : prev.selectedAssets.filter((id) => id !== assetId),
    }));
  };

  toggleSelectionMode = () => {
    this.setState((prev) => ({
      isSelectionMode: !prev.isSelectionMode,
      selectedAssets: [],
    }));
  };

  handleSearch = (query) => {
    const searchValue = typeof query === "string" ? query : "";
    this.setState({ searchQuery: searchValue, page: 1 }, () =>
      this.loadAssets(),
    );
  };

  handleTypeFilter = (type) => {
    const newType = this.state.typeFilter === type ? null : type;
    this.setState({ typeFilter: newType, page: 1 }, () => this.loadAssets());
  };

  handleSort = (sortBy, sortDir) => {
    this.setState({ sortBy, sortDir, page: 1 }, () => this.loadAssets());
  };

  handlePageChange = (newPage) => {
    this.setState({ page: newPage }, () => this.loadAssets());
  };

  handleTagFilterClick = (tagId) => {
    this.setState(
      (prev) => {
        const newTags = prev.tagFilter.includes(tagId)
          ? prev.tagFilter.filter((t) => t !== tagId)
          : [...prev.tagFilter, tagId];
        return { tagFilter: newTags, page: 1 };
      },
      () => this.loadAssets(),
    );
  };

  handleUploadComplete = (newAssets) => {
    this.setState({ isUploadModalOpen: false });
    this.loadAssets();
    toast.success(`Uploaded ${newAssets.length} file(s)`);
  };

  handleCreateFolder = async (name, parentId = null) => {
    try {
      const result = await mediaLibraryService.createFolder({
        name,
        parentId: parentId ?? this.state.selectedFolder,
      });

      if (result.success) {
        if (this._isMounted) {
          this.setState({
            isCreateFolderModalOpen: false,
            createFolderParentId: null,
          });
        }
        this.loadFolders();
        toast.success("Folder created");
      }
    } catch {
      toast.error("Failed to create folder");
    }
  };

  handleCreateSubfolder = (parentId) => {
    this.setState({
      isCreateFolderModalOpen: true,
      createFolderParentId: parentId,
    });
  };

  handleTagChange = () => {
    this.loadTags();
    this.loadAssets();
  };

  handleSaveCategoryRename = async () => {
    const { renamingCategoryData } = this.state;
    if (!renamingCategoryData.id || !renamingCategoryData.name.trim()) return;

    this.setState({ isSavingCategory: true });
    try {
      const result = await captionTemplateService.updateCategory(
        renamingCategoryData.id,
        {
          name: renamingCategoryData.name,
        },
      );

      if (result.success) {
        toast.success("Category renamed");
        this.setState({
          isRenameCategoryModalOpen: false,
          isSavingCategory: false,
        });
        this.loadCaptionMeta();
      } else {
        toast.error(result.message || "Failed to rename category");
        this.setState({ isSavingCategory: false });
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to rename category");
      this.setState({ isSavingCategory: false });
    }
  };

  performDeleteCategory = async () => {
    const { deleteCategoryData } = this.state;
    const id =
      typeof deleteCategoryData === "object" ? deleteCategoryData.id : null;

    if (!id) return;

    try {
      const result = await captionTemplateService.deleteCategory(id);
      if (result.success) {
        toast.success("Category deleted");
        this.loadCaptionMeta();
        if (
          this.state.selectedCaptionCategory ===
          (typeof deleteCategoryData === "object"
            ? deleteCategoryData.name
            : deleteCategoryData)
        ) {
          this.setState({ selectedCaptionCategory: null });
        }
      } else {
        toast.error(result.message || "Failed to delete category");
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to delete category");
    }
  };

  handleDeleteAsset = (assetId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "asset", id: assetId },
    });
  };

  handleArchiveAsset = (assetId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "archive", id: assetId },
    });
  };

  handleUpdateAsset = async (assetId, data) => {
    try {
      const result = await mediaLibraryService.updateAsset(assetId, data);
      if (result.success) {
        this.setState((prev) => ({
          assets: prev.assets.map((a) => (a.id === assetId ? result.data : a)),
          selectedAsset:
            prev.selectedAsset?.id === assetId
              ? result.data
              : prev.selectedAsset,
        }));
        toast.success("Asset updated");
      }
    } catch {
      toast.error("Failed to update asset");
    }
  };

  handleBatchDelete = () => {
    const { selectedAssets } = this.state;
    if (selectedAssets.length === 0) return;

    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "batch" },
    });
  };

  handleBatchArchive = async () => {
    const { selectedAssets, assets } = this.state;
    if (selectedAssets.length === 0) return;

    try {
      const unarchivedIds = assets.reduce((acc, asset) => {
        if (selectedAssets.includes(asset.id) && !asset.isArchived) {
          acc.push(asset.id);
        }
        return acc;
      }, []);

      for (const assetId of unarchivedIds) {
        await mediaLibraryService.archiveAsset(assetId);
      }
      toast.success(`Archived ${unarchivedIds.length} assets`);
      this.setState({ selectedAssets: [], page: 1 }, () => {
        this.loadAssets();
      });
    } catch {
      toast.error("Failed to archive assets");
    }
  };

  handleBatchRestore = async () => {
    const { selectedAssets, assets } = this.state;
    if (selectedAssets.length === 0) return;

    try {
      const archivedIds = assets.reduce((acc, asset) => {
        if (selectedAssets.includes(asset.id) && asset.isArchived) {
          acc.push(asset.id);
        }
        return acc;
      }, []);

      for (const assetId of archivedIds) {
        await mediaLibraryService.restoreAsset(assetId);
      }
      toast.success(`Restored ${archivedIds.length} assets`);
      this.setState({ selectedAssets: [], page: 1 }, () => {
        this.loadAssets();
      });
    } catch {
      toast.error("Failed to restore assets");
    }
  };

  handleConfirmDelete = async () => {
    const { deleteConfirmationData } = this.state;

    if (
      deleteConfirmationData.type === "asset" ||
      deleteConfirmationData.type === "archive"
    ) {
      await this.performDeleteAsset(deleteConfirmationData.id);
    } else if (deleteConfirmationData.type === "batch") {
      await this.performBatchDelete();
    }

    this.setState({
      isDeleteConfirmationOpen: false,
      deleteConfirmationData: null,
    });
  };

  performDeleteAsset = async (assetId) => {
    try {
      await mediaLibraryService.archiveAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset deleted");
    } catch {
      toast.error("Failed to delete asset");
    }
  };

  handleBatchMove = (targetFolderId) => {
    const { selectedAssets } = this.state;
    if (selectedAssets.length === 0) return;

    this.setState({
      isMoveConfirmationOpen: true,
      moveConfirmationData: {
        targetFolderId,
        assetCount: selectedAssets.length,
      },
    });
  };

  handleMoveAssetSingle = (assetId) => {
    this.setState({
      selectedAssets: [assetId],
      isMoveModalOpen: true,
    });
  };

  handleConfirmMove = async () => {
    const { moveConfirmationData } = this.state;
    const { selectedAssets } = this.state;

    try {
      await mediaLibraryService.batchMoveAssets(
        selectedAssets,
        moveConfirmationData.targetFolderId,
      );
      toast.success(`Moved ${selectedAssets.length} assets`);

      this.setState({
        isMoveModalOpen: false,
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
        selectedAssets: [],
        selectedAsset: null,
      });

      this.loadAssets();
    } catch {
      toast.error("Failed to move assets");
      this.setState({
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
      });
    }
  };

  handleToggleShowArchived = () => {
    this.setState(
      (prev) => ({
        showArchived: !prev.showArchived,
        page: 1,
      }),
      () => this.loadAssets(),
    );
  };

  handleRestoreAsset = async (assetId) => {
    try {
      await mediaLibraryService.restoreAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset restored");
    } catch {
      toast.error("Failed to restore asset");
    }
  };

  handleHardDeleteAsset = async (assetId) => {
    try {
      await mediaLibraryService.hardDeleteAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset permanently deleted");
    } catch {
      toast.error("Failed to delete asset");
    }
  };

  handleCloseModal = (modalType) => {
    const modalStateMap = {
      upload: { isUploadModalOpen: false },
      createFolder: {
        isCreateFolderModalOpen: false,
        createFolderParentId: null,
      },
      move: { isMoveModalOpen: false },
      delete: { isDeleteConfirmationOpen: false, deleteConfirmationData: null },
      moveConfirm: {
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
      },
    };

    this.setState(modalStateMap[modalType] || {});
  };

  render() {
    const {
      activeTab,
      assets,
      folders,
      availableTags,
      selectedFolder,
      selectedAsset,
      selectedAssets,
      captionCategories,
      selectedCaptionCategory,
      typeFilter,
      tagFilter,
      sortBy,
      sortDir,
      viewMode,
      page,
      total,
      totalPages,
      isLoading,
      showArchived,
      isSelectionMode,
      isUploadModalOpen,
      isCreateFolderModalOpen,
      isMoveModalOpen,
      isDeleteConfirmationOpen,
      isMoveConfirmationOpen,
      deleteConfirmationData,
      moveConfirmationData,
      isTagManagementModalOpen,
      error,
      hasError,
    } = this.state;

    if (hasError) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[var(--color-error)] mb-2">
              Something went wrong
            </h2>
            <p className="text-[var(--color-text-secondary)] mb-4">
              {error?.message || "An unexpected error occurred"}
            </p>
            <Button onClick={this.handleReloadPage}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 pt-16 flex flex-col w-full bg-[var(--color-background)] overflow-hidden">
        <CustomDragLayer />
        <>
          <LibraryHeader
            activeTab={activeTab}
            showArchived={showArchived}
            isSelectionMode={isSelectionMode}
            selectedAssets={selectedAssets}
            onTabChange={this.handleTabChange}
            onToggleShowArchived={this.handleToggleShowArchived}
            onToggleSelectionMode={this.toggleSelectionMode}
          />

          <div className="flex-1 flex min-h-0 overflow-hidden">
            <LibrarySidebar
              activeTab={activeTab}
              folders={folders}
              selectedFolder={selectedFolder}
              availableTags={availableTags}
              tagFilter={tagFilter}
              captionCategories={captionCategories}
              selectedCaptionCategory={selectedCaptionCategory}
              onSearch={this.handleSearch}
              onFolderSelect={this.handleFolderSelect}
              onTagFilterClick={this.handleTagFilterClick}
              onCreateFolder={this.handleOpenCreateFolderModal}
              onCaptionCategorySelect={this.handleCaptionCategorySelect}
              onManageCategories={this.handleOpenCategoryManagement}
              onEditCategory={this.handleEditCaptionCategory}
              onDeleteCategory={this.handleDeleteCaptionCategory}
              onUploadClick={this.handleOpenUploadModal}
              onFolderReload={this.loadFolders}
              onCreateSubfolder={this.handleCreateSubfolder}
            />

            <div className="flex-1 flex flex-col min-w-0 bg-[var(--color-background)] min-h-0 border-l border-[var(--color-border)]">
              {activeTab === "media" ? (
                <div className="flex-1 flex flex-col min-h-0">
                  <LibraryToolbar
                    sortBy={sortBy}
                    sortDir={sortDir}
                    viewMode={viewMode}
                    typeFilter={typeFilter}
                    availableTags={availableTags}
                    tagFilter={tagFilter}
                    onSearch={this.handleSearch}
                    onTypeFilter={this.handleTypeFilter}
                    onSort={this.handleSort}
                    onTagClick={this.handleTagFilterClick}
                    onViewModeChange={this.handleViewModeChange}
                    isSelectionMode={isSelectionMode}
                    selectedAssets={selectedAssets}
                    onToggleSelectionMode={this.toggleSelectionMode}
                  />

                  <LibraryContent
                    activeTab={activeTab}
                    assets={assets}
                    availableTags={availableTags}
                    isLoading={isLoading}
                    viewMode={viewMode}
                    selectedAsset={selectedAsset}
                    selectedAssets={selectedAssets}
                    page={page}
                    total={total}
                    totalPages={totalPages}
                    selectedCaptionCategory={selectedCaptionCategory}
                    onCaptionCategorySelect={this.handleCaptionCategorySelect}
                    onAssetSelect={this.handleAssetSelect}
                    onMultiSelect={this.handleMultiSelect}
                    onDeleteAsset={this.handleDeleteAsset}
                    onRestoreAsset={this.handleRestoreAsset}
                    onPageChange={this.handlePageChange}
                    onBatchArchive={this.handleBatchArchive}
                    onBatchDelete={this.handleBatchDelete}
                    onUploadClick={this.handleOpenUploadModal}
                    onMoveModalOpen={this.handleOpenMoveModal}
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <CaptionTemplatesTab
                    categories={captionCategories}
                    categoryFilter={selectedCaptionCategory}
                    onCategoryChange={this.loadCaptionMeta}
                  />
                </div>
              )}
            </div>

            {selectedAsset && activeTab === "media" && !isSelectionMode && (
              <div className="w-[320px] xl:w-[380px] border-l border-[var(--color-border)] bg-[var(--color-surface)] flex-shrink-0 z-10 shadow-lg relative transition-all duration-300">
                <AssetDetailPanel
                  asset={selectedAsset}
                  onUpdate={this.handleUpdateAsset}
                  onDelete={this.handleDeleteAsset}
                  onMove={this.handleMoveAssetSingle}
                  onArchive={this.handleArchiveAsset}
                  onRestore={this.handleRestoreAsset}
                  onClose={this.handleCloseAssetDetail}
                />
              </div>
            )}
          </div>

          <LibraryModals
            isUploadModalOpen={isUploadModalOpen}
            isCreateFolderModalOpen={isCreateFolderModalOpen}
            isMoveModalOpen={isMoveModalOpen}
            isDeleteConfirmationOpen={isDeleteConfirmationOpen}
            isMoveConfirmationOpen={isMoveConfirmationOpen}
            deleteConfirmationData={deleteConfirmationData}
            moveConfirmationData={moveConfirmationData}
            selectedAssets={selectedAssets}
            selectedFolder={selectedFolder}
            onUploadComplete={this.handleUploadComplete}
            onCreateFolder={this.handleCreateFolder}
            onConfirmDelete={this.handleConfirmDelete}
            onConfirmMove={this.handleConfirmMove}
            onBatchMove={this.handleBatchMove}
            onCloseModal={this.handleCloseModal}
          />

          <TagManagementModal
            isOpen={isTagManagementModalOpen}
            onClose={this.handleCloseTagManagement}
            onTagChange={this.handleTagChange}
          />

          <CategoryManagementModal
            isOpen={this.state.isCaptionCategoryManagementOpen}
            onClose={this.handleCloseCategoryManagement}
            onCategoryChange={this.loadCaptionMeta}
          />

          <ConfirmationModal
            isOpen={this.state.isDeleteCategoryConfirmationOpen}
            onClose={this.handleCloseDeleteCategoryConfirmation}
            onConfirm={this.handleConfirmDeleteCategory}
            title="Delete Category"
            message={`Are you sure you want to delete "${this.state.deleteCategoryData ? (typeof this.state.deleteCategoryData === "object" ? this.state.deleteCategoryData.name : this.state.deleteCategoryData) : ""}"? Templates in this category will become uncategorized.`}
            confirmText="Delete"
            variant="danger"
          />

          {this.state.isRenameCategoryModalOpen && (
            <RenameCategoryModal
              name={this.state.renamingCategoryData.name}
              isSaving={this.state.isSavingCategory}
              onNameChange={this.handleRenameCategoryNameChange}
              onSave={this.handleSaveCategoryRename}
              onClose={this.handleCloseRenameCategoryModal}
            />
          )}
        </>
      </div>
    );
  }
}
const LibraryWithRouter = withRouter(withUser(Library));
export default LibraryWithRouter;
